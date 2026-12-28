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
from corridor_text import CITIES, COMMA, COUNTRIES as CNAMES, LANGS, T  # noqa: E402
from seo_pages import DATA_DIR, SITE, breadcrumb_ld, fresh_price, write_sitemap  # noqa: E402

SEED = Path(__file__).parent / "seed" / "corridor_routes.json"
VALHALLA = "https://valhalla1.openstreetmap.de/route"
CORRIDOR_KM = 3.0
MIN_PER_COUNTRY = 5
TOP_N = 8
LOW_FLOOR = 0.80   # a price under 80 % of its country's median along the road is treated as a data error, like the app does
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
        self.km = [0.0]   # cumulative km at each point (points are at least 0.5 km apart, not exactly)
        for i in range(1, len(self.pts)):
            self.km.append(self.km[-1] + hav(self.pts[i - 1], self.pts[i]))
        self.cells: Dict[Tuple[int, int], List[int]] = {}
        for i, (a, b) in enumerate(self.pts):
            self.cells.setdefault((int(a // self.CELL), int(b // self.CELL)), []).append(i)

    def near(self, lat: float, lon: float) -> Optional[Tuple[float, float]]:
        """(distance km to the line, km along the line) or None when further than CORRIDOR_KM."""
        cx, cy = int(lat // self.CELL), int(lon // self.CELL)
        best: Optional[Tuple[float, int]] = None
        for dx in (-1, 0, 1):
            for dy in (-2, -1, 0, 1, 2):   # a 0.05 deg lon cell is only 2.9 km at 59N: look two cells either side
                for i in self.cells.get((cx + dx, cy + dy), ()):
                    d = hav((lat, lon), self.pts[i])
                    if d <= CORRIDOR_KM and (best is None or d < best[0]):
                        best = (d, i)
        return (best[0], self.km[best[1]]) if best else None


# ── prices ──
def eur_price(v: float, cur: str, fx: Dict[str, float]) -> Optional[float]:
    if cur == "EUR":
        return v
    r = fx.get(cur)
    return v / r if r else None


def sup(v: float, lang: str = "en") -> str:
    """2.079 -> 2.07<sup>9</sup> (2,07<sup>9</sup> with a decimal comma): the third decimal raised, as in the app."""
    s = f"{v:.3f}"
    if lang in COMMA:
        s = s.replace(".", ",")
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
        # Luxembourg has only legal maximum prices (stations sell at them); where real station prices exist too (Belgium), the maximum is left out
        cfg = {"currency": cur, "caps_ok": all(p.get("basis") == "regulated_max" for s in stations for p in s.get("prices") or [])}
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
             " padding:12px 18px; border-radius:12px; text-decoration:none; font-weight:600; } .cta:hover { opacity:.9; }"
             " ul.rt { list-style:none; padding:0; display:grid; gap:8px; } ul.rt a { display:block; padding:12px 14px; border:1px solid var(--border); border-radius:12px; background:var(--surf); text-decoration:none; }")


def base(lang: str) -> str:
    return "/routes/" if lang == "en" else f"/routes/{lang}/"


def alts(slug: str = "") -> str:
    tail = f"{slug}/" if slug else ""
    ls = [("en", f"{SITE}/routes/{tail}")] + [(l, f"{SITE}/routes/{l}/{tail}") for l in LANGS]
    return "\n".join([f'<link rel="alternate" hreflang="{l}" href="{u}">' for l, u in ls] + [f'<link rel="alternate" hreflang="x-default" href="{ls[0][1]}">'])


def cname(cc: str, lang: str) -> str:
    return CNAMES.get(lang, {}).get(cc) or NAMES[cc]


def city(name: str, lang: str) -> str:
    return CITIES.get(lang, {}).get(name, name)


def lfoot(lang: str, updated: str) -> str:
    x = T[lang]
    return (f'<footer><p>{escape(x["foot"])} <a href="/about.html">A–D</a></p><p>{escape(x["upd"])}: {escape(updated)} UTC · '
            f'<a href="https://www.facebook.com/eurofuelprices" rel="me noopener">Facebook</a></p></footer>')


def build_page(lang: str, slug: str, a0: str, fa, b0: str, fb, route: Dict[str, Any], rows, grades: Dict[str, str], updated: str) -> Optional[str]:
    x, a, b = T[lang], city(a0, lang), city(b0, lang)
    per: Dict[str, Dict[str, Tuple[float, int]]] = {}
    for fuel, _ in FUELS:
        by: Dict[str, List[float]] = {}
        for e, cc, *_ in rows[fuel]:
            by.setdefault(cc, []).append(e)
        per[fuel] = {cc: (median(v), len(v)) for cc, v in by.items() if len(v) >= MIN_PER_COUNTRY}
    p95 = per["P95"]
    if not p95:
        return None   # nothing trustworthy to say: no page
    km, hours = route["km"], f"{route['min'] // 60} h {route['min'] % 60:02d} min"
    k = f"{CORRIDOR_KM:g}"
    title, desc = x["title"].format(a=a, b=b), x["desc"].format(a=a, b=b, km=km, k=k)
    eur = lambda v: ("€" + sup(v, lang)) if lang == "en" else sup(v, lang) + " €"
    cards = "".join(
        f'<div class="card"><div class="k">{escape(x["card"].format(c=cname(cc, lang)))}</div><div class="v">{eur(m)}</div>'
        f'<div class="s">{escape(x["median"].format(n=n))} <span class="grade">{escape(grades.get(cc, "?"))}</span></div></div>'
        for cc, (m, n) in sorted(p95.items(), key=lambda kv: kv[1][0]))
    verdict = ""
    if len(p95) > 1:
        (lo_cc, (lo, _)), (hi_cc, (hi, _)) = min(p95.items(), key=lambda kv: kv[1][0]), max(p95.items(), key=lambda kv: kv[1][0])
        dc, ds = f"{(hi - lo) * 100:.1f}", f"{(hi - lo) * FILL_L:.2f}"
        if lang in COMMA:
            dc, ds = dc.replace(".", ","), ds.replace(".", ",")
        verdict = '<p class="lede">' + x["verdict"].format(lo=escape(cname(lo_cc, lang)), hi=escape(cname(hi_cc, lang)), c=dc, s=ds, l=FILL_L) + "</p>"
    table_rows = ""
    for cc in sorted(set(per["P95"]) | set(per["DIESEL"]), key=lambda c: per["P95"].get(c, (9, 0))[0]):
        pp, dd = per["P95"].get(cc), per["DIESEL"].get(cc)
        table_rows += (f'<tr><td>{escape(cname(cc, lang))}</td><td class="p">{eur(pp[0]) if pp else "–"}</td><td class="p">{eur(dd[0]) if dd else "–"}</td>'
                       f'<td>{max(pp[1] if pp else 0, dd[1] if dd else 0)}</td></tr>')
    st_rows = "".join(
        f'<tr><td class="n">{escape(brand or x["st"])}<span class="sub">{escape(", ".join(v for v in (town, cname(cc, lang)) if v))}</span></td>'
        f'<td class="p">{eur(e)}</td><td>{escape(x["on"].format(x=f"{along:.0f}"))}</td><td>{off:.1f} km</td></tr>'
        for e, cc, town, brand, off, along in [r for r in sorted(rows["P95"]) if r[1] in p95 and r[0] >= LOW_FLOOR * p95[r[1]][0]][:TOP_N]) if p95 else ""
    canonical = f"{SITE}{base(lang)}{slug}/"
    ld = [breadcrumb_ld([(x["home"], SITE + "/"), (x["routes"], SITE + base(lang)), (f"{a} → {b}", canonical)])]
    body = (f'<p class="lede">{escape(x["lede"].format(km=km, h=hours))}</p>\n{verdict}\n<div class="cards">{cards}</div>\n'
            f'<h2>{escape(x["h_all"])}</h2>\n<div class="tw"><table><tr><th>{escape(x["th_c"])}</th><th>{escape(x["th_p"])}</th><th>{escape(x["th_d"])}</th><th>{escape(x["th_n"])}</th></tr>{table_rows}</table></div>\n'
            f'<h2>{escape(x["h_st"].format(k=k))}</h2>\n<div class="tw"><table><tr><th>{escape(x["th_s"])}</th><th>{escape(x["th_e"])}</th><th>{escape(x["th_on"])}</th><th>{escape(x["th_off"])}</th></tr>{st_rows}</table></div>\n'
            f'<h2>{escape(x["h_plan"])}</h2>\n<p>{escape(x["plan_p"])}</p>\n'
            f'<p><a class="cta" href="{plan_link(a, fa, b, fb)}">{escape(x["cta"].format(a=a, b=b))}</a></p>\n'
            f'<p class="note">{escape(x["note"].format(k=k, min=MIN_PER_COUNTRY))}</p>\n')
    html = head(title, desc, canonical, ld, lang=lang, locale=x["locale"], back=x["back"], alts=alts(slug))
    return (html.replace("</style>", EXTRA_CSS + "</style>", 1) + crumbs([(x["home"], "/"), (x["routes"], base(lang)), (f"{a} → {b}", None)])
            + f"<h1>{escape(title)}</h1>\n" + body + lfoot(lang, updated) + "\n</body>\n</html>\n")


def build_index(lang: str, items: List[Tuple[str, str, str, int]], updated: str) -> str:
    x = T[lang]
    li = "".join(f'<li><a href="{base(lang)}{s}/">{escape(city(a, lang))} → {escape(city(b, lang))} <span class="sub">{km} km</span></a></li>' for s, a, b, km in items)
    canonical = SITE + base(lang)
    html = head(x["i_title"], x["i_desc"], canonical, [breadcrumb_ld([(x["home"], SITE + "/"), (x["routes"], canonical)])],
                lang=lang, locale=x["locale"], back=x["back"], alts=alts())
    return (html.replace("</style>", EXTRA_CSS + "</style>", 1) + crumbs([(x["home"], "/"), (x["routes"], None)]) + f"<h1>{escape(x['i_title'])}</h1>\n"
            + f'<p class="lede">{escape(x["i_lede"])}</p>\n<ul class="rt">{li}</ul>\n' + lfoot(lang, updated) + "\n</body>\n</html>\n")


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
    urls: List[Tuple[str, str]] = []
    for slug, a, fa, b, fb in CORRIDORS:
        r = routes.get(slug)
        if not r:
            continue
        try:
            rows = collect(Line(r["pts"]), data, fx, now)
            pages = {lang: build_page(lang, slug, a, fa, b, fb, r, rows, grades, updated) for lang in ["en"] + LANGS}
        except Exception as e:   # one corridor must never break the deploy
            print(f"corridors[{slug}]: FAILED {type(e).__name__}: {e}", file=sys.stderr)
            continue
        if pages["en"]:
            for lang, html in pages.items():
                write(data_dir / base(lang).strip("/") / slug / "index.html", html)
                urls.append((f"{SITE}{base(lang)}{slug}/", today))
            built.append((slug, a, b, r["km"]))
    if not built:
        print("corridors: no page built")
        return 0
    for lang in ["en"] + LANGS:
        write(data_dir / base(lang).strip("/") / "index.html", build_index(lang, built, updated))
        urls.append((SITE + base(lang), today))
    write_sitemap(data_dir / "sitemap-routes.xml", urls)
    sm = data_dir / "sitemap-seo.xml"
    if sm.exists():
        t = sm.read_text(encoding="utf-8")
        if "sitemap-routes.xml" not in t:
            sm.write_text(t.replace("</sitemapindex>", f"  <sitemap><loc>{SITE}/sitemap-routes.xml</loc></sitemap>\n</sitemapindex>"), encoding="utf-8")
    print(f"corridors: {len(built)} corridors, {len(urls)} pages")
    return 0


if __name__ == "__main__":
    sys.exit(fetch_routes() if "--fetch-routes" in sys.argv else main())
