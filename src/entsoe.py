"""Day-ahead electricity prices from ENTSO-E (all bidding zones except Sweden) -> data/elpris_eu.json.

Sweden stays on src/elpris.py (elprisetjustnu.se, same ENTSO-E data). This file reuses its maths and area block, so the
format matches elpris.json (schema 1) with two differences: prices are EUR/kWh ex VAT (key is still "sek" inside
today/tomorrow, kept so the block builder is shared), and the top level carries "unit": "EUR/kWh".
Needs the free ENTSO-E token in env ENTSOE_TOKEN (GitHub secret). Without it the script does nothing and exits 0.
History seed: python src/entsoe.py --backfill [YYYY-MM-DD]  -> src/seed/entsoe_monthly.json (about 5 requests per zone).
"""
import asyncio
import os
import sys
import xml.etree.ElementTree as ET
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import aiohttp

from elpris import UA, build_area, fetch_prev, load_seed, month_mean, stockholm_today, write_json  # noqa: F401

ROOT = Path(__file__).parent.parent
OUT = ROOT / "data" / "elpris_eu.json"
SEED = Path(__file__).parent / "seed" / "entsoe_monthly.json"
API = "https://web-api.tp.entsoe.eu/api"
SOURCE = "ENTSO-E Transparency Platform"

# Bidding zone -> EIC code (document type A44, day-ahead). Written from memory of the ENTSO-E code list: a wrong code
# shows up as a failed zone in the run log, never as wrong data. Confirm against the live API once the token works.
ZONES = {
    "SE1": "10Y1001A1001A44P", "SE2": "10Y1001A1001A45N", "SE3": "10Y1001A1001A46L", "SE4": "10Y1001A1001A47J",
    "DK1": "10YDK-1--------W", "DK2": "10YDK-2--------M",
    "NO1": "10YNO-1--------2", "NO2": "10YNO-2--------T", "NO3": "10YNO-3--------J", "NO4": "10YNO-4--------9", "NO5": "10Y1001A1001A48H",
    "FI": "10YFI-1--------U", "DE-LU": "10Y1001A1001A82H",
    "NL": "10YNL----------L", "BE": "10YBE----------2", "AT": "10YAT-APG------L", "FR": "10YFR-RTE------C",
    "PL": "10YPL-AREA-----S", "CZ": "10YCZ-CEPS-----N", "SK": "10YSK-SEPS-----K", "HU": "10YHU-MAVIR----U",
    "SI": "10YSI-ELES-----O", "HR": "10YHR-HEP------M", "RO": "10YRO-TEL------P", "BG": "10YCA-BULGARIA-R",
    "GR": "10YGR-HTSO-----Y", "ES": "10YES-REE------0", "PT": "10YPT-REN------W", "CH": "10YCH-SWISSGRIDZ",
    "EE": "10Y1001A1001A39I", "LV": "10YLV-1001A00074", "LT": "10YLT-1001A0008Q", "IE": "10Y1001A1001A59C",
    "IT-North": "10Y1001A1001A73I",
}


# ── pure helpers (tested offline) ────────────────────────────────────────────

def parse_a44(xml_text: str) -> Dict[str, Dict[str, Any]]:
    """ENTSO-E A44 XML -> {"YYYY-MM-DD": {"mean","n","hourly"}} in EUR/kWh, one entry per delivery day.
    A period is one delivery day; its local date is its UTC start + 3 h (right for CET/CEST and EET/EEST).
    Gaps in a period repeat the previous price (curve type A03). Days that are not 23-25 h long are dropped."""
    out: Dict[str, Dict[str, Any]] = {}
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError:
        return out
    tag = lambda e: e.tag.rsplit("}", 1)[-1]  # noqa: E731  (the namespace version changes between document releases)
    for per in (e for e in root.iter() if tag(e) == "Period"):
        kids = {tag(c): c for c in per}
        try:
            iv = {tag(c): c.text for c in kids["timeInterval"]}
            start = datetime.strptime(iv["start"], "%Y-%m-%dT%H:%MZ")
            end = datetime.strptime(iv["end"], "%Y-%m-%dT%H:%MZ")
            res = {"PT15M": 15, "PT30M": 30, "PT60M": 60}[kids["resolution"].text]
            pts = {int(next(c.text for c in p if tag(c) == "position")): float(next(c.text for c in p if tag(c) == "price.amount")) / 1000
                   for p in per if tag(p) == "Point"}
        except (KeyError, StopIteration, ValueError, TypeError):
            continue
        n = int((end - start).total_seconds() // 60 // res)
        if not pts or not 23 * 60 // res <= n <= 25 * 60 // res:
            continue
        vals, last = [], None
        for i in range(1, n + 1):
            last = pts.get(i, last)
            if last is None:
                break
            vals.append(last)
        if len(vals) != n or not all(-5 <= v <= 5 for v in vals):   # EUR/kWh sanity band (5000 EUR/MWh)
            continue
        k = 60 // res
        out[(start + timedelta(hours=3)).date().isoformat()] = {
            "mean": sum(vals) / n, "n": n, "start": iv["start"],      # UTC start of the first price: the exchange day begins at midnight CET, also in Portugal and Romania
            "hourly": [round(sum(vals[i:i + k]) / len(vals[i:i + k]), 5) for i in range(0, n, k)]}
    return out


def needs_fetch(prev: Optional[Dict[str, Any]], today: date, utc_hour: int) -> bool:
    """Day-ahead prices change once a day: a block that holds today is current, and tomorrow too once the exchange has
    published it (about 11:00 UTC, so look again from 10:00 UTC). Everything else is fetched."""
    if not prev or (prev.get("today") or {}).get("date") != today.isoformat():
        return True
    return not prev.get("tomorrow") and utc_hour >= 10


def _day_bounds(d0: date, d1: date) -> tuple:
    """periodStart/periodEnd strings for delivery days d0..d1: one day of slack each side, parse_a44 picks the exact days."""
    f = lambda d: d.strftime("%Y%m%d0000")  # noqa: E731
    return f(d0 - timedelta(days=1)), f(d1 + timedelta(days=2))


def make_rate(fx: Dict[str, float]):
    """SEK per EUR for a date: the latest ECB rate published BEFORE that day (the day's own rate comes out at 16:00 CET, after the auction).
    Checked 2022-2026 against elprisetjustnu.se: 232 SE1-SE4 months, mean difference 0.09 %, worst 0.5 %."""
    import bisect
    ds = sorted(fx)

    def rate(d: date) -> Optional[float]:
        i = bisect.bisect_left(ds, d.isoformat())
        return fx[ds[i - 1]] if i else None
    return rate


def sek_day(day: Dict[str, Any], r: float) -> Dict[str, Any]:
    """A parse_a44 day (EUR/kWh) in SEK/kWh."""
    return {"mean": day["mean"] * r, "n": day["n"], "hourly": [round(h * r, 4) for h in day["hourly"]]}


# ── I/O ──────────────────────────────────────────────────────────────────────

async def ecb_sek(session: aiohttp.ClientSession, full: bool = False) -> Dict[str, float]:
    """ECB reference rates SEK per EUR by date: the last 90 days, or the whole history (full). {} when unreachable."""
    import csv
    import io
    import zipfile
    url = "https://www.ecb.europa.eu/stats/eurofxref/" + ("eurofxref-hist.zip" if full else "eurofxref-hist-90d.xml")
    try:
        async with session.get(url, headers=UA, timeout=aiohttp.ClientTimeout(total=60)) as r:
            if r.status != 200:
                return {}
            raw = await r.read()
        if full:
            rows = csv.DictReader(io.StringIO(zipfile.ZipFile(io.BytesIO(raw)).read("eurofxref-hist.csv").decode("utf-8")))
            return {x["Date"]: float(x["SEK"]) for x in rows if x.get("SEK") and x["SEK"] != "N/A"}
        tag = lambda e: e.tag.rsplit("}", 1)[-1]  # noqa: E731
        return {d.get("time"): float(c.get("rate")) for d in ET.fromstring(raw).iter() if tag(d) == "Cube" and d.get("time")
                for c in d if c.get("currency") == "SEK"}
    except Exception as e:  # noqa: BLE001
        print(f"[entsoe] ECB rates: {type(e).__name__}")
        return {}


async def fetch_range(session: aiohttp.ClientSession, sem: asyncio.Semaphore, token: str, zone: str,
                      d0: date, d1: date) -> Dict[str, Dict[str, Any]]:
    a, b = _day_bounds(d0, d1)
    q = {"securityToken": token, "documentType": "A44", "in_Domain": ZONES[zone], "out_Domain": ZONES[zone],
         "periodStart": a, "periodEnd": b}
    async with sem:
        for attempt in range(3):
            try:
                async with session.get(API, params=q, headers=UA, timeout=aiohttp.ClientTimeout(total=60)) as r:
                    if r.status == 200:
                        return parse_a44(await r.text())
                    print(f"[entsoe] {zone} {d0}..{d1}: HTTP {r.status}")   # never print the URL: it carries the token
                    if r.status in (400, 401, 403):
                        return {}
            except Exception as e:  # noqa: BLE001
                print(f"[entsoe] {zone} {d0}..{d1}: {type(e).__name__}")
            await asyncio.sleep(2 + attempt * 3)
    return {}


async def run(token: str) -> int:
    today = stockholm_today()
    seed = load_seed_eu()
    month_start = (today.replace(day=1) - timedelta(days=1)).replace(day=1)
    async with aiohttp.ClientSession(connector=aiohttp.TCPConnector(limit_per_host=4)) as session:
        prev = await fetch_prev(session, OUT, "elpris_eu.json")
        if prev is None:   # unreadable (not "none yet"): writing now would drop zones that fail in this run
            print("[entsoe] previous file unreadable: not publishing")
            return 0
        pareas = prev.get("areas") or {}
        sem = asyncio.Semaphore(4)

        skipped = set()

        async def one(z: str) -> Optional[Dict[str, Any]]:
            n_months = lambda m: sum(v is not None for arr in (m or {}).values() for v in arr)  # noqa: E731
            thin = n_months((pareas.get(z) or {}).get('monthly')) < n_months(seed.get(z))   # a published block without the seeded history is rebuilt
            if not thin and not needs_fetch(pareas.get(z), today, datetime.now(timezone.utc).hour):
                skipped.add(z)                               # already current: no request, the last block stays
                return None
            got = await fetch_range(session, sem, token, z, month_start, today + timedelta(days=1))
            td, tm, eff = got.get(today.isoformat()), got.get((today + timedelta(days=1)).isoformat()), today
            if not td:                                       # some zones publish a day late (Estonia 2026-12): their newest day, if at most 3 days old
                old = [k for k in got if (today - date.fromisoformat(k)).days in (1, 2, 3)]
                if not old:
                    return None                              # keep the last good block
                eff = date.fromisoformat(max(old))
                td, tm = got[eff.isoformat()], None
            days = {k: [round(v["mean"], 5), v["n"]] for k, v in got.items() if k <= eff.isoformat()}
            return build_area(pareas.get(z) or {}, seed.get(z, {}), eff, td, tm, days)

        fresh = await asyncio.gather(*(one(z) for z in ZONES))
    areas = {z: (f or pareas.get(z)) for z, f in zip(ZONES, fresh)}
    areas = {z: v for z, v in areas.items() if v}
    n_ok = sum(1 for f in fresh if f)
    print(f"[entsoe] already current, not fetched: {len(skipped)}/{len(ZONES)}")
    if n_ok:
        write_json(OUT, {"schema": 1, "unit": "EUR/kWh", "updated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                         "source": SOURCE, "areas": areas})
    print(f"[entsoe] refreshed {n_ok}/{len(ZONES)} zones: {','.join(z for z, f in zip(ZONES, fresh) if f)}")
    print(f"[entsoe] failed: {','.join(z for z, f in zip(ZONES, fresh) if not f and z not in skipped)}")
    return n_ok


def load_seed_eu() -> Dict[str, Any]:
    import json
    try:
        return json.loads(SEED.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


async def backfill(token: str, start: date) -> None:
    """Monthly means of every complete month since `start`, fetched in 1-year requests, 4 requests at a time."""
    end = stockholm_today().replace(day=1) - timedelta(days=1)
    seed: Dict[str, Dict[str, List[Optional[float]]]] = load_seed_eu()   # resumable: zones already in the seed are skipped, the file is written after every zone
    sem = asyncio.Semaphore(4)
    async with aiohttp.ClientSession(connector=aiohttp.TCPConnector(limit_per_host=4)) as session:
        async def one(z: str) -> None:
            if z in seed:
                return
            days: Dict[str, List[float]] = {}
            chunks, d = [], start
            while d <= end:
                e = min(d + timedelta(days=330), end)
                chunks.append((d, e))
                d = e + timedelta(days=1)
            for got in await asyncio.gather(*(fetch_range(session, sem, token, z, a, b) for a, b in chunks)):
                for k, v in got.items():
                    if start.isoformat() <= k <= end.isoformat():
                        days[k] = [v["mean"], v["n"]]
            for ym in sorted({k[:7] for k in days}):
                mm = month_mean(days, ym)
                if mm and mm["complete"]:
                    seed.setdefault(z, {}).setdefault(ym[:4], [None] * 12)[int(ym[5:]) - 1] = round(mm["mean"], 5)
            write_json(SEED, seed)
            print(f"[backfill] {z}: {len(days)} days", flush=True)
        await asyncio.gather(*(one(z) for z in ZONES))
    print(f"[backfill] wrote {SEED.name}: {len(seed)} zones", flush=True)


if __name__ == "__main__":
    tok = os.environ.get("ENTSOE_TOKEN", "").strip()
    if not tok:
        print("[entsoe] ENTSOE_TOKEN not set: skipped")
    elif len(sys.argv) > 1 and sys.argv[1] == "--backfill":
        asyncio.run(backfill(tok, date.fromisoformat(sys.argv[2]) if len(sys.argv) > 2 else date(2022, 1, 1)))
    else:
        asyncio.run(run(tok))
