"""Corridor pages: "cheapest fuel on the way from A to B" for the 20 busiest drives in Europe.

Runs after ``europe_index.py`` in the scrape workflow. Writes plain, JS-free HTML into ``data/``:
  routes/index.html           list of all corridors
  routes/<slug>/index.html    one page per corridor (price per country along the route + cheapest stations)
  sitemap-routes.xml          and an entry for it in sitemap-seo.xml

The road line of each corridor is fetched ONCE from the free Valhalla server and kept in
``src/seed/corridor_routes.json`` (``python src/corridors.py --fetch-routes``); the daily build needs no network.
A station belongs to a corridor when it is within CORRIDOR_KM of that line. Prices are converted to euro at the
ECB rate from meta.json. A country is shown only with >= MIN_PER_COUNTRY fresh prices along the line.
Prices show the third decimal raised (2.07<sup>9</sup>), like the app.
"""

import base64
import json
import math
import sys
import urllib.request
from datetime import datetime, timezone
from html import escape
from pathlib import Path
from statistics import median
from typing import Any, Dict, List, Optional, Tuple

sys.path.insert(0, str(Path(__file__).parent))
from europe_index import NAMES, crumbs, foot, head, write  # noqa: E402
from seo_pages import DATA_DIR, SITE, breadcrumb_ld, fresh_price, write_sitemap  # noqa: E402

SEED = Path(__file__).parent / "seed" / "corridor_routes.json"
VALHALLA = "https://valhalla1.openstreetmap.de/route"
CORRIDOR_KM = 3.0
MIN_PER_COUNTRY = 5
TOP_N = 8
FILL_L = 50
FUELS = [("P95", "Petrol 95"), ("DIESEL", "Diesel")]

# slug, from name, (lat, lon), to name, (lat, lon)
CORRIDORS = [
    ("hamburg-copenhagen", "Hamburg", (53.5511, 9.9937), "Copenhagen", (55.6761, 12.5683)),
    ("copenhagen-stockholm", "Copenhagen", (55.6761, 12.5683), "Stockholm", (59.3293, 18.0686)),
    ("stockholm-gothenburg", "Stockholm", (59.3293, 18.0686), "Gothenburg", (57.7089, 11.9746)),
    ("gothenburg-oslo", "Gothenburg", (57.7089, 11.9746), "Oslo", (59.9139, 10.7522)),
    ("berlin-warsaw", "Berlin", (52.52, 13.405), "Warsaw", (52.2297, 21.0122)),
    ("berlin-prague", "Berlin", (52.52, 13.405), "Prague", (50.0755, 14.4378)),
    ("prague-vienna", "Prague", (50.0755, 14.4378), "Vienna", (48.2100, 16.3600)),
    ("vienna-budapest", "Vienna", (48.2100, 16.3600), "Budapest", (47.4979, 19.0402)),
    ("munich-vienna", "Munich", (48.1351, 11.582), "Vienna", (48.2100, 16.3600)),
    ("munich-verona", "Munich", (48.1351, 11.582), "Verona", (45.4384, 10.9916)),
    ("munich-zagreb", "Munich", (48.1351, 11.582), "Zagreb", (45.815, 15.9819)),
    ("zurich-milan", "Zurich", (47.3769, 8.5417), "Milan", (45.4642, 9.19)),
    ("milan-rome", "Milan", (45.4642, 9.19), "Rome", (41.9028, 12.4964)),
    ("amsterdam-paris", "Amsterdam", (52.3676, 4.9041), "Paris", (48.8566, 2.3522)),
    ("cologne-amsterdam", "Cologne", (50.9375, 6.9603), "Amsterdam", (52.3676, 4.9041)),
    ("brussels-paris", "Brussels", (50.8503, 4.3517), "Paris", (48.8566, 2.3522)),
    ("paris-barcelona", "Paris", (48.8566, 2.3522), "Barcelona", (41.3874, 2.1686)),
    ("barcelona-madrid", "Barcelona", (41.3874, 2.1686), "Madrid", (40.4168, -3.7038)),
    ("madrid-lisbon", "Madrid", (40.4168, -3.7038), "Lisbon", (38.7223, -9.1393)),
    ("frankfurt-munich", "Frankfurt", (50.1109, 8.6821), "Munich", (48.1351, 11.582)),
]


# ── route line (fetched once, kept in the repo) ──
def decode_polyline6(s: str) -> List[Tuple[float, float]]:
    pts, i, lat, lon = [], 0, 0, 0
    while i < len(s):
        for which in (0, 1):
            shift = res = 0
            while True:
                b = ord(s[i]) - 63
                i += 1
                res |= (b & 31) << shift
                shift += 5
                if b < 32:
                    break
            d = ~(res >> 1) if res & 1 else res >> 1
            if which == 0:
                lat += d
            else:
                lon += d
        pts.append((lat / 1e6, lon / 1e6))
    return pts


def thin(pts: List[Tuple[float, float]], km: float = 0.5) -> List[Tuple[float, float]]:
    out = [pts[0]]
    for p in pts[1:]:
        if hav(out[-1], p) >= km:
            out.append(p)
    if out[-1] != pts[-1]:
        out.append(pts[-1])
    return out


def fetch_routes() -> int:
    routes = json.loads(SEED.read_text(encoding="utf-8")) if SEED.exists() else {}
    for slug, _a, fa, _b, fb in CORRIDORS:
        if slug in routes:
            continue
        body = json.dumps({"locations": [{"lat": fa[0], "lon": fa[1]}, {"lat": fb[0], "lon": fb[1]}], "costing": "auto",
                           "directions_options": {"units": "km"}}).encode()
        req = urllib.request.Request(VALHALLA, body, {"Content-Type": "application/json", "User-Agent": "EuroFuelPrices corridor build"})
        try:
            trip = json.load(urllib.request.urlopen(req, timeout=60))["trip"]
        except Exception as e:
            print(f"{slug}: route failed ({e})")
            continue
        pts = thin(decode_polyline6(trip["legs"][0]["shape"]))
        routes[slug] = {"km": round(trip["summary"]["length"]), "min": round(trip["summary"]["time"] / 60),
                        "pts": [[round(a, 4), round(b, 4)] for a, b in pts]}
        print(f"{slug}: {routes[slug]['km']} km, {len(pts)} points")
    SEED.write_text(json.dumps(routes, separators=(",", ":")), encoding="utf-8")
    return 0


# ── geometry ──
def hav(a: Tuple[float, float], b: Tuple[float, float]) -> float:
    p = math.pi / 180
    x = math.sin((b[0] - a[0]) * p / 2) ** 2 + math.cos(a[0] * p) * math.cos(b[0] * p) * math.sin((b[1] - a[1]) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(x))


class Line:
    """Polyline with a coarse grid so a station is only compared with nearby points (points are ~0.5 km apart)."""
    CELL = 0.05

    def __init__(self, pts: List[List[float]]):
        self.pts = [(a, b) for a, b in pts]
        self.cells: Dict[Tuple[int, int], List[int]] = {}
        for i, (a, b) in enumerate(self.pts):
            self.cells.setdefault((int(a // self.CELL), int(b // self.CELL)), []).append(i)

    def near(self, lat: float, lon: float) -> Optional[Tuple[float, float]]:
        """(distance km to the line, km along the line) or None when further than CORRIDOR_KM."""
        cx, cy = int(lat // self.CELL), int(lon // self.CELL)
        best: Optional[Tuple[float, int]] = None
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for i in self.cells.get((cx + dx, cy + dy), ()):
                    d = hav((lat, lon), self.pts[i])
                    if d <= CORRIDOR_KM and (best is None or d < best[0]):
                        best = (d, i)
        return (best[0], best[1] * 0.5) if best else None


# ── prices ──
def eur_price(v: float, cur: str, fx: Dict[str, float]) -> Optional[float]:
    if cur == "EUR":
        return v
    r = fx.get(cur)
    return v / r if r else None


def sup(v: float) -> str:
    """2.079 -> 2.07<sup>9</sup>: the third decimal raised, as in the app."""
    s = f"{v:.3f}"
    return f"{s[:-1]}<sup>{s[-1]}</sup>"


def load_stations(meta: Dict[str, Any], now: datetime) -> List[Tuple[str, str, List[Dict[str, Any]]]]:
    out = []
    for c in meta.get("countries") or []:
        cc = (c.get("country") or "").upper()
        f = DATA_DIR / f"{cc.lower()}.json"
        if cc in NAMES and c.get("status") == "ok" and f.exists():
            try:
                out.append((cc, c.get("currency") or "EUR", json.loads(f.read_text(encoding="utf-8")).get("stations") or []))
            except (OSError, ValueError):
                pass
    return out


def collect(line: Line, data, fx: Dict[str, float], now: datetime):
    """{fuel: [(eur, cc, town, brand, off_km, along_km)]} for every fresh priced station near the line."""
    rows: Dict[str, List[Tuple[float, str, str, str, float, float]]] = {f: [] for f, _ in FUELS}
    for cc, cur, stations in data:
        cfg = {"currency": cur}
        for s in stations:
            try:
                n = line.near(float(s["lat"]), float(s["lon"]))
            except (KeyError, TypeError, ValueError):
                continue
            if not n:
                continue
            for fuel, _ in FUELS:
                fp = fresh_price(s, fuel, now, cfg)
                e = eur_price(fp[0], cur, fx) if fp else None
                if e and 0.5 < e < 4:
                    rows[fuel].append((e, cc, str(s.get("city") or "").strip(), str(s.get("brand") or s.get("name") or "").strip(), n[0], n[1]))
    return rows


def plan_link(a: str, fa: Tuple[float, float], b: str, fb: Tuple[float, float]) -> str:
    """Link that opens the route planner with this drive filled in (same '#p1=' format the app uses for shared plans)."""
    st = {"f": {"la": fa[0], "lo": fa[1], "n": a}, "t": {"la": fb[0], "lo": fb[1], "n": b}, "w": 3, "k": "P", "fp": 30, "bp": 0, "v": 0}
    h = base64.urlsafe_b64encode(json.dumps(st, separators=(",", ":"), ensure_ascii=False).encode()).decode().rstrip("=")
    return f"/#p1={h}"


# ── pages ──
EXTRA_CSS = ("sup { font-size:.62em; line-height:0; vertical-align:super; } .cta { display:inline-block; background:var(--ink,#111); color:var(--surf,#fff);"
             " padding:12px 18px; border-radius:12px; text-decoration:none; font-weight:600; } .cta:hover { opacity:.9; }")


def build_page(slug: str, a: str, fa, b: str, fb, route: Dict[str, Any], rows, grades: Dict[str, str], updated: str, today: str) -> Optional[str]:
    per: Dict[str, Dict[str, Tuple[float, int]]] = {}
    for fuel, _ in FUELS:
        by: Dict[str, List[float]] = {}
        for e, cc, *_ in rows[fuel]:
            by.setdefault(cc, []).append(e)
        per[fuel] = {cc: (median(v), len(v)) for cc, v in by.items() if len(v) >= MIN_PER_COUNTRY}
    p95 = per["P95"]
    if not p95:
        return None   # nothing trustworthy to say: no page (the previous one is retired by the caller)
    km, hours = route["km"], f"{route['min'] // 60} h {route['min'] % 60:02d} min"
    title = f"Cheapest fuel on the way from {a} to {b}"
    desc = f"Petrol and diesel prices along the {km} km drive from {a} to {b}: median price in each country and the cheapest stations within {CORRIDOR_KM:g} km of the road."
    cards = "".join(
        f'<div class="card"><div class="k">{escape(NAMES[cc])}, petrol 95</div><div class="v">€{sup(m)}</div>'
        f'<div class="s">median of {n} stations <span class="grade">{escape(grades.get(cc, "?"))}</span></div></div>'
        for cc, (m, n) in sorted(p95.items(), key=lambda kv: kv[1][0]))
    verdict = ""
    if len(p95) > 1:
        (lo_cc, (lo, _)), (hi_cc, (hi, _)) = min(p95.items(), key=lambda kv: kv[1][0]), max(p95.items(), key=lambda kv: kv[1][0])
        verdict = (f'<p class="lede"><strong>{escape(NAMES[lo_cc])}</strong> is the cheapest place to fill up on this drive: '
                   f'{(hi - lo) * 100:.1f} cent per litre below {escape(NAMES[hi_cc])}, which is €{(hi - lo) * FILL_L:.2f} on a {FILL_L} L tank (petrol 95, median prices).</p>')
    table_rows = ""
    ccs = sorted(set(per["P95"]) | set(per["DIESEL"]), key=lambda c: per["P95"].get(c, (9, 0))[0])
    for cc in ccs:
        pp, dd = per["P95"].get(cc), per["DIESEL"].get(cc)
        table_rows += f"<tr><td>{escape(NAMES[cc])}</td><td class=\"p\">{('€' + sup(pp[0])) if pp else '–'}</td><td class=\"p\">{('€' + sup(dd[0])) if dd else '–'}</td><td>{max(pp[1] if pp else 0, dd[1] if dd else 0)}</td></tr>"
    best = sorted(rows["P95"])[:TOP_N]
    st_rows = "".join(
        f'<tr><td class="n">{escape(brand or "Station")}<span class="sub">{escape(town)}, {escape(NAMES[cc])}</span></td>'
        f'<td class="p">€{sup(e)}</td><td>km {along:.0f}</td><td>{off:.1f} km</td></tr>' for e, cc, town, brand, off, along in best)
    canonical = f"{SITE}/routes/{slug}/"
    ld = [breadcrumb_ld([("Home", SITE + "/"), ("Routes", SITE + "/routes/"), (f"{a} to {b}", canonical)])]
    body = (f'<p class="lede">About {km} km, {hours} by car. Prices today along the road, in euro per litre.</p>\n{verdict}\n<div class="cards">{cards}</div>\n'
            f'<h2>Every country on the way</h2>\n<div class="tw"><table><tr><th>Country</th><th>Petrol 95</th><th>Diesel</th><th>Stations</th></tr>{table_rows}</table></div>\n'
            f'<h2>Cheapest petrol 95 within {CORRIDOR_KM:g} km of the road</h2>\n<div class="tw"><table><tr><th>Station</th><th>€/L</th><th>On the route</th><th>Off the road</th></tr>{st_rows}</table></div>\n'
            f'<h2>Plan it for your car</h2>\n<p>Your fuel use, tank level and the value of your time change the answer. Open the route planner with this drive filled in:</p>\n'
            f'<p><a class="cta" href="{plan_link(a, fa, b, fb)}">Plan {escape(a)} → {escape(b)} with my car</a></p>\n'
            f'<p class="note">Medians use only stations within {CORRIDOR_KM:g} km of the road with a fresh price; a country needs at least {MIN_PER_COUNTRY} of them to appear. '
            f'Grades show how reliable each national source is (A/B official, C unofficial or merged, D community).</p>\n')
    html = head(title, desc, canonical, ld, back="Open the live map →")
    return (html.replace("</style>", EXTRA_CSS + "</style>", 1) + crumbs([("Home", "/"), ("Routes", "/routes/"), (f"{a} to {b}", None)])
            + f"<h1>{escape(title)}</h1>\n" + body + foot(updated) + "\n</body>\n</html>\n")


def build_index(items: List[Tuple[str, str, str, int]], updated: str) -> str:
    li = "".join(f'<li><a href="/routes/{s}/">{escape(a)} → {escape(b)} <span class="sub">{km} km</span></a></li>' for s, a, b, km in items)
    canonical = SITE + "/routes/"
    html = head("Cheapest fuel on Europe's busiest drives", "Fuel prices along 20 popular European road corridors: where to fill up between two cities.", canonical,
                [breadcrumb_ld([("Home", SITE + "/"), ("Routes", canonical)])])
    return (html.replace("</style>", EXTRA_CSS + " ul.rt { list-style:none; padding:0; display:grid; gap:8px; } ul.rt a { display:block; padding:12px 14px; border:1px solid var(--border); border-radius:12px; background:var(--surf); text-decoration:none; }</style>", 1)
            + crumbs([("Home", "/"), ("Routes", None)]) + "<h1>Cheapest fuel on Europe's busiest drives</h1>\n"
            + f'<p class="lede">Pick a drive to see the price in every country on the way and the cheapest stations next to the road.</p>\n<ul class="rt">{li}</ul>\n'
            + foot(updated) + "\n</body>\n</html>\n")


def main(data_dir: Path = DATA_DIR) -> int:
    now = datetime.now(timezone.utc)
    meta_f = data_dir / "meta.json"
    if not meta_f.exists() or not SEED.exists():
        print("corridors: meta.json or route seed missing - skipped")
        return 0
    meta = json.loads(meta_f.read_text(encoding="utf-8"))
    routes = json.loads(SEED.read_text(encoding="utf-8"))
    fx = ((meta.get("fx") or {}).get("rates")) or {}
    grades = {(c.get("country") or "").upper(): c.get("grade") or "?" for c in meta.get("countries") or []}
    data = load_stations(meta, now)
    today, updated = now.date().isoformat(), now.strftime("%Y-%m-%d %H:%M")
    built: List[Tuple[str, str, str, int]] = []
    for slug, a, fa, b, fb in CORRIDORS:
        r = routes.get(slug)
        if not r:
            continue
        try:
            html = build_page(slug, a, fa, b, fb, r, collect(Line(r["pts"]), data, fx, now), grades, updated, today)
        except Exception as e:   # one corridor must never break the deploy
            print(f"corridors[{slug}]: FAILED {type(e).__name__}: {e}", file=sys.stderr)
            continue
        if html:
            write(data_dir / "routes" / slug / "index.html", html)
            built.append((slug, a, b, r["km"]))
    if not built:
        print("corridors: no page built")
        return 0
    write(data_dir / "routes" / "index.html", build_index(built, updated))
    write_sitemap(data_dir / "sitemap-routes.xml", [(SITE + "/routes/", today)] + [(f"{SITE}/routes/{s}/", today) for s, *_ in built])
    sm = data_dir / "sitemap-seo.xml"
    if sm.exists():
        t = sm.read_text(encoding="utf-8")
        if "sitemap-routes.xml" not in t:
            sm.write_text(t.replace("</sitemapindex>", f"  <sitemap><loc>{SITE}/sitemap-routes.xml</loc></sitemap>\n</sitemapindex>"), encoding="utf-8")
    print(f"corridors: {len(built)} pages")
    return 0


if __name__ == "__main__":
    sys.exit(fetch_routes() if "--fetch-routes" in sys.argv else main())
