"""
Shared ANWB Points-of-Interest API scraper  (GRADE C — aggregator data, no price timestamps).

ANWB (Dutch motorist association) resells fuel-price feeds (xavvy, Appitup, ...) for most of
Europe through its Onderweg routing service. It is UNOFFICIAL and UNDOCUMENTED — treat it as a
fallback/supplement wherever a government feed exists, and as the primary only where nothing
better is available (see docs/DATA_SOURCES_AUDIT.md).

Permission: the EuroFuelPrices owner confirmed on 2026-11-07 that the use of this ANWB feed is permitted
(status listed in docs/PERMISSIONS.md). The feed stays unofficial and undocumented, so it can change without notice.

Endpoint: https://api.anwb.nl/routing/points-of-interest/v3/all
  ?type-filter=FUEL_STATION
  &bounding-box-filter={min_lat},{min_lon},{max_lat},{max_lon}

Quirks (verified 2026-10-01):
  * A bounding box that would return too many stations answers HTTP 200 with
    {"error": {"code": "limit_exceeded", ...}} and NO "value" array. Germany and Spain exceeded the
    cap as whole-country boxes (=> 0 stations for months). We therefore split a box into quadrants
    (recursively) whenever ANWB says limit_exceeded. Other countries are complete in one request.
  * The payload carries NO per-price timestamp (only value + priceTier), so every price is
    published with updated_at = null (age unknown) instead of a fake "fresh" stamp.
  * Prices come in EUR. For non-euro countries we convert with the ECB daily rate (with a
    Frankfurter fallback). If no rate exists the prices stay EUR and say so (currency field).
"""

import asyncio
import math
import re as _re
import aiohttp
from typing import Dict, List, Any, Optional, Tuple
from .base import BaseScraper
from .overpass import overpass_elements

_API_BASE = (
    "https://api.anwb.nl/routing/points-of-interest/v3/all"
    "?type-filter=FUEL_STATION"
    "&bounding-box-filter={min_lat}%2C{min_lon}%2C{max_lat}%2C{max_lon}"
)

# no total: the shared pool (12 per host, about 30 countries) queues requests and a total would count that wait; the read gap and the scraper's own TIMEOUT_S bound it
_BBOX_TIMEOUT = aiohttp.ClientTimeout(total=None, sock_connect=20, sock_read=60)
_HEADERS = {
    "User-Agent": "EuroFuelPrices/1.0 (+https://eurofuelprices.com)",   # honest: the operator can find and contact us
    "Accept": "application/json",
}

_ECB_URL = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml"
_FRANKFURTER_URL = "https://api.frankfurter.dev/v1/latest?base=EUR"
# ECB XML uses SINGLE quotes: <Cube currency='USD' rate='1.1355'/>  (the old regex only matched double)
_ECB_RE = _re.compile(r"""currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]""")
_FIXED_PEGS = {"BAM": 1.95583}          # Bosnian convertible mark: legally pegged to the euro
_ECB_DATE_RE = _re.compile(r"""time=['"](\d{4}-\d\d-\d\d)['"]""")   # <Cube time='2026-11-05'>: the reference date
_ecb_cache: Dict[str, float] = {}       # currency_code -> units per 1 EUR
_ecb_date: Optional[str] = None         # ISO date of the rates above (None when unknown)
_ecb_lock: Optional[asyncio.Lock] = None


def _set_ecb_date(d: str) -> None:
    global _ecb_date
    _ecb_date = d


def ecb_date() -> Optional[str]:
    return _ecb_date


_ecb_failed = False
# currencies the ECB reference feed publishes: if one of these has no rate, the rate fetch failed; the others (RSD, MKD, ALL, ...) never have one
_ECB_PUBLISHED = frozenset('AUD BGN BRL CAD CHF CNY CZK DKK GBP HKD HUF IDR ILS INR ISK JPY KRW MXN MYR NOK NZD PHP PLN RON SEK SGD THB TRY USD ZAR'.split())


def _set_ecb_failed() -> None:
    global _ecb_failed
    _ecb_failed = True


async def _ecb_rates(session: aiohttp.ClientSession) -> Dict[str, float]:
    """Return {currency: units_per_EUR}. Cached per process, concurrency-safe."""
    global _ecb_lock
    if _ecb_lock is None:
        _ecb_lock = asyncio.Lock()
    async with _ecb_lock:
        if _ecb_cache:
            return _ecb_cache
        if _ecb_failed:        # both hosts already failed once in this run: do not make every other country wait for the same timeouts again
            return _ecb_cache
        try:
            async with session.get(_ECB_URL, timeout=aiohttp.ClientTimeout(total=20)) as resp:
                if resp.status == 200:
                    body = await resp.text()
                    for m in _ECB_RE.finditer(body):
                        _ecb_cache[m.group(1)] = float(m.group(2))
                    d = _ECB_DATE_RE.search(body)
                    if d and _ecb_cache:
                        _set_ecb_date(d.group(1))
        except Exception as e:
            print(f"[ECB] rate fetch failed: {type(e).__name__}: {e}")
        if not _ecb_cache:
            try:
                async with session.get(_FRANKFURTER_URL, timeout=aiohttp.ClientTimeout(total=20)) as resp:
                    if resp.status == 200:
                        data = await resp.json(content_type=None)
                        _ecb_cache.update({k: float(v) for k, v in (data.get("rates") or {}).items()})
                        if data.get("date"):
                            _set_ecb_date(str(data["date"]))
            except Exception as e:
                print(f"[ECB] frankfurter fallback failed: {type(e).__name__}: {e}")
        if not _ecb_cache:
            _set_ecb_failed()
        for k, v in _FIXED_PEGS.items():
            _ecb_cache.setdefault(k, v)
        print(f"[ECB] {len(_ecb_cache)} FX rates loaded")
        return _ecb_cache


# fuelType -> (fuel_type, unit)  — EURO95 handled separately (E10 if name says so)
_FUEL_MAP = {
    "EURO98":         ("98",     "L"),   # octane 98, ethanol not stated
    "SUPER_E5":       ("E5",     "L"),   # octane 95 (see _octane_for)
    "DIESEL":         ("DIESEL", "L"),
    "DIESEL_SPECIAL": ("DIESEL_SPECIAL", "L"),   # resolved per station below
    "LPG":            ("LPG",    "L"),
    "AUTOGAS":        ("LPG",    "L"),
    "CNG":            ("CNG",    "kg"),
    "E85":            ("E85",    "L"),
    "HVO":            ("HVO100", "L"),
    "HVO100":         ("HVO100", "L"),
}


def _map_fuel(fuel_type: str, fuel_name: str) -> Optional[Tuple[str, str]]:
    if fuel_type == "EURO95":
        # ANWB labels ALL petrol 'Euro 95 (E10)' even where the real fuel is E5 (benchmark vs ES/GB
        # official feeds), so the ethanol grade is NOT stated: generic "95".
        return ("95", "L")
    return _FUEL_MAP.get(fuel_type)


_OCTANE = {"95": 95, "98": 98, "E5": 95, "E10": 95}   # ANWB-sourced petrol only (E5 here = SUPER_E5)


_MIN_TILE_DEG = 0.04   # never split below ~4 km; give up on that tile instead


_OSM_MIRRORS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]


def _near_known(lat: float, lon: float, known: List[Dict[str, Any]]) -> bool:
    dlon = 0.15 / (111.32 * max(math.cos(math.radians(lat)), 0.1))
    return any(abs(k["lat"] - lat) < 0.15 / 111.32 and abs(k["lon"] - lon) < dlon for k in known)   # shortcut: ~150 m box, not a circle


async def osm_fuel_locations(session: aiohttp.ClientSession, country: str, iso: str,
                             known: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """OpenStreetMap (ODbL) fuel-station LOCATIONS (no prices) for ISO 3166-1 alpha-2 `iso`, minus any within 150 m of a
    `known` station. If Overpass fails, the OSM rows of the previously published file are reused so stations do not vanish."""
    query = (f'[out:json][timeout:90];area["ISO3166-1"="{iso}"][admin_level=2]->.a;'
             'nwr["amenity"="fuel"](area.a);out center tags;')
    els = await overpass_elements(session, query, country, _OSM_MIRRORS)   # shared limiter: see scrapers/overpass.py
    if els is not None:
        out = []
        for i, e in enumerate(els):
            if i % 200 == 0:
                await asyncio.sleep(0)   # O(OSM x known): let the event loop breathe
            lat = e.get("lat") or (e.get("center") or {}).get("lat")
            lon = e.get("lon") or (e.get("center") or {}).get("lon")
            if lat is None or lon is None or _near_known(lat, lon, known):
                continue
            t = e.get("tags", {})
            brand = t.get("brand") or t.get("operator") or t.get("name") or ""
            out.append({"id": f"{country.lower()}_osm_{e['type'][0]}{e['id']}", "country": country,
                        "name": t.get("name") or brand or "Fuel (OSM)", "brand": brand,
                        "address": t.get("addr:street", ""), "city": t.get("addr:city", ""),
                        "lat": round(lat, 5), "lon": round(lon, 5),
                        "source": "OpenStreetMap (ODbL) - location only", "confidence": 0.4, "prices": []})
        if out:
            return out
    try:                                    # fallback: OSM rows of the last published file
        from .geocoder import resolve_pages_base
        base = await resolve_pages_base(session)
        async with session.get(f"{base}/{country.lower()}.json", timeout=aiohttp.ClientTimeout(total=30)) as r:
            prev = (await r.json(content_type=None)).get("stations", []) if r.status == 200 else []
        out = []
        for i, st in enumerate(prev):
            if i % 200 == 0:
                await asyncio.sleep(0)
            if str(st.get("source", "")).startswith("OpenStreetMap") and not _near_known(st["lat"], st["lon"], known):
                out.append(dict(st, prices=[]))
        print(f"[{country}] Overpass unavailable - reusing {len(out)} OpenStreetMap stations from the last published file")
        return out
    except Exception as e:  # noqa: BLE001
        print(f"[{country}] no OpenStreetMap stations this run: {type(e).__name__}: {e}")
        return []


class ANWBScraper(BaseScraper):
    """Base class for country scrapers backed by the ANWB POI API."""

    # Subclasses must set these:
    ISO3: str = ""                                          # e.g. "NLD", "BEL", "POL"
    BBOX: Tuple[float, float, float, float] = (0, 0, 0, 0)  # min_lat, min_lon, max_lat, max_lon
    CURRENCY = "EUR"   # override for non-eurozone countries (e.g. "PLN", "HUF", "CZK")
    TILE_STEP: Optional[float] = None   # pre-split the bbox into tiles of this many degrees
    OSM_ISO: str = ""                   # ISO 3166-1 alpha-2: also add OpenStreetMap station LOCATIONS (no prices) for thin ANWB countries
    GRADE = "C"
    REFRESH_MINUTES = 55                # unofficial feed: be gentle (about hourly)

    _CONCURRENCY = 8
    _skipped_tiles = 0

    # ── ANWB access ───────────────────────────────────────────────────────────

    async def _query(self, bb: Tuple[float, float, float, float], sem: asyncio.Semaphore,
                     depth: int = 0) -> List[Dict[str, Any]]:
        """Fetch one bbox; on ANWB's limit_exceeded split it into 4 quadrants and recurse."""
        min_lat, min_lon, max_lat, max_lon = bb
        url = _API_BASE.format(min_lat=min_lat, min_lon=min_lon, max_lat=max_lat, max_lon=max_lon)
        data: Optional[dict] = None
        for attempt in range(3):
            try:
                async with sem:
                    async with self.session.get(url, headers=_HEADERS,
                                                timeout=_BBOX_TIMEOUT) as resp:
                        if resp.status == 200:
                            data = await resp.json(content_type=None)
                            break
                        print(f"[{self.COUNTRY}] ANWB HTTP {resp.status} (attempt {attempt + 1})")
            except Exception as e:
                print(f"[{self.COUNTRY}] ANWB fetch error: {type(e).__name__}: {e} (attempt {attempt + 1})")
            await asyncio.sleep(2 * (attempt + 1))
        if not isinstance(data, dict):
            raise RuntimeError(f"ANWB bbox {bb} failed after retries")

        err = data.get("error")
        if isinstance(err, dict):
            if err.get("code") == "limit_exceeded":
                if (max_lat - min_lat) <= _MIN_TILE_DEG * 2 and (max_lon - min_lon) <= _MIN_TILE_DEG * 2:
                    print(f"[{self.COUNTRY}] ANWB tile {bb} still over limit at minimum size — skipped")
                    self._skipped_tiles += 1
                    return []
                mid_lat, mid_lon = (min_lat + max_lat) / 2, (min_lon + max_lon) / 2
                quads = [
                    (min_lat, min_lon, mid_lat, mid_lon), (min_lat, mid_lon, mid_lat, max_lon),
                    (mid_lat, min_lon, max_lat, mid_lon), (mid_lat, mid_lon, max_lat, max_lon),
                ]
                parts = await asyncio.gather(*(self._query(q, sem, depth + 1) for q in quads))
                return [s for part in parts for s in part]
            raise RuntimeError(f"ANWB error {err.get('code')}: {err.get('message')}")
        return data.get("value", []) or []

    def _initial_tiles(self) -> List[Tuple[float, float, float, float]]:
        min_lat, min_lon, max_lat, max_lon = self.BBOX
        step = self.TILE_STEP
        if not step:
            return [self.BBOX]
        tiles = []
        lat = min_lat
        while lat < max_lat:
            lon = min_lon
            while lon < max_lon:
                tiles.append((round(lat, 4), round(lon, 4),
                              round(min(lat + step, max_lat), 4), round(min(lon + step, max_lon), 4)))
                lon += step
            lat += step
        return tiles

    # ── scraper ───────────────────────────────────────────────────────────────

    async def _osm_locations(self, known: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        return await osm_fuel_locations(self.session, self.COUNTRY, self.OSM_ISO, known)

    async def fetch_stations(self) -> List[Dict[str, Any]]:
        sem = asyncio.Semaphore(self._CONCURRENCY)
        self._skipped_tiles = 0
        parts = await asyncio.gather(*(self._query(t, sem) for t in self._initial_tiles()))
        if self._skipped_tiles:
            print(f"[{self.COUNTRY}] WARNING: {self._skipped_tiles} ANWB tile(s) skipped at minimum size - coverage incomplete")
        raw: Dict[str, Dict[str, Any]] = {}
        for part in parts:
            for s in part:
                sid = s.get("id")
                if sid and sid not in raw:
                    raw[sid] = s

        stations = []
        for sid, s in raw.items():
            addr = s.get("address", {}) or {}
            if addr.get("iso3CountryCode") != self.ISO3:
                continue
            coords = s.get("coordinates", {}) or {}
            lat, lon = coords.get("latitude"), coords.get("longitude")
            if lat is None or lon is None:
                continue

            prices = []
            for p in s.get("prices", []) or []:
                mapped = _map_fuel(p.get("fuelType", ""), p.get("fuelName", ""))
                if mapped is None:
                    continue
                val = p.get("value")
                if not isinstance(val, (int, float)) or val <= 0:
                    continue
                fuel_type, unit = mapped
                # EUR as delivered; converted to local currency below when a rate exists
                entry = {"fuel_type": fuel_type, "price": float(val), "currency": "EUR",
                         "unit": unit, "updated_at": None}
                if fuel_type in _OCTANE:
                    entry["octane"] = _OCTANE[fuel_type]
                prices.append(entry)

            # One price per octane bucket: collapse duplicates (e.g. EURO95 + SUPER_E5) to the lower.
            best: Dict[int, Dict[str, Any]] = {}
            for p in prices:
                o = p.get("octane")
                if o and (o not in best or p["price"] < best[o]["price"]):
                    best[o] = p
            prices = [p for p in prices if not p.get("octane") or best[p["octane"]] is p]

            # Regular vs premium diesel: a station must never carry two DIESEL prices (benchmark
            # 2026-10-07: they differ by 7-24 ct). Prefer the regular one; use "special" only when
            # it is the only diesel the station reports (ANWB tags regular diesel as premium in HR).
            if any(p["fuel_type"] == "DIESEL" for p in prices):
                prices = [p for p in prices if p["fuel_type"] != "DIESEL_SPECIAL"]
            else:
                for p in prices:
                    if p["fuel_type"] == "DIESEL_SPECIAL":
                        p["fuel_type"] = "DIESEL"

            safe_id = str(sid).replace("|", "_").replace(" ", "_")
            stations.append({
                "id":         f"{self.COUNTRY.lower()}_{safe_id}",
                "country":    self.COUNTRY,
                "name":       s.get("title", ""),
                "brand":      s.get("title", ""),
                "address":    addr.get("streetAddress", ""),
                "city":       addr.get("city", ""),
                "lat":        lat,
                "lon":        lon,
                "source":     self.SOURCE,
                "confidence": self.CONFIDENCE,
                "prices":     prices,        # [] = known location, price unavailable
            })

        # Convert EUR -> local currency when the country doesn't use EUR
        if self.CURRENCY != "EUR" and stations:
            rates = await _ecb_rates(self.session)
            rate = rates.get(self.CURRENCY)
            if rate:
                for st in stations:
                    for p in st["prices"]:
                        p["price"] = round(p["price"] * rate, 2 if rate > 20 else 3)
                        p["currency"] = self.CURRENCY
            elif self.CURRENCY in _ECB_PUBLISHED and any(st["prices"] for st in stations):
                # EUR prices in a country that is shown in another currency would be thrown out as outliers or, worse, read as wrong prices:
                # fail the source so the last good file stays (stale) instead
                raise RuntimeError(f"no FX rate for {self.CURRENCY} (ECB and Frankfurter unreachable)")

        priced = sum(1 for st in stations if st["prices"])
        print(f"[{self.COUNTRY}] {len(stations)} stations ({priced} priced) from ANWB API")
        if self.OSM_ISO:
            osm = await self._osm_locations(stations)
            stations = stations + osm
            print(f"[{self.COUNTRY}] +{len(osm)} OpenStreetMap location-only stations")
        return stations
