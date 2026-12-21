"""Belgium: ANWB station list + the FPS Economy legal MAXIMUM prices (Statbel open data).

Belgium fixes one maximum pump price per fuel for the whole country, daily ("official rate", Statbel open data CSV of the FPS Economy
Energy Observatory). It is an upper bound, not an observed station price. ANWB's Belgian prices are unusable on their own: on 2026-12-21
43 % of its 95 prices, 49 % of its 98 prices and 43 % of its diesel prices were ABOVE the legal maximum, and 18 % of the 95 prices were more than 25 ct below it.
So an ANWB price is kept only when it lies within [maximum - BAND, maximum]; every other bucket is filled with the maximum (flagged basis='regulated_max').

Source : https://bestat.statbel.fgov.be/bestat/api/views/9e9cf394-6c54-4d81-8013-7124a8c4bf15/result/CSV   (latest official rate, incl. VAT, EUR/L)
Reuse  : Belgian open data (Statbel); attribution "FPS Economy / Statbel". One request per run, honest user agent.
No cap when the file is unreadable, the prices fall outside EUR 0.8-3.5, or the rate date is not within -14/+7 days of today: ANWB stays as it is.
"""
import csv
import io
from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

import aiohttp

from ._anwb import ANWBScraper
try:
    from merge_engine import SourceResult, MergeConfig, merge_sources
except ImportError:   # package-style import (src not on sys.path)
    from ..merge_engine import SourceResult, MergeConfig, merge_sources

URL = "https://bestat.statbel.fgov.be/bestat/api/views/9e9cf394-6c54-4d81-8013-7124a8c4bf15/result/CSV"
UA = "EuroFuelPrices/2.0 (+https://eurofuelprices.com; non-commercial)"
BAND = 0.20                       # EUR/L an ANWB price may lie below the legal maximum (discounters sell 5-15 ct below)
CAP_BAND = (0.8, 3.5)
_MONTHS = {m: i + 1 for i, m in enumerate("JAN FEV MAR AVR MAI JUN JUL AOU SEP OCT NOV DEC".split())}
_MONTHS_NL = {"MRT": 3, "MEI": 5, "AUG": 8, "OKT": 10, "FEB": 2, "APR": 4}
# product name in the CSV -> (our fuel type, octane); the higher of E5/E10 is the safe upper bound for the generic ANWB "95"
_PRODUCTS = {"Essence 95 RON E5": ("95", 95), "Essence 95 RON E10": ("95", 95), "Essence 98 RON E5": ("98", 98),
             "Essence 98 RON E10": ("98", 98), "Diesel B7": ("DIESEL", None)}


def _day(s: str) -> Optional[date]:
    s = s.strip().upper()
    try:
        return date(2000 + int(s[-2:]), {**_MONTHS, **_MONTHS_NL}[s[-5:-2]], int(s[:-5]))
    except (KeyError, ValueError):
        return None


def parse_rate(text: str) -> Dict[tuple, Tuple[float, date]]:
    """CSV -> {(fuel_type, octane): (max price incl. VAT, rate date)}, the higher of E5/E10 when both exist."""
    out: Dict[tuple, Tuple[float, date]] = {}
    for row in csv.DictReader(io.StringIO(text)):
        name = (row.get("Produit") or "").replace("(€/L)", "").strip()
        key = _PRODUCTS.get(name)
        d = _day(row.get("Jour") or "")
        try:
            price = float((row.get("Prix TVA incl.") or "").replace(",", "."))
        except ValueError:
            continue
        if key and d and (key not in out or price > out[key][0]):
            out[key] = (price, d)
    return out


def validate_rate(series: Dict[tuple, Tuple[float, date]], today: Optional[date] = None) -> Optional[str]:
    today = today or datetime.now(timezone.utc).date()
    if ("95", 95) not in series or ("DIESEL", None) not in series:
        return "95 and/or diesel missing"
    for k, (p, d) in series.items():
        if not CAP_BAND[0] <= p <= CAP_BAND[1]:
            return f"{k} {p} outside plausibility band {CAP_BAND}"
        if not today - timedelta(days=14) <= d <= today + timedelta(days=7):
            return f"{k} rate date {d} not within -14/+7 days"
    return None


def filter_anwb(stations: List[Dict[str, Any]], series: Dict[tuple, Tuple[float, date]]) -> Tuple[List[Dict[str, Any]], int]:
    """Copy of the ANWB stations with every price dropped that is above the legal maximum or more than BAND below it."""
    cap = {ft: p for (ft, _), (p, _) in series.items()}
    dropped = 0
    out = []
    for s in stations:
        keep = []
        for p in s["prices"]:
            c = cap.get(p.get("fuel_type"))
            if c is not None and not (c - BAND <= p["price"] <= c + 0.003):
                dropped += 1
                continue
            keep.append(p)
        out.append({**s, "prices": keep})
    return out, dropped


class BelgiumScraper(ANWBScraper):
    COUNTRY    = "BE"
    ISO3       = "BEL"
    BBOX       = (49.50, 2.50, 51.50, 6.40)
    SOURCE     = "anwb.nl (ANWB POI API) + FPS Economy legal maximum"
    CONFIDENCE = 0.90
    merge_report: Dict[str, Any] = {}

    async def _fetch_rate(self) -> Optional[Dict[tuple, Tuple[float, date]]]:
        try:
            async with self.session.get(URL, headers={"User-Agent": UA}, timeout=aiohttp.ClientTimeout(total=30)) as r:
                if r.status != 200:
                    raise RuntimeError(f"HTTP {r.status}")
                series = parse_rate(await r.text())
            err = validate_rate(series)
        except Exception as e:  # noqa: BLE001 - the cap is optional, ANWB stays as it is
            err = f"{type(e).__name__}: {e}"
        if err:
            print(f"[BE] legal maximum not used: {err}")
            return None
        return series

    def build_cap_result(self, anwb: List[Dict[str, Any]], series: Dict[tuple, Tuple[float, date]]) -> SourceResult:
        stations = []
        for s in anwb:
            c = {k: s.get(k) for k in ("id", "country", "name", "brand", "address", "city", "lat", "lon")}
            c["source"] = "regulator_cap"
            c["confidence"] = self.CONFIDENCE
            c["prices"] = [self.price_entry(ft, price, "L", octane=octane, updated_at=datetime(d.year, d.month, d.day, tzinfo=timezone.utc).isoformat())
                           for (ft, octane), (price, d) in series.items() if ft != "95" or octane == 95]
            stations.append(c)
        return SourceResult("regulator_cap", "FPS Economy (Statbel) legal maximum price", stations, 20, "regulated_cap", self.CURRENCY)

    async def fetch_stations(self) -> List[Dict[str, Any]]:
        anwb = await super().fetch_stations()
        series = await self._fetch_rate() if anwb else None
        if not series:
            return anwb
        kept, dropped = filter_anwb(anwb, series)
        merged, report = merge_sources([SourceResult("anwb", "ANWB (prices within the legal band only)", kept, 9, "aggregator", self.CURRENCY),
                                        self.build_cap_result(anwb, series)], MergeConfig(country="BE"))
        self.merge_report = report
        print(f"[BE] ANWB prices dropped outside the legal band: {dropped} | legal-maximum fill: {report['regulated_fills']} price buckets"
              f" | final={report['final_station_count']} priced={report['priced_station_count']}")
        return merged
