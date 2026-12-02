"""
Greece - ANWB only (the unofficial ANWB aggregator, no timestamps).

fuel-prices.eu station locations were dropped 2026-12-02: that endpoint answers HTTP 403 and says it is
"for internal fuel-prices.eu site use only. No public API is offered". fuelGR was removed 2026-11-07 (no licence).
Greece's own Fuel Prices Observatory publishes prefecture averages only, no per-station prices.

Merge: delegated to merge_engine.merge_sources with a single 'aggregator' SourceResult (priced stations only).
The scraper raises when ANWB fails.
"""

import asyncio
import collections
import heapq
from collections import defaultdict
from typing import Any, Dict, List, Optional, Tuple

import aiohttp

from .base import BaseScraper, cheapest_per_slot, dist_m_flat, octane_of


def _hav_km(a_lat, a_lon, b_lat, b_lon) -> float:
    return dist_m_flat(a_lat, a_lon, b_lat, b_lon) / 1000.0
from ._anwb import ANWBScraper
from merge_engine import MergeConfig, SourceResult, merge_sources

GR_TZ = "Europe/Athens"
UA = "EuroFuelPrices/1.0 (+https://eurofuelprices.com)"

# fuelGR (athanasso/fuelGR-scraper) was REMOVED 2026-11-07: no licence, and the fuelGR app backend is closed to
# third parties. Its code lives in git history only.
# fuel-prices.eu serves the ministry's PREFECTURE AVERAGES as "station prices" for Greece (verified
# 2026-10-07: 219 Attica stations share 2.182/2.14/1.038 = Attica average). Such prices are dropped.
AVG_REPEAT_MIN = 8   # prefecture-average detector: same (fuel, price, ts) on >= 8 stations
FPEU_URL = "https://www.fuel-prices.eu/live/api.php"

FPEU_MAX_REQUESTS = 55          # hard limit of the service is 120 station requests per hour per IP
FPEU_SLEEP_S = 1.2
FPEU_MAX_RADIUS_KM = 50.0       # server-side cap
FPEU_PAGE_LIMIT = 100           # server-side cap per call

SOURCE_LABEL = {"fpeu": "fuel-prices.eu", "anwb": "anwb.nl"}

# plausible EUR bands per fuel type (litre; CNG per kg)
BANDS = {"E5": (0.9, 3.2), "DIESEL": (0.9, 3.2), "LPG": (0.4, 1.6), "CNG": (0.5, 3.0)}
LAT_RANGE, LON_RANGE = (34.5, 42.0), (19.0, 30.0)

FPEU_MAP = {"sp95": ("E5", "L"), "diesel": ("DIESEL", "L"), "gpl": ("LPG", "L"), "lpg": ("LPG", "L"),
            "cng": ("CNG", "kg")}

SOURCE_STRING = "anwb.nl (ANWB POI API)"

# last-resort planning centres if no source delivered coordinates (Athens, Thessaloniki, Patras, ...)
FALLBACK_CENTRES = [(37.98, 23.73), (40.64, 22.94), (38.25, 21.73), (35.34, 25.14), (39.66, 20.85),
                    (39.64, 22.42), (35.51, 24.02), (36.43, 28.22), (39.62, 19.92), (37.08, 22.42)]

def _in_greece(lat, lon) -> bool:
    return (isinstance(lat, (int, float)) and isinstance(lon, (int, float))
            and LAT_RANGE[0] <= lat <= LAT_RANGE[1] and LON_RANGE[0] <= lon <= LON_RANGE[1])


class _GRAnwb(ANWBScraper):
    COUNTRY    = "GR"
    ISO3       = "GRC"
    BBOX       = (34.70, 19.30, 41.80, 29.70)
    SOURCE     = "anwb.nl (ANWB POI API)"
    CONFIDENCE = 0.90
    OSM_ISO    = "GR"       # station locations from OpenStreetMap on top of ANWB (ANWB has only ~1,800 rows, 670 priced)


class GreeceScraper(BaseScraper):
    COUNTRY    = "GR"
    CURRENCY   = "EUR"
    SOURCE     = SOURCE_STRING
    CONFIDENCE = 0.85
    GRADE      = "C"   # every price comes from ANWB (no timestamps): grade C, like Spain's ANWB fallback
    REFRESH_MINUTES = 180   # fuel-prices.eu rate limit; ministry data changes ~twice a day anyway

    def __init__(self, session: aiohttp.ClientSession):
        super().__init__(session)
        self.stats: Dict[str, Any] = {}
        self.merge_report: Dict[str, Any] = {}

    # ── orchestration ────────────────────────────────────────────────────────

    async def fetch_stations(self) -> List[Dict[str, Any]]:
        by_source: Dict[str, List[Dict]] = {}
        errors: Dict[str, str] = {}

        try:
            r = await self._fetch_anwb()
            if r:
                by_source["anwb"] = r
            else:
                errors["anwb"] = "0 stations"
                print("[GR/anwb] returned 0 stations")
        except Exception as e:  # noqa: BLE001
            errors["anwb"] = f"{type(e).__name__}: {e}"
            print(f"[GR/anwb] FAILED: {errors['anwb']}")

        # fuel-prices.eu (station locations) removed 2026-12-02: it answers HTTP 403 and states its endpoint is
        # "for internal fuel-prices.eu site use only. No public API is offered". ANWB is the only source now.
        # location-only ANWB rows are mostly stale/closed; the OpenStreetMap rows are kept as locations
        priced_anwb = [s for s in by_source.get("anwb", []) if s["prices"] or str(s.get("id", "")).startswith("gr_osm_")]
        results = [
            SourceResult("anwb", SOURCE_LABEL["anwb"], priced_anwb, 9, "aggregator", "EUR",
                         "anwb" in by_source, errors.get("anwb")),
        ]
        if not any(r.ok for r in results):
            raise RuntimeError(f"GR: all sources failed ({errors})")
        merged, self.merge_report = merge_sources(results, MergeConfig(country="GR"))
        for st in merged:
            st["source"] = "+".join(SOURCE_LABEL.get(s, s) for s in st.get("sources", []))
            st.setdefault("confidence", self.CONFIDENCE)
        self.stats = {"raw": {k: len(v) for k, v in by_source.items()}, "merged": len(merged),
                      "errors": errors}
        rp = self.merge_report
        print("[GR] sources: " + ", ".join(f"{k}={len(v)}" for k, v in by_source.items())
              + f" | after merge={len(merged)} priced={rp['priced_station_count']} conflicts={rp['conflicts']}"
              + f" outliers={rp['outliers_dropped']}"
              + (f" | errors={errors}" if errors else ""))
        return merged

    async def _fetch_anwb(self) -> List[Dict]:
        sts = await _GRAnwb(self.session).fetch_stations()
        out = [s for s in sts if _in_greece(s.get("lat"), s.get("lon"))]
        for s in out:   # Greek 95 is one product (E5, octane 95); ANWB's "95" (old: E10/E5) -> unify
            for p in s["prices"]:
                if p["fuel_type"] in ("E10", "E5", "95") and (octane_of(p) or 95) < 97:
                    p["fuel_type"] = "E5"
                    p["octane"] = 95
            s["prices"] = cheapest_per_slot(s["prices"])   # one price per octane bucket (95 / 98+): keep the lower
        return out

    # ── helpers / merge ──────────────────────────────────────────────────────

    @staticmethod
    def _ok_price(fuel_type: str, val: Any) -> Optional[float]:
        try:
            v = float(val)
        except (TypeError, ValueError):
            return None
        lo, hi = BANDS.get(fuel_type, (0.4, 4.5))
        return v if lo <= v <= hi else None
