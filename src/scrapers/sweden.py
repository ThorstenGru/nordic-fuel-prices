"""
Sweden fuel price scraper.

Station locations: OpenStreetMap (Overpass API) — all brands, GPS included (the location backbone).
Prices:           bensinpriser.nu read from the site itself (_bensinpriser.py) — crowd + station-owner reported.
                  GRADE D (community). Realistic ceiling ~20 % of all Swedish stations.

Why prices are scarce in Sweden: no statutory duty to report prices exists, and the major
chains (Circle K, OKQ8, Preem, St1) do not publish per-station prices online. See
docs/REGULATORY_REPORTING.md. Stations without a crowd price stay on the map as location-only pins.

Feed key format (verified 2026-10-01):
    {lan_slug}_{Brand}_{City}__{Street}[__{Sublocality}]__{fuel}      e.g.
    stockholmslan_St1_Taby__Enhagsvagen_2__Roslags_Nasby__95
The previous parser expected camelCase and silently matched NOTHING, so every priced station was
dropped (0 priced stations for months). The feed also carries ``created_at`` per county, which we
now use as the real price timestamp.
"""

import aiohttp
import asyncio
import json
import re
import unicodedata
from datetime import datetime, timezone
from collections import defaultdict
from pathlib import Path
from typing import List, Dict, Any, Tuple, Optional


from merge_engine import MergeConfig, SourceResult, merge_sources
from .base import BaseScraper, dist_m
from ._anwb import ANWBScraper, _ecb_rates
from . import geocoder as _geo
from . import _bensinpriser


# ── OpenStreetMap (Overpass API) ───────────────────────────────────────────────

OVERPASS_URLS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",   # last resort (works when others time out)
]
BACKBONE_FILE = "se_osm_backbone.json"   # last good OSM snapshot, re-published with every run
_PERSONAL_TAG = re.compile(r"(^|:)(e-?mail|phone|mobile|fax)(:|$)", re.I)   # contact details are never needed here and the snapshot is public


def strip_personal_tags(els: list) -> list:
    """Drop e-mail / phone / fax tags from OSM elements (in place; the file is published)."""
    for e in els:
        tags = e.get("tags") if isinstance(e, dict) else None
        if tags:
            for k in [k for k in tags if _PERSONAL_TAG.search(k)]:
                del tags[k]
    return els
OVERPASS_QUERY = """[out:json][timeout:60];
area["ISO3166-1"="SE"]->.se;
(
  node["amenity"="fuel"](area.se);
  way["amenity"="fuel"](area.se);
);
out center tags;"""
OVERPASS_HEADERS = {
    "User-Agent": "EuroFuelPrices/1.0 (https://github.com/ThorstenGru/nordic-fuel-prices)",
}


MATCH_RADIUS_M = 150                 # geocoded priced station -> existing OSM station


# ── Normalisation ─────────────────────────────────────────────────────────────

def _norm(s: str) -> str:
    """Lowercase, strip diacritics, keep alphanumerics only."""
    nfkd = unicodedata.normalize("NFD", (s or "").lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in nfkd if not unicodedata.combining(c)))


def _restore_diacritics(stations: List[Dict[str, Any]]) -> None:
    """Some sources write "Are"/"Malmo" for "Åre"/"Malmö": give an ASCII-only city the accented spelling used elsewhere in the same country."""
    best: Dict[str, Dict[str, int]] = defaultdict(dict)
    for s in stations:
        c = (s.get("city") or "").strip()
        if c and not c.isascii():
            best[_norm(c)][c] = best[_norm(c)].get(c, 0) + 1
    for s in stations:
        c = (s.get("city") or "").strip()
        if c and c.isascii() and _norm(c) in best:
            s["city"] = max(best[_norm(c)], key=best[_norm(c)].get)


def _brand_key(raw: str) -> str:
    n = _norm(raw)
    if not n:
        return ""
    if n.startswith("circlek") or "statoil" in n:
        return "circlek"
    if n.startswith("okq8") or n in ("ok", "q8") or (n.startswith("ok") and "q8" in n):
        return "okq8"
    if n.startswith("preem"):
        return "preem"
    if n.startswith("st1") or n.startswith("shell"):   # St1 rebranded Shell Sweden
        return "st1"
    for b in ("ingo", "qstar", "tanka", "gulf", "pump", "dinx"):
        if n.startswith(b):
            return b
    return n[:14]


def _street_token(street: str) -> str:
    """First alphabetic word of a street, normalised ('Enhagsvägen 2' -> 'enhagsvagen')."""
    m = re.search(r"[^\W\d_]+", street or "", flags=re.UNICODE)
    return _norm(m.group(0)) if m else ""


# ── Scraper ────────────────────────────────────────────────────────────────────

# ANWB's Swedish petrol and diesel prices are unusable (95 lags the tax rise and has outliers of 11-13 SEK, 98 is often below 95, diesel
# spreads 18-26 SEK where the real prices sit within 1 SEK). Where bensinpriser.nu has no price, 95 and diesel are replaced by the EU Weekly Oil Bulletin
# national average x ECB rate (+ petrol tax steps that took effect after the bulletin date), and ANWB 98 is dropped.
# shortcut: one flat national value per fuel for every station that only has an ANWB price (no per-station spread); drop when a better source covers them.
SE_TAX_STEPS = [("2026-12-01", 3.00), ("2027-01-01", 0.125)]   # petrol tax rises incl. VAT, SEK/l; same list as SE_TAX_STEPS in web/app.js (no diesel step known)
WOB_FILE = Path(__file__).resolve().parents[2] / "data" / "wob_history.json"
REF_KEY = {"95": "p", "DIESEL": "d"}   # our fuel type -> bulletin series


def se_ref(wob: Any, rate: float, today: str, key: str = "p") -> Optional[Tuple[float, str]]:
    """(SEK/l, bulletin date) from the bulletin's newest Swedish average (key p = petrol, d = diesel), or None when anything is missing."""
    try:
        eur, dates = wob["c"]["SE"][key], wob["dates"]
        val, d = float(eur[-1]), str(dates[len(dates) - 1])
    except (KeyError, TypeError, ValueError, IndexError):
        return None
    if not (val > 0 and rate > 0):
        return None
    add = sum(a for f, a in SE_TAX_STEPS if f > d and f <= today) if key == "p" else 0
    return round(val * rate + add, 2), d


def apply_ref(stations: List[Dict[str, Any]], refs: Dict[str, Tuple[float, str]]) -> int:
    """Overwrite ANWB's price of every fuel in refs ({fuel_type: (price, date)}), drop ANWB 98; returns how many prices changed."""
    n = 0
    for st in stations:
        keep = []
        for p in st["prices"]:
            if p.get("source") == "anwb":
                if p.get("fuel_type") == "98":
                    n += 1
                    continue
                r = refs.get(p.get("fuel_type"))
                if r:
                    p.update(price=r[0], updated_at=r[1] + "T00:00:00+00:00", source="eu_oil_bulletin")
                    n += 1
            keep.append(p)
        st["prices"] = keep
    return n


class _SEAnwb(ANWBScraper):
    """ANWB's Swedish feed (~1.5k stations with diesel/95 in EUR, converted to SEK, no timestamps)."""
    COUNTRY    = "SE"
    ISO3       = "SWE"
    CURRENCY   = "SEK"
    BBOX       = (55.0, 10.9, 69.1, 24.2)
    SOURCE     = "anwb.nl (ANWB POI API)"
    CONFIDENCE = 0.80


class SwedenScraper(BaseScraper):
    COUNTRY    = "SE"
    CURRENCY   = "SEK"
    SOURCE     = "openstreetmap.org + bensinpriser.nu + anwb.nl"
    CONFIDENCE = 0.70
    GRADE      = "D"
    TIMEOUT_S = 1500       # a normal run took 843-869 s (2026-12-29) and 900 was too tight; _bensinpriser.BUDGET_S stops the page reading earlier
    REFRESH_MINUTES = 180  # bensinpriser.nu is read page by page (about 100 requests a run): every 3 hours, as the old feed refreshed

    async def fetch_stations(self) -> List[Dict[str, Any]]:
        osm_els, priced, anwb = await asyncio.gather(
            self._fetch_osm(), self._fetch_all_counties(), _SEAnwb(self.session).fetch_stations(),
            return_exceptions=True)
        osm_err = None
        if isinstance(osm_els, Exception) or not osm_els:
            osm_err = str(osm_els) if isinstance(osm_els, Exception) else "empty"
            osm_els = []
        priced_err = None
        if isinstance(priced, Exception):
            priced_err = str(priced)
            print(f"[SE/bensinpriser] failed: {priced}")
            priced = []
        anwb_err = None
        if isinstance(anwb, Exception):
            anwb_err = str(anwb)
            print(f"[SE/ANWB] failed: {anwb}")
            anwb = []

        osm_stations = self._parse_osm(osm_els)
        by_brand_city: Dict[Tuple[str, str], List[Dict]] = defaultdict(list)
        by_brand_street: Dict[Tuple[str, str], List[Dict]] = defaultdict(list)
        by_city_street: Dict[Tuple[str, str], List[Dict]] = defaultdict(list)
        for s in osm_stations:
            bk, ck, st = s.pop("_bk", ""), s.pop("_ck", ""), s.pop("_st", "")
            if bk and ck:
                by_brand_city[(bk, ck)].append(s)
            if bk and st:
                by_brand_street[(bk, st)].append(s)
            if ck and st:
                by_city_street[(ck, st)].append(s)

        def free(cands: List[Dict]) -> List[Dict]:
            return [c for c in cands if not c["prices"]]

        def attach(osm_st: Dict, p: Dict) -> None:
            osm_st["prices"] = p["prices"]
            osm_st["source"] = "bensinpriser.nu"
            osm_st["confidence"] = 0.70

        unmatched: List[Dict] = []
        matched_n = 0
        for p in priced:
            bk, ck, st = _brand_key(p["brand"]), _norm(p["city"]), _street_token(p["street_q"])
            cand: Optional[Dict] = None
            options = free(by_brand_city.get((bk, ck), []))
            if options and st:
                same_street = [c for c in options if _street_token(c.get("address", "")) == st]
                options = same_street or options
            if options:
                cand = options[0]
            elif st and bk:
                opts = free(by_brand_street.get((bk, st), []))
                cand = opts[0] if opts else None
            if cand is None and st and ck and bk in ("ovriga", ""):
                opts = free(by_city_street.get((ck, st), []))
                cand = opts[0] if opts else None
            if cand is not None:
                attach(cand, p)
                matched_n += 1
            else:
                unmatched.append(p)

        # (no geocoding step: bensinpriser rows carry no geo_key, so it was a no-op)
        osm_cells: Dict[Tuple[int, int], List[Dict]] = defaultdict(list)
        for s in osm_stations:
            osm_cells[(round(s["lat"] / 0.002), round(s["lon"] / 0.002))].append(s)

        extra: List[Dict] = []
        snapped = 0
        for p in unmatched:
            p.pop("geo_key", None)
            if p.get("lat") is None:
                continue
            bk = _brand_key(p["brand"])
            cx, cy = round(p["lat"] / 0.002), round(p["lon"] / 0.002)
            best, best_d = None, 1e9
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    for s in osm_cells.get((cx + dx, cy + dy), []):
                        if s["prices"]:
                            continue
                        sbk = _brand_key(s.get("brand", ""))
                        if bk not in ("ovriga", "") and sbk and sbk != bk:
                            continue
                        d = dist_m(p["lat"], p["lon"], s["lat"], s["lon"])
                        if d < best_d:
                            best, best_d = s, d
            if best is not None and best_d <= MATCH_RADIUS_M:
                attach(best, p)
                snapped += 1
            else:
                extra.append(p)

        crowd = [o for o in osm_stations if o["prices"]] + extra
        geometry = [o for o in osm_stations if not o["prices"]]
        results = [
            SourceResult("bensinpriser", "bensinpriser.nu (crowd, matched onto OSM)", crowd, 2, "crowd", "SEK",
                         ok=priced_err is None, error=priced_err),
            SourceResult("anwb", "ANWB", anwb, 9, "aggregator", "SEK", ok=anwb_err is None, error=anwb_err),
            SourceResult("osm", "OpenStreetMap", geometry, 99, "geometry", "SEK",
                         ok=osm_err is None, error=osm_err),
        ]
        usable = sum(len(r.stations) for r in results if r.ok and r.kind != "geometry")
        if osm_err is not None and usable <= 1000:
            # Without the OSM backbone (and no other source with >1000 stations) we would publish a
            # regression. Raise so the pipeline keeps the last good file.
            raise RuntimeError(f"OSM backbone unavailable: {osm_err}")
        all_stations, self.merge_report = merge_sources(results, MergeConfig(country="SE"))
        rp = self.merge_report
        print(f"[SE] {len(all_stations)} stations total, {rp['priced_station_count']} with prices "
              f"(OSM match {matched_n}, geocode-snap {snapped}, own pin {len(extra)}, "
              f"{len(priced) - matched_n - snapped - len(extra)} priced but un-locatable; "
              f"conflicts {rp['conflicts']}, outliers {rp['outliers_dropped']}, failed {rp['failed_sources']})")
        # ANWB petrol/diesel are unusable in Sweden (see se_ref); bensinpriser prices come from another source and stay untouched
        try:
            rate = (await _ecb_rates(self.session)).get("SEK", 0)
            wob = json.loads(WOB_FILE.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            rate, wob = 0, None
        today = datetime.now(timezone.utc).date().isoformat()
        refs = {ft: r for ft, k in REF_KEY.items() if (r := se_ref(wob, rate, today, k))}
        if refs:
            print(f"[SE] ANWB prices replaced by the EU bulletin reference {({f: r[0] for f, r in refs.items()})} SEK/l: {apply_ref(all_stations, refs)} prices changed or dropped")
        else:
            print("[SE] no bulletin reference: ANWB prices kept as they are")
        _restore_diacritics(all_stations)
        return all_stations

    # ── OSM fetch ──────────────────────────────────────────────────────────────

    async def _fetch_osm(self) -> list:
        els = strip_personal_tags(await self._fetch_osm_live())
        path = _geo._DATA_DIR / BACKBONE_FILE
        if els:
            try:
                _geo._DATA_DIR.mkdir(exist_ok=True)
                with open(path, "w", encoding="utf-8") as f:
                    json.dump(els, f, ensure_ascii=False, separators=(",", ":"))
            except OSError as e:
                print(f"[SE/OSM] snapshot save failed: {e}")
            return els
        # Overpass is down: fall back to the last good snapshot published on GitHub Pages
        try:
            base = await _geo.resolve_pages_base(self.session)
            async with self.session.get(f"{base}/{BACKBONE_FILE}",
                                        timeout=aiohttp.ClientTimeout(total=60)) as resp:
                if resp.status == 200:
                    els = strip_personal_tags(await resp.json(content_type=None))
                    if els:
                        print(f"[SE/OSM] Overpass down — using cached backbone ({len(els)} elements)")
                        _geo._DATA_DIR.mkdir(exist_ok=True)
                        with open(path, "w", encoding="utf-8") as f:   # keep it published
                            json.dump(els, f, ensure_ascii=False, separators=(",", ":"))
                        return els
        except Exception as e:
            print(f"[SE/OSM] cached backbone unavailable: {type(e).__name__}: {e}")
        # Last resort: a snapshot committed to the repo itself. This is the one tier that can
        # never be wiped — gh-pages is force-orphaned every run, so if Overpass AND the published
        # cache both fail on the same run (as happened 2026-10-02: a Overpass outage hit before any
        # cache snapshot had ever been published), there would otherwise be nothing left to fall
        # back to and Sweden goes to zero stations. Goes stale over time but keeps the map alive.
        try:
            seed_path = Path(__file__).parent.parent / "seed" / BACKBONE_FILE
            with open(seed_path, "r", encoding="utf-8") as f:
                els = strip_personal_tags(json.load(f))
            if els:
                print(f"[SE/OSM] Overpass + published cache both down — using repo seed ({len(els)} elements, may be stale)")
                try:
                    _geo._DATA_DIR.mkdir(exist_ok=True)
                    with open(path, "w", encoding="utf-8") as f:   # keep it published so the next run's cache tier has something
                        json.dump(els, f, ensure_ascii=False, separators=(",", ":"))
                except OSError as e:
                    print(f"[SE/OSM] snapshot save failed: {e}")
                return els
        except Exception as e:
            print(f"[SE/OSM] repo seed unavailable: {type(e).__name__}: {e}")
        raise RuntimeError("OSM backbone unavailable (all Overpass mirrors, cache and repo seed failed)")

    async def _fetch_osm_live(self) -> list:
        last_err = "no mirror tried"
        for attempt in range(len(OVERPASS_URLS) + 2):
            url = OVERPASS_URLS[attempt % len(OVERPASS_URLS)]
            try:
                async with self.session.post(
                    url, data={"data": OVERPASS_QUERY}, headers=OVERPASS_HEADERS,
                    timeout=aiohttp.ClientTimeout(total=70),
                ) as resp:
                    if resp.status == 200:
                        data = await resp.json(content_type=None)
                        els = data.get("elements", [])
                        if len(els) > 500:          # Sweden has ~3,000+; fewer = broken/partial mirror
                            return els
                        last_err = f"{url}: only {len(els)} elements"
                    else:
                        last_err = f"{url}: HTTP {resp.status}"
            except Exception as e:
                last_err = f"{url}: {type(e).__name__} {e}"
            print(f"[SE/OSM] {last_err} (attempt {attempt + 1})")
            await asyncio.sleep(3)
        return []

    def _parse_osm(self, elements: list) -> List[Dict]:
        stations: List[Dict] = []
        seen: set = set()
        cells: Dict[Tuple[int, int], List[Dict]] = defaultdict(list)   # de-dup node+way of one pump
        for el in elements:
            eid = el.get("id")
            if (el.get("type"), eid) in seen:
                continue
            seen.add((el.get("type"), eid))

            if el["type"] == "node":
                lat, lon = el.get("lat"), el.get("lon")
            else:
                c = el.get("center", {})
                lat, lon = c.get("lat"), c.get("lon")
            if lat is None or lon is None:
                continue

            tags = el.get("tags", {})
            brand = tags.get("brand") or tags.get("operator") or tags.get("name") or ""
            bk = _brand_key(brand)
            cell = (round(lat / 0.0005), round(lon / 0.0005))
            dup = False
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    for o in cells.get((cell[0] + dx, cell[1] + dy), []):
                        if dist_m(lat, lon, o["lat"], o["lon"]) <= 30 and (not bk or not o["_bk"] or bk == o["_bk"]):
                            dup = True
            if dup:
                continue

            name = tags.get("name") or tags.get("brand") or tags.get("operator") or "Bränslestation"
            city = (tags.get("addr:city") or tags.get("addr:town")
                    or tags.get("addr:village") or tags.get("addr:municipality") or "")
            street = tags.get("addr:street", "")
            address = f"{street} {tags.get('addr:housenumber', '')}".strip()
            st = {
                "id": f"se_osm_{el.get('type', 'n')[0]}{eid}",
                "country": "SE", "name": name, "brand": brand, "address": address, "city": city,
                "lat": lat, "lon": lon, "source": "openstreetmap.org", "confidence": 0.75,
                "prices": [], "_bk": bk, "_ck": _norm(city), "_st": _street_token(street),
            }
            cells[cell].append(st)
            stations.append(st)

        print(f"[SE/OSM] {len(stations)} stations")
        return stations

    # ── bensinpriser.nu (read from the site; the henrikhjelm.se proxy ended 2026-11) ──────────────────────────

    async def _fetch_all_counties(self) -> List[Dict]:
        return await _bensinpriser.fetch(self.session, self.price_entry)
