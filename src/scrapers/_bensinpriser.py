"""bensinpriser.nu (Swedish crowd and station-owner prices), read from the site itself.

The old route through henrikhjelm.se ended in 2026-11 (its author stopped it). The site's owner has allowed reading the site
(owner's statement 2026-12-01, docs/PERMISSIONS.md), and it has no documented API, so this reads two things it serves to every visitor:
  1. /karta/data?mode=overview   one JSON file: every station with coordinates, address, commune, county and a page link (about 3,100)
  2. /stationer/<fuel>/<county>/<commune>[/<n>]   the price list of one commune: brand, commune, address, date and exact price (14 rows a page).
     National and county lists are sorted by price and paged with an unstable order (many equal prices): they repeat some stations and miss others,
     so only the communes that the overview marks as having a current price for the fuel are read (about 190 per fuel), each usually one page.
Joined on the station page link, so the stations come with coordinates and need no geocoding.

Politeness: honest user agent, one request at a time with a pause before each, a page cap, the site's own freshness rule (a price counts for 3 days),
and a stop at the first sign of "too many requests" (HTTP 429: the run ends, the other sources carry on). About 210 requests a run (95 and 98);
the scraper that calls this runs every 3 hours.
"""
import asyncio
import html
import re
import time
from datetime import date, datetime, timedelta, timezone
from typing import Any, Callable, Dict, List, Optional

import aiohttp

BASE = "https://bensinpriser.nu"
# Cloudflare on bensinpriser.nu answers 403 to a self-declared bot UA (2026-12-20); the site owner allowed us to identify as a browser (owner's statement relayed 2026-12-21, docs/PERMISSIONS.md).
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36", "Accept-Language": "sv,en;q=0.5"}
# site fuel -> (our fuel type, unit, octane)
FUELS = {"95": ("E10", "L", 95), "98": ("E5", "L", 98), "diesel": ("DIESEL", "L", None)}
TIER_KEY = {"95": "price95", "98": "price98", "diesel": "priceDiesel"}   # key of the overview's price tier; 0 = no current price
MAX_PAGES = 8            # the biggest commune has 26 priced stations (2 pages); the cap only stops a runaway loop
DELAY_S = 1.0            # pause before every request
CONCURRENCY = 1          # one request at a time: with three at once the site answered 429 (too many requests)
ACTIVE_FUELS = ("95", "98", "diesel")   # 98 adds about 16 communes; diesel (about 450 stations, ~100 more requests) replaced ANWB, whose diesel list prices spread 18-26 SEK where the real ones sit within 1 SEK
BUDGET_S = 1200          # stop reading after this and keep the rows; must stay well under SwedenScraper.TIMEOUT_S, which drops the whole country
MAX_AGE = timedelta(days=3)   # the site's own rule: a price is current for at most 3 days
PRICE_MIN, PRICE_MAX = 8.0, 45.0   # SEK per litre, plausibility band

_ROW = re.compile(r'<li class="cp-row"[^>]*>(.*?)</li>', re.S)
_LINK = re.compile(r'href="(/station/[^"]+)"')
_TITLE = re.compile(r'<div class="cp-title"><b>(.*?)</b>\s*<span class="cp-commune">(.*?)</span>', re.S)
_ADDR = re.compile(r'<div class="cp-addr">(.*?)</div>', re.S)
_DATE = re.compile(r'<span class="cp-date">\s*(\d{1,2})/(\d{1,2})-(\d{2})\s*</span>')
_PRICE = re.compile(r'<div class="cp-price">\s*(\d{1,2}[.,]\d{1,2})\s*<small>', re.S)


def _clean(s: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()


def parse_rows(page: str) -> List[Dict[str, Any]]:
    """Rows of one list page that carry a station link and an exact price. A row without a price (the 'missing' call to action) is skipped."""
    out = []
    for m in _ROW.finditer(page):
        row = m.group(1)
        link, title, price, dt = _LINK.search(row), _TITLE.search(row), _PRICE.search(row), _DATE.search(row)
        if not (link and title and price and dt):
            continue
        addr = _ADDR.search(row)
        try:
            d = date(2000 + int(dt.group(3)), int(dt.group(2)), int(dt.group(1)))
            p = float(price.group(1).replace(",", "."))
        except ValueError:
            continue
        out.append({"link": link.group(1), "brand": _clean(title.group(1)), "city": _clean(title.group(2)),
                    "address": _clean(addr.group(1)) if addr else "", "date": d, "price": p})
    return out


def new_rows(got: List[Dict[str, Any]], seen: set) -> List[Dict[str, Any]]:
    """Rows whose station link was not seen yet in this list. A page past the last one repeats the last page instead of failing, so an empty result ends the list."""
    out = []
    for r in got:
        if r["link"] not in seen:
            seen.add(r["link"])
            out.append(r)
    return out


def communes_with_price(idx: Dict[str, Dict[str, Any]], fuel: str) -> List[Any]:
    """(county link, commune link) of every commune with at least one station that has a current price for the fuel."""
    key = TIER_KEY[fuel]
    return sorted({(v["county_link"], v["commune_link"]) for v in idx.values()
                   if v["county_link"] and v["commune_link"] and (v["tiers"].get(key) or 0) > 0})


def overview_index(doc: Any) -> Dict[str, Dict[str, Any]]:
    """overview JSON -> {station page link: {lat, lon, county}}. Anything malformed is skipped."""
    idx: Dict[str, Dict[str, Any]] = {}
    for s in (doc.get("stations") if isinstance(doc, dict) else None) or []:
        try:
            idx[s["link"]] = {"lat": float(s["lat"]), "lon": float(s["lng"]), "county": s.get("county") or "", "county_link": s.get("countyLink") or "",
                              "commune_link": s.get("communeLink") or "", "tiers": s.get("tiers") or {}}
        except (KeyError, TypeError, ValueError):
            continue
    return idx


def build_stations(rows_by_fuel: Dict[str, List[Dict[str, Any]]], idx: Dict[str, Dict[str, Any]], price_entry: Callable[..., Dict],
                   today: date) -> List[Dict[str, Any]]:
    """Join price rows (per site fuel) with the overview into station dicts of the shape sweden.py matches onto OSM."""
    by_link: Dict[str, Dict[str, Any]] = {}
    for fuel, rows in rows_by_fuel.items():
        ft, unit, octane = FUELS[fuel]
        for r in rows:
            if not PRICE_MIN <= r["price"] <= PRICE_MAX or today - r["date"] > MAX_AGE or r["date"] > today + timedelta(days=1):
                continue
            geo = idx.get(r["link"], {})
            st = by_link.get(r["link"])
            if st is None:
                street = r["address"]
                st = by_link[r["link"]] = {
                    "id": "se_bp" + r["link"].replace("/station", "").replace("/", "_"), "country": "SE",
                    "name": f"{r['brand']} · {street}, {r['city']}" if street else f"{r['brand']} · {r['city']}",
                    "brand": r["brand"], "address": street, "city": r["city"], "street_q": street,
                    "geo_key": "", "county": geo.get("county", ""), "lat": geo.get("lat"), "lon": geo.get("lon"),
                    "source": "bensinpriser.nu", "confidence": 0.70, "prices": [],
                }
            # the date has no time of day: take its start, so a price is never shown fresher than it is
            stamp = datetime(r["date"].year, r["date"].month, r["date"].day, tzinfo=timezone.utc)
            st["prices"].append(price_entry(ft, r["price"], unit, updated_at=stamp, octane=octane))
    return [s for s in by_link.values() if s["prices"]]


class RateLimited(RuntimeError):
    """The site asked us to slow down (HTTP 429): end the run instead of pushing on."""


async def _get(session: aiohttp.ClientSession, url: str, as_json: bool = False):
    for attempt in range(3):
        try:
            async with session.get(url, headers=UA, timeout=aiohttp.ClientTimeout(total=40)) as resp:
                if resp.status == 200:
                    return await (resp.json(content_type=None) if as_json else resp.text())
                if resp.status == 404:   # past the last page of a list: not an error
                    return None
                if resp.status == 429:
                    raise RateLimited(f"bensinpriser.nu answered 429 for {url}")
                print(f"[SE/bensinpriser] {url}: HTTP {resp.status} (attempt {attempt + 1})")
        except RateLimited:
            raise
        except Exception as e:  # noqa: BLE001 - network noise, retried
            print(f"[SE/bensinpriser] {url}: {type(e).__name__} {e} (attempt {attempt + 1})")
        await asyncio.sleep(2 * (attempt + 1))
    return None


async def fetch(session: aiohttp.ClientSession, price_entry: Callable[..., Dict], today: Optional[date] = None) -> List[Dict[str, Any]]:
    """All current station prices as station dicts. Raises when nothing could be read, so the caller marks the source failed."""
    today = today or datetime.now(timezone.utc).date()
    doc = await _get(session, f"{BASE}/karta/data?mode=overview", as_json=True)
    idx = overview_index(doc)
    if not idx:
        raise RuntimeError("bensinpriser.nu overview unreadable")
    sem = asyncio.Semaphore(CONCURRENCY)
    limited = asyncio.Event()   # set by the first 429 or the time budget: every other task stops asking, what was read so far is kept
    start = time.monotonic()

    async def commune_rows(fuel: str, county: str, commune: str) -> List[Dict[str, Any]]:
        rows: List[Dict[str, Any]] = []
        seen: set = set()
        for n in range(MAX_PAGES):
            async with sem:
                if limited.is_set():
                    break
                if time.monotonic() - start >= BUDGET_S:
                    limited.set()
                    print(f"[SE/bensinpriser] time budget of {BUDGET_S} s used up; stopping, keeping the rows read so far")
                    break
                await asyncio.sleep(DELAY_S)
                try:
                    page = await _get(session, f"{BASE}/stationer/{fuel}/{county}/{commune}" + (f"/{n}" if n else ""))
                except RateLimited as e:
                    limited.set()
                    print(f"[SE/bensinpriser] {e}; stopping, keeping the rows read so far")
                    break
            got = new_rows(parse_rows(page) if page else [], seen)
            if not got:
                break
            rows += got
        return rows

    rows_by_fuel: Dict[str, List[Dict[str, Any]]] = {}
    for fuel in ACTIVE_FUELS:
        lists = await asyncio.gather(*[commune_rows(fuel, c, m) for c, m in communes_with_price(idx, fuel)])
        rows_by_fuel[fuel] = [r for lst in lists for r in lst]
        if limited.is_set():
            break
    stations = build_stations(rows_by_fuel, idx, price_entry, today)
    n_rows = sum(len(r) for r in rows_by_fuel.values())
    print(f"[SE/bensinpriser] {n_rows} price rows, {len(stations)} current stations, "
          f"{sum(1 for s in stations if s['lat'] is not None)} with coordinates, {time.monotonic() - start:.0f} s")
    if not stations:
        raise RuntimeError("bensinpriser.nu: no current prices")
    return stations
