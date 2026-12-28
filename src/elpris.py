"""Electricity prices (spot, SEK/kWh ex VAT) for SE1-SE4 -> data/elpris.json.  See docs/ELPRIS_PIPELINE.md.

Source: ENTSO-E day-ahead (env ENTSOE_TOKEN) converted with the ECB rate, see entsoe.make_rate. Fallback when ENTSO-E has no
today for an area or there is no token: elprisetjustnu.se (keyless, one JSON file per day and area).
Published file: today/tomorrow per area (hourly), monthly means per year.
State is carried between runs through the previously PUBLISHED elpris.json (data/ is rebuilt on every
CI run), plus a committed seed of complete past months: src/seed/elpris_monthly.json
(create/refresh with: python src/elpris.py --backfill [YYYY-MM-DD]).

Monthly mean = equal weight per price row (hourly before 2025-10-01, 15 min after); this matches the
retailer "Medelspotpris" within 0.001 SEK/kWh.
"""
import asyncio
import json
import os
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import aiohttp

ROOT = Path(__file__).parent.parent
OUT = ROOT / "data" / "elpris.json"
SEED = Path(__file__).parent / "seed" / "elpris_monthly.json"
API = "https://www.elprisetjustnu.se/api/v1/prices/{y}/{m:02d}-{d:02d}_{a}.json"
UA = {"User-Agent": "EuroFuelPrices/1.0 (+https://eurofuelprices.com)"}
AREAS = ("SE1", "SE2", "SE3", "SE4")
SOURCE = "elprisetjustnu.se (ENTSO-E)"
SOURCE_ENTSOE = "ENTSO-E Transparency Platform (SEK at the ECB rate)"
MIN_ROWS, PRICE_MIN, PRICE_MAX = 20, -5.0, 50.0   # sanity band for a day file (SEK/kWh)


# ── pure helpers (tested offline) ────────────────────────────────────────────

def _last_sunday(y: int, m: int) -> date:
    d = date(y, m + 1, 1) - timedelta(days=1) if m < 12 else date(y, 12, 31)
    return d - timedelta(days=(d.weekday() + 1) % 7)


def stockholm_today(now_utc: Optional[datetime] = None) -> date:
    """Local date in Sweden without tzdata (EU DST: last Sunday March 01:00 UTC .. last Sunday October 01:00 UTC)."""
    n = now_utc or datetime.now(timezone.utc)
    start = datetime.combine(_last_sunday(n.year, 3), datetime.min.time(), timezone.utc) + timedelta(hours=1)
    end = datetime.combine(_last_sunday(n.year, 10), datetime.min.time(), timezone.utc) + timedelta(hours=1)
    return (n + timedelta(hours=2 if start <= n < end else 1)).date()


def parse_day(rows: Any) -> Optional[Dict[str, Any]]:
    """Validate one day file. Returns {"mean","n","hourly"} (hourly = mean per local clock hour) or None."""
    if not isinstance(rows, list) or len(rows) < MIN_ROWS:
        return None
    vals: List[float] = []
    hours: Dict[tuple, List[float]] = {}
    for r in rows:
        try:
            v, ts = float(r["SEK_per_kWh"]), r["time_start"]
        except (KeyError, TypeError, ValueError):
            return None
        if not PRICE_MIN <= v <= PRICE_MAX or not isinstance(ts, str) or len(ts) < 19:
            return None
        vals.append(v)
        hours.setdefault((ts[:13], ts[19:]), []).append(v)   # offset in the key keeps the DST fall-back hour apart
    return {"mean": sum(vals) / len(vals), "n": len(vals),
            "hourly": [round(sum(h) / len(h), 4) for h in hours.values()]}


def month_mean(days: Dict[str, List[float]], ym: str) -> Optional[Dict[str, Any]]:
    """days = {"YYYY-MM-DD": [mean, n]}. Returns {"mean","ndays","complete"} for month ym or None."""
    sel = [v for k, v in days.items() if k.startswith(ym)]
    if not sel:
        return None
    y, m = int(ym[:4]), int(ym[5:])
    dim = ((date(y + (m == 12), m % 12 + 1, 1)) - date(y, m, 1)).days
    n = sum(v[1] for v in sel)
    return {"mean": sum(v[0] * v[1] for v in sel) / n, "ndays": len(sel), "complete": len(sel) == dim}


def build_area(prev: Dict[str, Any], seed: Dict[str, List[Optional[float]]], today: date,
               today_day: Dict[str, Any], tomorrow_day: Optional[Dict[str, Any]],
               days: Dict[str, List[float]]) -> Dict[str, Any]:
    """Assemble one area block. `days` = per-day [mean, n] for the previous and current month (already merged)."""
    monthly: Dict[str, List[Optional[float]]] = {}
    for src in (prev.get("monthly") or {}, seed):         # seed last: complete past months in the seed always win, slot by slot
        for y, arr in src.items():
            cur = monthly.setdefault(y, [None] * 12)
            for i, v in enumerate(arr[:12]):
                if v is not None:
                    cur[i] = v
    keep = {f"{today.year}-{today.month:02d}", (today.replace(day=1) - timedelta(days=1)).strftime("%Y-%m")}
    days = {k: v for k, v in days.items() if k[:7] in keep}
    partial = None
    for ym in sorted(keep):
        mm = month_mean(days, ym)
        if not mm:
            continue
        is_cur = ym == f"{today.year}-{today.month:02d}"
        if not (mm["complete"] or is_cur):
            continue                                       # an incomplete previous month never overwrites or enters the history
        monthly.setdefault(ym[:4], [None] * 12)[int(ym[5:]) - 1] = round(mm["mean"], 5)
        if is_cur and not mm["complete"]:
            partial = {"month": ym, "days": mm["ndays"]}
    tom = {"date": (today + timedelta(days=1)).isoformat(), "sek": tomorrow_day["hourly"], **({"start": tomorrow_day["start"]} if "start" in tomorrow_day else {})} if tomorrow_day else None
    return {"slot_min": 60, "today": {"date": today.isoformat(), "sek": today_day["hourly"], **({"start": today_day["start"]} if "start" in today_day else {})}, "tomorrow": tom,
            "monthly": dict(sorted(monthly.items())), "partial": partial, "days": days}


# ── I/O ──────────────────────────────────────────────────────────────────────

async def fetch_day(session: aiohttp.ClientSession, sem: asyncio.Semaphore, area: str, d: date) -> Optional[Dict[str, Any]]:
    url = API.format(y=d.year, m=d.month, d=d.day, a=area)
    async with sem:
        for attempt in range(3):
            try:
                async with session.get(url, headers=UA, timeout=aiohttp.ClientTimeout(total=30)) as r:
                    if r.status == 404:
                        return None                     # not published yet (or before history); never cached
                    if r.status == 200:
                        return parse_day(await r.json(content_type=None))
            except Exception as e:  # noqa: BLE001
                print(f"[elpris] {area} {d}: {type(e).__name__}: {e}")
            await asyncio.sleep(1 + attempt * 2)
    return None


async def fetch_prev(session: aiohttp.ClientSession, out: Path = OUT, name: str = "elpris.json") -> Optional[Dict[str, Any]]:
    """Last published file: local data/elpris.json if present, else the live site (3 tries). {} = none exists yet, None = could not be read."""
    try:
        return json.loads(out.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        pass
    from scrapers.geocoder import PAGES_BASES
    # 404 only means "none exists yet" when EVERY base says 404 on EVERY pass; a failed GET or deploy gap must not rebuild from the seed.
    clean_404 = True
    for attempt in range(3):
        for base in PAGES_BASES:
            try:
                async with session.get(f"{base}/{name}", headers={**UA, "Cache-Control": "no-cache"},
                                       timeout=aiohttp.ClientTimeout(total=30)) as r:
                    if r.status == 200:
                        return await r.json(content_type=None)
                    if r.status != 404:
                        clean_404 = False
            except Exception as e:  # noqa: BLE001
                clean_404 = False
                print(f"[elpris] no previous file ({base}, try {attempt + 1}): {type(e).__name__}: {e}")
        await asyncio.sleep(1 + attempt * 2)
    return {} if clean_404 else None


def load_seed() -> Dict[str, Dict[str, List[Optional[float]]]]:
    try:
        return json.loads(SEED.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def write_json(path: Path, obj: Any) -> None:
    path.parent.mkdir(exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(path)


async def run() -> int:
    """Returns the number of areas refreshed. Never raises, never publishes an empty file."""
    today = stockholm_today()
    seed = load_seed()
    async with aiohttp.ClientSession(connector=aiohttp.TCPConnector(limit_per_host=4)) as session:
        prev = await fetch_prev(session)
        if prev is None:
            print("[elpris] previous file unreadable: nothing written, the last published file stays")   # the seed ends in 2026-11, a rebuild would lose the months after it
            return 0
        prev_areas = prev.get("areas") or {}
        sem = asyncio.Semaphore(4)
        month_start = (today.replace(day=1) - timedelta(days=1)).replace(day=1)
        token, rate, via = os.environ.get("ENTSOE_TOKEN", "").strip(), None, set()
        if token:
            import entsoe                                   # imports this module: loaded here, not at the top
            fx = await entsoe.ecb_sek(session)
            rate = entsoe.make_rate(fx) if fx else None
            if rate is None:
                print("[elpris] no ECB rates: using the fallback source")

        async def one(area: str) -> Optional[Dict[str, Any]]:
            pa = prev_areas.get(area) or {}
            if rate:
                tom = today + timedelta(days=1)
                got = await entsoe.fetch_range(session, sem, token, area, month_start, tom)
                td, tm = got.get(today.isoformat()), got.get(tom.isoformat())
                if td and rate(today):
                    via.add(area)
                    ds = {k: [round(v["mean"] * rate(date.fromisoformat(k)), 5), v["n"]] for k, v in got.items() if k <= today.isoformat() and rate(date.fromisoformat(k))}
                    return build_area(pa, seed.get(area, {}), today, entsoe.sek_day(td, rate(today)), entsoe.sek_day(tm, rate(tom)) if tm and rate(tom) else None, ds)
                print(f"[elpris] {area}: ENTSO-E has no today, fallback source")
            days = {k: v for k, v in (pa.get("days") or {}).items()}
            want = [month_start + timedelta(days=i) for i in range((today - month_start).days + 1)]
            missing = [d for d in want if d.isoformat() not in days and d != today]
            res = await asyncio.gather(fetch_day(session, sem, area, today), fetch_day(session, sem, area, today + timedelta(days=1)),
                                       *(fetch_day(session, sem, area, d) for d in missing))
            if not res[0]:
                return None                             # keep last good block
            for d, r in zip(missing, res[2:]):
                if r:
                    days[d.isoformat()] = [round(r["mean"], 5), r["n"]]
            days[today.isoformat()] = [round(res[0]["mean"], 5), res[0]["n"]]   # today is re-derived every run, never frozen
            return build_area(pa, seed.get(area, {}), today, res[0], res[1], days)

        fresh = await asyncio.gather(*(one(a) for a in AREAS))
    areas = {a: (f or prev_areas.get(a)) for a, f in zip(AREAS, fresh)}
    areas = {a: v for a, v in areas.items() if v}
    n_ok = sum(1 for f in fresh if f)
    if not areas:
        print("[elpris] no data and no previous file: nothing published")
        return 0
    if n_ok:
        write_json(OUT, {"schema": 1, "updated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                         "source": SOURCE_ENTSOE if via else SOURCE, "areas": areas})
    else:                                               # all fetches failed: republish the last good file unchanged
        write_json(OUT, prev)
    print(f"[elpris] refreshed {n_ok}/{len(AREAS)} areas ({len(via)} via ENTSO-E), {OUT.stat().st_size} bytes")
    return n_ok


async def backfill(start: date) -> None:
    """One-off: monthly means for every complete month since `start` -> src/seed/elpris_monthly.json."""
    today = stockholm_today()
    end = today.replace(day=1) - timedelta(days=1)       # last complete month
    seed: Dict[str, Dict[str, List[Optional[float]]]] = {a: {} for a in AREAS}
    sem = asyncio.Semaphore(4)
    async with aiohttp.ClientSession(connector=aiohttp.TCPConnector(limit_per_host=4)) as session:
        for a in AREAS:
            days: Dict[str, List[float]] = {}
            span = [start + timedelta(days=i) for i in range((end - start).days + 1)]
            for i in range(0, len(span), 40):
                chunk = span[i:i + 40]
                for d, r in zip(chunk, await asyncio.gather(*(fetch_day(session, sem, a, d) for d in chunk))):
                    if r:
                        days[d.isoformat()] = [r["mean"], r["n"]]
            for ym in sorted({k[:7] for k in days}):
                mm = month_mean(days, ym)
                if mm and mm["complete"]:
                    seed[a].setdefault(ym[:4], [None] * 12)[int(ym[5:]) - 1] = round(mm["mean"], 5)
            print(f"[backfill] {a}: {len(days)} days")
    write_json(SEED, seed)


async def backfill_entsoe(token: str, start: date) -> None:
    """One-off, replaces the seed for months ENTSO-E covers completely; other seeded months stay. ECB rates: whole history."""
    import entsoe
    end = stockholm_today().replace(day=1) - timedelta(days=1)
    seed = load_seed()
    sem = asyncio.Semaphore(4)
    async with aiohttp.ClientSession(connector=aiohttp.TCPConnector(limit_per_host=4)) as session:
        rate = entsoe.make_rate(await entsoe.ecb_sek(session, full=True))
        for a in AREAS:
            chunks, d = [], start
            while d <= end:
                e = min(d + timedelta(days=330), end)
                chunks.append((d, e))
                d = e + timedelta(days=1)
            days: Dict[str, List[float]] = {}
            for got in await asyncio.gather(*(entsoe.fetch_range(session, sem, token, a, x, y) for x, y in chunks)):
                for k, v in got.items():
                    if start.isoformat() <= k <= end.isoformat() and rate(date.fromisoformat(k)):
                        days[k] = [v["mean"] * rate(date.fromisoformat(k)), v["n"]]
            for ym in sorted({k[:7] for k in days}):
                mm = month_mean(days, ym)
                if mm and mm["complete"]:
                    seed.setdefault(a, {}).setdefault(ym[:4], [None] * 12)[int(ym[5:]) - 1] = round(mm["mean"], 5)
            print(f"[backfill] {a}: {len(days)} days", flush=True)
    write_json(SEED, seed)


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--backfill-entsoe":
        asyncio.run(backfill_entsoe(os.environ["ENTSOE_TOKEN"].strip(), date.fromisoformat(sys.argv[2]) if len(sys.argv) > 2 else date(2022, 1, 1)))
    elif len(sys.argv) > 1 and sys.argv[1] == "--backfill":
        asyncio.run(backfill(date.fromisoformat(sys.argv[2]) if len(sys.argv) > 2 else date(2022, 1, 1)))
    else:
        asyncio.run(run())
