"""EuroFuelPrices scrape pipeline.

For every country scraper:  fetch -> validate/clean -> decide (fresh | keep last good) -> publish.

Reliability rules (the product lives on its data):
  * A failing / empty / suddenly-shrunken scraper NEVER overwrites good data. The last
    published file is kept, marked ``status: "stale"`` with ``stale_since`` and the error.
  * ``fetched_at`` of a country is when its data was REALLY fetched (stays old while stale).
  * Price entries keep ``updated_at`` = source time (null when the source gives none).
  * ``health.json`` records per-source status, counts, age and errors for the admin page.
"""

import asyncio
import json
import math
import os
import re
import sys
import time
import traceback
import types
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import aiohttp

from chain_price import flag_chain_prices
from data_checks import median_jump, quality_report, track_changes
from plausibility import mark_implausible, mark_suspicious
from seed_alerts import expired_caps
from source_gap import source_gap
from scrapers import ALL_SCRAPERS
from scrapers.geocoder import resolve_pages_base

OUTPUT_DIR = Path(__file__).parent.parent / "data"
SCRAPER_TIMEOUT_S = int(os.environ.get("SCRAPER_TIMEOUT_S", "600"))   # a slow source costs the whole run its publish time, so the default is 10 min (Germany test mode needs ~6); shortcut: Italy keeps its own longer TIMEOUT_S for the rare fallback crawl
MIN_KEEP_RATIO = 0.6          # new result smaller than 60 % of the last good one => suspicious
SCHEMA_VERSION = 2          # JSON layout; app release version lives in /VERSION (see below)
try:
    APP_VERSION = (Path(__file__).parent.parent / "VERSION").read_text(encoding="utf-8").strip()
except OSError:
    APP_VERSION = "unknown"
FORCE_REFRESH = os.environ.get("FORCE_REFRESH", "0") == "1"
# Country codes (comma-separated) whose result may shrink once past the regression guards, e.g. after
# deliberately dropping a source. Set for a single workflow_dispatch run only.
ALLOW_SHRINK = {c.strip().upper() for c in os.environ.get("ALLOW_SHRINK", "").split(",") if c.strip()}
# Countries with per-station change tracking + data checks (see docs/DATA_CHECKS.md).
DATA_CHECKS = {c.strip().upper() for c in os.environ.get("DATA_CHECKS", "DE").split(",") if c.strip()}

# Sanity band per currency (min, max) for ONE unit (litre / kg). Anything outside is a
# currency/unit error or a parsing glitch and is dropped (and counted in health.json).
PRICE_BANDS: Dict[str, Tuple[float, float]] = {
    "EUR": (0.4, 4.5), "SEK": (8, 40), "NOK": (8, 40), "DKK": (5, 35), "CZK": (15, 90),
    "PLN": (3, 16), "HUF": (250, 1200), "CHF": (0.9, 3.8), "ISK": (150, 500), "RON": (3, 16),
    "BAM": (1, 5), "RSD": (100, 400), "ALL": (100, 300), "MKD": (40, 150), "MDL": (10, 50),
    "GBP": (0.9, 3.0), "BGN": (0.8, 4.0), "TRY": (20, 200), "ILS": (4, 15),
}
BAND_EXEMPT_FUELS = {"H2"}    # hydrogen is priced far above the litre bands

# Rough lat/lon envelope of Europe (+ Iceland, Cyprus, Canaries); anything outside is bad data.
EUROPE_BOUNDS = (26.0, 72.0, -32.0, 46.0)  # min_lat, max_lat, min_lon, max_lon
# Countries that lie (partly) outside the Europe envelope get their own envelope.
COUNTRY_BOUNDS = {"GL": (59.0, 84.0, -74.0, -11.0), "TR": (35.5, 42.5, 25.5, 45.0), "IL": (29.3, 33.5, 34.1, 35.95)}


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def parse_iso(s: Optional[str]) -> Optional[datetime]:
    if not s:
        return None
    try:
        dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except ValueError:
        return None


# ── cleaning / validation ────────────────────────────────────────────────────

def clean_stations(stations: List[Dict[str, Any]]) -> Tuple[List[Dict[str, Any]], Dict[str, int]]:
    dropped = Counter()
    future_limit = datetime.now(timezone.utc).timestamp() + 600   # >10 min ahead = bad source clock/zone
    out: Dict[str, Dict[str, Any]] = {}
    for s in stations or []:
        if not isinstance(s, dict):
            dropped["not_a_dict"] += 1
            continue
        lat, lon = s.get("lat"), s.get("lon")
        try:
            lat, lon = float(lat), float(lon)
        except (TypeError, ValueError):
            dropped["no_coords"] += 1
            continue
        bnd = COUNTRY_BOUNDS.get(s.get("country"), EUROPE_BOUNDS)
        if not (bnd[0] <= lat <= bnd[1] and bnd[2] <= lon <= bnd[3]):
            dropped["coords_outside_europe"] += 1
            continue
        s["lat"], s["lon"] = round(lat, 6), round(lon, 6)

        good_prices = []
        for p in s.get("prices") or []:
            try:
                val = float(p.get("price"))
            except (TypeError, ValueError):
                dropped["price_unparsable"] += 1
                continue
            if not math.isfinite(val):   # NaN/inf pass every band test below and would publish invalid JSON
                dropped["price_unparsable"] += 1
                continue
            band = PRICE_BANDS.get(p.get("currency", ""))
            if val <= 0 or (band and p.get("fuel_type") not in BAND_EXEMPT_FUELS
                            and not (band[0] * (0.6 if p.get("fuel_type") == "LPG" else 1) <= val <= band[1])):   # LPG costs about half of petrol
                dropped["price_outlier"] += 1
                continue
            p["price"] = round(val, 3)
            ts = parse_iso(p.get("updated_at"))
            if ts and ts.timestamp() > future_limit:
                p["updated_at"] = None            # never publish a timestamp from the future
                dropped["future_timestamp"] += 1
            good_prices.append(p)
        s["prices"] = good_prices

        sid = s.get("id") or f"{s.get('country', '')}_{lat}_{lon}"
        s["id"] = sid
        prev = out.get(sid)
        if prev is None:
            out[sid] = s
        else:
            dropped["duplicate_id"] += 1
            if len(s["prices"]) > len(prev["prices"]):
                out[sid] = s
    return list(out.values()), dict(dropped)


FX: Dict[str, float] = {}     # currency -> units per 1 EUR (filled in run_all from the ECB feed)


def fx_block(fx: Dict[str, float], date: Optional[str], currencies) -> Optional[Dict[str, Any]]:
    """meta.json "fx": ECB reference rates (units per 1 EUR) for the non-euro currencies we publish, so the frontend
    converts with one official rate and can say which rate and which day. None when no rate is known."""
    rates = {c: fx[c] for c in sorted({x for x in currencies if x}) if c != "EUR" and fx.get(c)}
    return {"rates": rates, "date": date, "source": "ECB"} if rates and date else None


def _median(vals: List[float]) -> float:
    v = sorted(vals)
    n = len(v)
    return v[n // 2] if n % 2 else (v[n // 2 - 1] + v[n // 2]) / 2


def price_stats(stations: List[Dict[str, Any]], currency: str) -> Optional[Dict[str, Any]]:
    """Per-country price distribution for the frontend's comparison views.

    Mainstream fuels only (95-octane petrol, diesel); regulated maxima are not station prices and are
    excluded. Values are in EUR (ECB rate) so countries can be compared; absent when no FX rate exists.
    Each entry: n stations, median, p10, p90, min, max.
    """
    rate = 1.0 if currency == "EUR" else FX.get(currency)
    if not rate:
        return None
    buckets: Dict[str, List[float]] = {"p95": [], "diesel": []}
    for s in stations:
        best: Dict[str, float] = {}
        for p in s.get("prices") or []:
            if p.get("basis") == "regulated_max" or not p.get("price") or p.get("plausible") is False:
                continue
            if p.get("source") == "eu_oil_bulletin":   # Sweden's fill-in: one national average repeated on every station, not a station price
                continue
            ft = p.get("fuel_type")
            if ft in ("E10", "E5", "95", "98"):
                if int(p.get("octane") or (98 if ft == "98" else 95)) != 95:
                    continue
                k = "p95"
            elif ft == "DIESEL":
                k = "diesel"
            else:
                continue
            v = p["price"] / rate
            if k not in best or v < best[k]:
                best[k] = v
        for k, v in best.items():
            buckets[k].append(v)
    out: Dict[str, Any] = {}
    for k, vals in buckets.items():
        if len(vals) < 5:
            continue
        vals.sort()
        q = lambda f: vals[min(len(vals) - 1, int(f * len(vals)))]  # noqa: E731
        out[k] = {"n": len(vals), "median": round(_median(vals), 3), "p10": round(q(0.10), 3),
                  "p90": round(q(0.90), 3), "min": round(vals[0], 3), "max": round(vals[-1], 3)}
    return out or None


def summarize(stations: List[Dict[str, Any]], fallback_currency: str) -> Dict[str, Any]:
    priced = [s for s in stations if s["prices"]]
    entries = [p for s in priced for p in s["prices"]]
    ts = [parse_iso(p.get("updated_at")) for p in entries]
    ts = [t for t in ts if t]
    currencies = Counter(p.get("currency") for p in entries if p.get("currency"))
    return {
        "station_count": len(stations),
        "priced_count": len(priced),
        "price_entries": len(entries),
        "currency": currencies.most_common(1)[0][0] if currencies else fallback_currency,
        "with_timestamp_pct": round(100 * len(ts) / len(entries), 1) if entries else 0.0,
        "newest_price_at": max(ts).isoformat() if ts else None,
        "oldest_price_at": min(ts).isoformat() if ts else None,
    }


# ── I/O helpers ──────────────────────────────────────────────────────────────

RETRY_SLEEP = 2.0          # seconds between tries of a read of our own published files
MAX_FAILED_COUNTRIES = 5   # more countries than this with no data at all: something is wrong with the run itself, do not deploy it


async def fetch_prev_json(session: aiohttp.ClientSession, url: str, timeout: int = 60) -> Tuple[Optional[Any], bool]:
    """Read one of our own published files. Returns (data, clean). clean is False when the answer is unknown
    (timeouts, 5xx, bad body after 3 tries); a clean 404 means 'no such file yet' and is (None, True)."""
    for attempt in range(3):
        try:
            async with session.get(url, timeout=aiohttp.ClientTimeout(total=timeout),
                                   headers={"Cache-Control": "no-cache"}) as resp:
                if resp.status == 200:
                    return await resp.json(content_type=None), True
                if resp.status == 404:
                    return None, True
                print(f"[prev] {url}: HTTP {resp.status} (try {attempt + 1})")
        except Exception as e:
            print(f"[prev] {url}: {type(e).__name__}: {e} (try {attempt + 1})")
        if attempt < 2:
            await asyncio.sleep(RETRY_SLEEP)
    return None, False


async def fetch_json(session: aiohttp.ClientSession, url: str, timeout: int = 60) -> Optional[Any]:
    return (await fetch_prev_json(session, url, timeout))[0]


def write_json(path: Path, obj: Any) -> None:
    """Atomic (temp file + replace) and strict (no NaN/Infinity): a crash never leaves half a file."""
    tmp = path.with_name(path.name + ".tmp")
    try:
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        os.replace(tmp, path)
    except BaseException:
        tmp.unlink(missing_ok=True)   # the data dir is published as is: no stray .tmp
        raise


# ── per-country run ──────────────────────────────────────────────────────────

_SECRET_RE = re.compile(r"(?i)\b(api[_-]?key|key|token|access_token|auth)=[^&\s'\"]+")


def scrub(e: Any) -> str:
    """Mask key/token query values before an error string reaches health.json or the logs."""
    return _SECRET_RE.sub(lambda m: m.group(1) + "=***", str(e))


async def run_one(scraper_cls, session: aiohttp.ClientSession, prev_meta: Dict[str, Dict]) -> Dict[str, Any]:
    """One country, never raising: an unexpected error keeps the last published file (stale) instead of
    taking the other countries down with it."""
    cc = scraper_cls.COUNTRY
    started = time.monotonic()
    try:
        return await _run_one(scraper_cls, session, prev_meta)
    except Exception as e:  # noqa: BLE001
        traceback.print_exc()
        reason = f"internal {type(e).__name__}: {scrub(e)}"
        try:
            base = await resolve_pages_base(session)
            old, known = await fetch_prev_json(session, f"{base}/{cc.lower()}.json")
        except Exception:  # noqa: BLE001
            old, known = None, False
        old_meta = (old or {}).get("meta") if isinstance((old or {}).get("meta"), dict) else {}
        stations = (old or {}).get("stations") or []
        if stations and old_meta:
            meta = {**old_meta, "country": cc, "status": "stale", "last_error": reason, "last_attempt_at": now_iso(),
                    "stale_since": old_meta.get("stale_since") or old_meta.get("fetched_at") or now_iso()}
        else:
            stations = []
            meta = {"country": cc, "currency": getattr(scraper_cls, "CURRENCY", ""), "source": getattr(scraper_cls, "SOURCE", ""),
                    "grade": getattr(scraper_cls, "GRADE", "C"), "confidence": getattr(scraper_cls, "CONFIDENCE", 0),
                    "fetched_at": now_iso(), "status": "failed", "last_error": reason, "station_count": 0, "priced_count": 0,
                    "price_entries": 0, "with_timestamp_pct": 0, "newest_price_at": None, "oldest_price_at": None}
        write_json(OUTPUT_DIR / f"{cc.lower()}.json", {"meta": meta, "stations": stations})
        return {"cc": cc, "meta": meta, "prev_unknown": not known and not stations,
                "health": {"seconds": round(time.monotonic() - started, 1), "error": reason, **{k: v for k, v in meta.items() if k != "country"}}}


async def _run_one(scraper_cls, session: aiohttp.ClientSession, prev_meta: Dict[str, Dict]) -> Dict[str, Any]:
    cc = scraper_cls.COUNTRY
    started = time.monotonic()

    # Per-source cadence: a source refreshed recently is re-published unchanged (no upstream call).
    last = prev_meta.get(cc) or {}
    fetched = parse_iso(last.get("fetched_at"))
    if (not FORCE_REFRESH and fetched and last.get("status") == "ok"
            and (datetime.now(timezone.utc) - fetched).total_seconds() / 60 < scraper_cls.REFRESH_MINUTES * 0.9):
        base = await resolve_pages_base(session)
        old = await fetch_json(session, f"{base}/{cc.lower()}.json")
        if old and old.get("stations") and isinstance(old.get("meta"), dict):
            write_json(OUTPUT_DIR / f"{cc.lower()}.json", old)
            print(f"[{cc}] re-published (refreshed {int((datetime.now(timezone.utc) - fetched).total_seconds() / 60)} min ago, "
                  f"cadence {scraper_cls.REFRESH_MINUTES} min)")
            return {"cc": cc, "meta": old["meta"], "health": {"seconds": 0, "skipped": True, **{k: v for k, v in old["meta"].items() if k != "country"}}}
    error: Optional[str] = None
    stations: List[Dict[str, Any]] = []
    try:
        scraper = scraper_cls(session)
    except Exception as e:  # noqa: BLE001 — a scraper that cannot even be built must not take the run down
        error = f"init {type(e).__name__}: {scrub(e)}"
        traceback.print_exc()
        scraper = types.SimpleNamespace(SOURCE=getattr(scraper_cls, "SOURCE", ""), CONFIDENCE=getattr(scraper_cls, "CONFIDENCE", 0),
                                        GRADE=getattr(scraper_cls, "GRADE", "C"), fetched_at=now_iso())
    try:
        if error:
            raise RuntimeError(error)
        stations = await asyncio.wait_for(scraper.fetch_stations(), timeout=getattr(scraper_cls, "TIMEOUT_S", SCRAPER_TIMEOUT_S))
    except asyncio.TimeoutError:
        error = f"timeout after {getattr(scraper_cls, 'TIMEOUT_S', SCRAPER_TIMEOUT_S)}s"
    except Exception as e:  # noqa: BLE001 — a scraper must never take the pipeline down
        error = f"{type(e).__name__}: {scrub(e)}"
        traceback.print_exc()
    stations = stations or []

    try:
        clean, dropped = clean_stations(stations)
        summ = summarize(clean, scraper_cls.CURRENCY)
        implausible = mark_implausible(clean, summ["currency"], FX)   # flagged, never deleted — the app shows "not plausible"
        suspicious = await asyncio.to_thread(mark_suspicious, clean)   # off the event loop (~40 s for DE/IT); after all merging: far from the pumps around it, tiers mild/strong
        flag_chain_prices(clean)   # ANWB list prices shared by many stations of one chain: the app says so
    except Exception as e:  # noqa: BLE001 — one country's odd data must not stop the other countries
        error = error or f"post-processing {type(e).__name__}: {scrub(e)}"
        traceback.print_exc()
        clean, dropped, implausible, suspicious = [], {}, {}, {}
        summ = summarize([], scraper_cls.CURRENCY)
    prev = prev_meta.get(cc) or {}
    prev_count = int(prev.get("station_count") or 0)
    prev_priced = int(prev.get("priced_count") or 0)

    reason: Optional[str] = None
    if error:
        reason = error
    elif not clean:
        reason = "scraper returned 0 usable stations"
    elif cc in ALLOW_SHRINK:
        pass
    elif prev_count >= 20 and summ["station_count"] < prev_count * MIN_KEEP_RATIO:
        reason = f"station count regressed {prev_count} -> {summ['station_count']}"
    elif prev_priced >= 50 and summ["priced_count"] < prev_priced * 0.5:
        reason = f"priced stations regressed {prev_priced} -> {summ['priced_count']}"

    meta: Dict[str, Any] = {
        "country": cc,
        "currency": summ["currency"],
        "source": scraper.SOURCE,
        # DEPRECATED (D5): grade/confidence stay for one more release, then are replaced by the
        # descriptive provenance in meta.sources / health.merge and per-price source/alt/basis.
        "grade": getattr(scraper, "GRADE", "C"),
        "confidence": scraper.CONFIDENCE,
        "fetched_at": scraper.fetched_at,
        "status": "ok",
        **{k: summ[k] for k in ("station_count", "priced_count", "price_entries",
                                "with_timestamp_pct", "newest_price_at", "oldest_price_at")},
    }
    try:
        stats = price_stats(clean, summ["currency"])
    except Exception as e:  # noqa: BLE001 — stats are optional
        print(f"[{cc}] price_stats failed: {e!r}")
        stats = None
    if stats:
        meta["stats_eur"] = stats
    health: Dict[str, Any] = {"seconds": round(time.monotonic() - started, 1), "dropped": dropped, "error": error}
    if implausible:
        health["implausible"] = implausible
        meta["implausible_count"] = sum(implausible.values())
    if any((suspicious or {}).values()):
        health["suspicious"] = suspicious
        meta["suspicious_count"] = sum(suspicious.values())
    try:
        gap = source_gap(clean)
    except Exception as e:  # noqa: BLE001 — report is optional
        print(f"[{cc}] source_gap failed: {type(e).__name__}: {e}")
        gap = None
    if gap:
        meta["source_gap"] = gap   # mirrored into health.countries[CC] by health.update(meta) below
    # Provenance from the merge engine (optional; scrapers not yet migrated simply have none).
    report = getattr(scraper, "merge_report", None)
    if isinstance(report, dict) and report:
        srcs = report.get("sources")
        compact = []
        if isinstance(srcs, dict):
            for sid, v in srcs.items():
                v = v if isinstance(v, dict) else {}
                e: Dict[str, Any] = {"id": sid, "stations_used": v.get("stations_used", 0),
                                     "prices_won": v.get("prices_won", 0)}
                if v.get("name"):
                    e["name"] = v["name"]
                compact.append(e)
        elif isinstance(srcs, list):
            compact = [{k: v.get(k) for k in ("id", "name", "stations_used", "prices_won") if k in v}
                       for v in srcs if isinstance(v, dict)]
        if compact:
            meta["sources"] = compact
        health["merge"] = report

    old: Optional[Dict[str, Any]] = None
    prev_unknown = False
    if reason or (cc in DATA_CHECKS and clean):
        base = await resolve_pages_base(session)
        old, old_known = await fetch_prev_json(session, f"{base}/{cc.lower()}.json")
        prev_unknown = bool(reason) and not old_known   # failed read is not "no previous data": do not publish "failed" over it
    if not reason and cc in DATA_CHECKS and clean:
        try:
            tr = track_changes(clean, (old or {}).get("stations"), int(time.time() // 60))
            checks = quality_report(clean)
            mj = median_jump(meta.get("stats_eur"), (prev.get("stats_eur") if prev.get("status") == "ok" else None))
            if mj:
                checks["median_jump"] = mj
            meta["checks"] = checks
            health["changes"] = tr
        except Exception as e:  # noqa: BLE001 — checks are optional
            print(f"[{cc}] data checks failed: {type(e).__name__}: {e}")
    if reason:
        old_stations = (old or {}).get("stations") or []
        if old_stations:
            old_meta = old.get("meta", {})
            meta.pop("source_gap", None)  # fresh gap describes rejected data, not what is served
            meta.update({k: v for k, v in old_meta.items() if k in (
                "currency", "source", "grade", "confidence", "fetched_at", "station_count", "priced_count",
                "price_entries", "with_timestamp_pct", "newest_price_at", "oldest_price_at", "stats_eur", "source_gap", "checks")})
            meta["status"] = "stale"
            meta["stale_since"] = old_meta.get("stale_since") or old_meta.get("fetched_at") or now_iso()
            meta["last_error"] = reason
            meta["last_attempt_at"] = now_iso()
            meta.setdefault("station_count", len(old_stations))
            clean = old_stations
            print(f"[{cc}] KEEPING LAST GOOD ({len(old_stations)} stations) — {reason}")
        else:
            meta["status"] = "failed"
            meta["last_error"] = reason
            print(f"[{cc}] FAILED and no previous data — {reason}")
    else:
        print(f"[{cc}] {summ['station_count']} stations, {summ['priced_count']} priced "
              f"({summ['with_timestamp_pct']}% with source timestamps)"
              + (f"  dropped={dropped}" if dropped else ""))

    write_json(OUTPUT_DIR / f"{cc.lower()}.json", {"meta": meta, "stations": clean})
    health.update({k: v for k, v in meta.items() if k != "country"})
    return {"cc": cc, "meta": meta, "health": health, "prev_unknown": prev_unknown and not meta.get("status") == "stale"}


# ── main ─────────────────────────────────────────────────────────────────────

async def run_all() -> None:
    OUTPUT_DIR.mkdir(exist_ok=True)
    t0 = time.monotonic()
    fx_date = None
    connector = aiohttp.TCPConnector(limit=60, limit_per_host=12)
    async with aiohttp.ClientSession(connector=connector) as session:
        base = await resolve_pages_base(session)
        prev, known = await fetch_prev_json(session, f"{base}/meta.json", timeout=30)
        if not known:   # unknown is not "first run": without it every shrink guard and the cadence skip would be off
            print("::error::Could not read the published meta.json after 3 tries; not publishing this run.")
            sys.exit(1)
        prev = prev or {}
        prev_meta = {c["country"]: c for c in prev.get("countries", []) if isinstance(c, dict) and "country" in c}
        try:
            from scrapers._anwb import _ecb_rates, ecb_date
            FX.update(await _ecb_rates(session))
            fx_date = ecb_date()
        except Exception as e:  # noqa: BLE001 — stats are optional
            print(f"[stats] no FX rates: {type(e).__name__}: {e}")
        results = await asyncio.gather(*(run_one(sc, session, prev_meta) for sc in ALL_SCRAPERS))

    unknown_cc = [r["cc"] for r in results if r.get("prev_unknown")]
    if unknown_cc:   # scrape failed AND the last good file could not be read: publishing would blank the country
        print(f"::error::Last published data unreadable for {', '.join(unknown_cc)}; not publishing this run.")
        sys.exit(1)
    failed_cc = [r["cc"] for r in results if r["meta"]["status"] == "failed"]
    if len(failed_cc) > MAX_FAILED_COUNTRIES:   # e.g. the live site was unreachable all run: publishing this would blank the map
        print(f"::error::{len(failed_cc)} countries have no data ({', '.join(failed_cc)}); not publishing this run.")
        sys.exit(1)

    generated = now_iso()
    metas = [r["meta"] for r in results]
    total = sum(m["station_count"] for m in metas)
    priced = sum(m.get("priced_count", 0) for m in metas)
    status_counts = Counter(m["status"] for m in metas)
    failed_src_countries = sum(1 for r in results if (r["health"].get("merge") or {}).get("failed_sources"))

    write_json(OUTPUT_DIR / "meta.json", {
        "schema": SCHEMA_VERSION,
        "version": APP_VERSION,
        "fetched_at": generated,
        "total_stations": total,
        "total_priced": priced,
        "countries": metas,
        **({"fx": fxb} if (fxb := fx_block(FX, fx_date or generated[:10], [m.get("currency") for m in metas])) else {}),
    })
    try:
        seed_alerts = expired_caps()
    except Exception as e:  # noqa: BLE001 — a report must never stop publishing
        seed_alerts = []
        print(f"[seeds] check failed: {type(e).__name__}: {e}")
    for al in seed_alerts:
        print(f"::warning::Price-cap seed {al['seed']} ({al['cc']}) is {al['reason']} (age {al['age_days']} d, limit {al['limit_days']} d): the country publishes no regulated prices until it is renewed.")
    write_json(OUTPUT_DIR / "health.json", {
        "schema": SCHEMA_VERSION,
        "version": APP_VERSION,
        "generated_at": generated,
        "run_seconds": round(time.monotonic() - t0, 1),
        "totals": {"stations": total, "priced": priced, "countries": len(metas),
                   "countries_with_failed_sources": failed_src_countries, **dict(status_counts)},
        "countries": {r["cc"]: r["health"] for r in results},
        "seed_alerts": seed_alerts,
    })

    print(f"\nDone in {time.monotonic() - t0:.0f}s — {total} stations ({priced} priced) | "
          + ", ".join(f"{k}={v}" for k, v in sorted(status_counts.items())))
    bad = [r["cc"] for r in results if r["meta"]["status"] != "ok"]
    if bad:
        print(f"::warning::Sources not fresh this run: {', '.join(bad)}")


if __name__ == "__main__":
    asyncio.run(run_all())
