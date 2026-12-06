"""Price plausibility marking.

Prices that look wrong are NOT deleted: they are flagged on the price entry so the frontend can show
"not plausible" and keep them out of rankings, colours and statistics.

    price["plausible"] = False
    price["implausible_reason"] = "<code>"        # only present on flagged prices

Reasons
    outside_eur_band      absolute EUR/L (or /kg for CNG) band per fuel, using the ECB rate
    far_from_country      < 0.6x or > 1.6x the country's median for the same fuel group (>= 20 prices)
    inconsistent_fuels    the diesel/petrol ratio of one station is far from the country's usual ratio
                          and this is the price that deviates more from its own country median

    octane_order          98 priced below its own station's 95 (> 0.5 %; the older of the two when both are dated), or the whole 98 slot of one source
                          is priced < 1 % above those stations' 95 on >= 20 paired stations (a real 98 costs
                          3-10 % more: ANWB's mislabelled SE / SK / EE / GB petrol slots)

    stale_low             more than 10 % below the country median AND last updated over 14 days ago, in a country where such old prices are the
                          exception (< 25 % of its dated prices): a price stuck from long ago must not win "cheapest" (Italy, 2026-11-15:
                          about 300 of 22,000 petrol prices, several dated February or October)

Regulated maxima (basis == "regulated_max") only face the absolute band: they are one number for a whole
country, so "far from the country median" is meaningless for them.
"""
from __future__ import annotations

import math
import re
import statistics
from collections import defaultdict
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

# plausible EUR per litre (CNG: per kg) — deliberately wide: this catches broken data, not expensive stations
EUR_BANDS: Dict[str, tuple] = {
    "P95": (0.8, 3.4), "P98": (0.9, 3.6), "DIESEL": (0.8, 3.4), "LPG": (0.3, 1.9),
    "CNG": (0.6, 3.2), "E85": (0.5, 2.2), "HVO100": (1.0, 3.4),
}
STALE_DAYS, STALE_LOW_RATIO, STALE_MAX_SHARE = 14, 0.90, 0.25   # see stale_low above
LOW, HIGH = 0.6, 1.6            # relative to the country median of the same fuel group
MIN_GROUP = 20                  # prices needed before the median is trusted
RATIO_TOL = 0.30                # station diesel/petrol ratio may deviate this much from the country's ratio
MIN_RATIO_STATIONS = 30
DEVIATION_MIN = 0.10            # ...and the culprit must itself be at least this far from its group median


def octane_int(value: Any, default: int = 0) -> int:
    """Octane as int. Sources send 95, "95", "95+" or 95.5; a label that is not a number gives `default`
    instead of raising (one odd label must not freeze a whole country on stale data)."""
    try:
        return int(value or default)
    except (TypeError, ValueError):
        m = re.match(r"\s*(\d{2,3})", str(value))
        return int(m.group(1)) if m else default


def fuel_group(p: Dict[str, Any]) -> Optional[str]:
    ft = p.get("fuel_type")
    if ft in ("E10", "E5", "95", "98"):
        o = octane_int(p.get("octane"))
        return "P98" if (o >= 97 or ft == "98") else "P95"
    return ft


def _station_price(p: Dict[str, Any]) -> bool:
    return p.get("basis") != "regulated_max" and p.get("plausible") is not False and bool(p.get("price"))


def _flag(p: Dict[str, Any], reason: str, counts: Dict[str, int]) -> None:
    if p.get("plausible") is False:
        return
    p["plausible"] = False
    p["implausible_reason"] = reason
    counts[reason] += 1


def _ts(v: Any) -> Optional[datetime]:
    """ISO timestamp -> aware datetime (naive = UTC), None when missing or unparseable; strings of mixed formats do not sort."""
    try:
        d = datetime.fromisoformat(str(v).replace("Z", "+00:00"))
    except (ValueError, TypeError):
        return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def mark_implausible(stations: List[Dict[str, Any]], currency: str, fx: Optional[Dict[str, float]] = None, now: Optional[datetime] = None) -> Dict[str, int]:
    """Flag implausible prices in place. Returns {reason: count}."""
    now = now or datetime.now(timezone.utc)
    counts: Dict[str, int] = defaultdict(int)
    rate = 1.0 if currency == "EUR" else (fx or {}).get(currency)

    # 1 — absolute EUR band
    if rate:
        for s in stations:
            for p in s.get("prices") or []:
                g = fuel_group(p)
                band = EUR_BANDS.get(g or "")
                v = p.get("price")
                if band and v and not (band[0] <= v / rate <= band[1]):
                    _flag(p, "outside_eur_band", counts)

    # 1b — octane order: 98 must cost more than 95 (station level, then whole source slot)
    pairs: Dict[Any, List[tuple]] = defaultdict(list)
    for s in stations:
        p95 = [p for p in s.get("prices") or [] if _station_price(p) and fuel_group(p) == "P95"]
        for p in s.get("prices") or []:
            if p95 and _station_price(p) and fuel_group(p) == "P98":
                pairs[p.get("source")].append((min(p95, key=lambda q: q["price"]), p))
    for lst in pairs.values():
        slot_bad = len(lst) >= MIN_GROUP and statistics.median(b["price"] / a["price"] for a, b in lst) < 1.01
        for a, b in lst:
            if slot_bad or b["price"] < a["price"] * 0.995:
                # both timestamped and the 98 is the newer one: the 95 is the stale side
                ta, tb = _ts(a.get("updated_at")), _ts(b.get("updated_at"))
                stale95 = not slot_bad and ta and tb and ta < tb
                _flag(a if stale95 else b, "octane_order", counts)

    # 2 — far from the country median of the same fuel group (station prices only)
    groups: Dict[str, List[float]] = defaultdict(list)
    for s in stations:
        for p in s.get("prices") or []:
            if p.get("basis") == "regulated_max" or p.get("plausible") is False or not p.get("price"):
                continue
            g = fuel_group(p)
            if g:
                groups[g].append(p["price"])
    med = {g: statistics.median(v) for g, v in groups.items() if len(v) >= MIN_GROUP}
    for s in stations:
        for p in s.get("prices") or []:
            if p.get("basis") == "regulated_max" or p.get("plausible") is False or not p.get("price"):
                continue
            m = med.get(fuel_group(p) or "")
            if m and not (m * LOW <= p["price"] <= m * HIGH):
                _flag(p, "far_from_country", counts)

    # 2c — a low price that is also old, where old prices are rare (see stale_low)
    def _age_days(p: Dict[str, Any]) -> Optional[float]:
        try:
            return (now - datetime.fromisoformat(str(p["updated_at"]).replace("Z", "+00:00"))).total_seconds() / 86400
        except (KeyError, ValueError, TypeError):
            return None
    dated: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for s in stations:
        for p in s.get("prices") or []:
            g = fuel_group(p)
            if g in med and _station_price(p) and _age_days(p) is not None:
                dated[g].append(p)
    for g, lst in dated.items():
        old = [p for p in lst if _age_days(p) > STALE_DAYS]
        if len(lst) >= MIN_GROUP and len(old) / len(lst) < STALE_MAX_SHARE:
            for p in old:
                if p["price"] < med[g] * STALE_LOW_RATIO:
                    _flag(p, "stale_low", counts)

    # 2b — a source's whole 98 slot priced below the country's 95 median (too few same-station pairs for 1b)
    if "P95" in med:
        by_src: Dict[Any, List[Dict[str, Any]]] = defaultdict(list)
        for s in stations:
            for p in s.get("prices") or []:
                if _station_price(p) and fuel_group(p) == "P98":
                    by_src[p.get("source")].append(p)
        for lst in by_src.values():
            if len(lst) >= MIN_GROUP and statistics.median(p["price"] for p in lst) < med["P95"]:
                for p in lst:
                    _flag(p, "octane_order", counts)

    # 3 — a station's diesel/petrol ratio vs the country's usual ratio
    ratios = []
    for s in stations:
        pp = _pair(s)
        if pp:
            ratios.append(pp[1]["price"] / pp[0]["price"])
    if len(ratios) >= MIN_RATIO_STATIONS and "P95" in med and "DIESEL" in med:
        r0 = statistics.median(ratios)
        for s in stations:
            pp = _pair(s)
            if not pp:
                continue
            pet, dsl = pp
            r = dsl["price"] / pet["price"]
            if abs(r / r0 - 1) <= RATIO_TOL:
                continue
            dp = abs(pet["price"] / med["P95"] - 1)
            dd = abs(dsl["price"] / med["DIESEL"] - 1)
            culprit = pet if dp >= dd else dsl
            if max(dp, dd) >= DEVIATION_MIN:
                _flag(culprit, "inconsistent_fuels", counts)
    return dict(counts)


def _pair(s: Dict[str, Any]):
    """(cheapest plausible petrol-95 price, cheapest plausible diesel price) of one station, or None."""
    pet = dsl = None
    for p in s.get("prices") or []:
        if p.get("basis") == "regulated_max" or p.get("plausible") is False or not p.get("price"):
            continue
        g = fuel_group(p)
        if g == "P95" and (pet is None or p["price"] < pet["price"]):
            pet = p
        elif g == "DIESEL" and (dsl is None or p["price"] < dsl["price"]):
            dsl = p
    return (pet, dsl) if pet and dsl else None


# --- suspicious: a plausible-looking price that does not fit the pumps around it ---------------------------------
# Runs after merge and mark_implausible. Marks only (never deletes); both tiers use the same exclusion path as
# implausible prices (plausible=False) with implausible_reason "suspicious_mild" / "suspicious_strong" and
# suspicious_pct = deviation from the local median in percent.
NB_K, NB_KM, NB_MIN = 40, 40.0, 10       # neighbours: nearest 40 pumps of the same fuel within 40 km, at least 10
SUS_MILD, SUS_STRONG, SUS_MAD = 0.25, 0.30, 4   # >= 25 % (mild) / >= 30 % (strong) off AND > 4 robust sigmas off
CLUSTER_KM, CLUSTER_TOL, CLUSTER_MIN = 50.0, 0.08, 2   # >= 2 other pumps within 50 km as high/low (+-8 %) = real price level
STATION_WIDE = 0.15   # another fuel of the same station is this far off in the same direction -> capped at mild
REPEAT_TOL, REPEAT_MIN = 0.005, 4        # the same price (+-0.5 %) at >= 4 pumps in range = a tariff (motorway), not an error
# shortcut: coordinates of duty-free / tax-border areas, extend when a new false alarm turns up
DUTY_FREE = ((46.538, 10.135, 10.0), (46.95, 10.37, 8.0), (47.70, 8.69, 3.0))   # Livigno, Samnaun, Buesingen: (lat, lon, km)
LONE_HINT = re.compile(r"autobahn|\bA\d+\b|\bBAT\b|rast|autogrill|aire\b|motorway|\b(?:nord|sud|est|ovest|ost|west)\b|isol[ae]", re.I)   # motorway / island words cap at mild
_CELL_KM = CLUSTER_KM   # grid cell in km: a 3x3 block always covers the largest search radius


def _km(a_lat: float, a_lon: float, b_lat: float, b_lon: float) -> float:
    return math.hypot((b_lat - a_lat) * 111.2, (b_lon - a_lon) * 111.2 * math.cos(math.radians(a_lat)))


def mark_suspicious(stations: List[Dict[str, Any]]) -> Dict[str, int]:
    """Mark prices far from their local median. Returns {"mild": n, "strong": n}."""
    counts = {"mild": 0, "strong": 0}
    groups: Dict[str, List[tuple]] = defaultdict(list)
    for s in stations:
        if not isinstance(s.get("lat"), (int, float)) or not isinstance(s.get("lon"), (int, float)):
            continue
        for p in s.get("prices") or []:
            g = fuel_group(p)
            if g in ("P95", "P98", "DIESEL") and _station_price(p):
                groups[g].append((s, p))
    devs: Dict[int, Dict[str, float]] = defaultdict(dict)   # station -> fuel group -> deviation (all evaluated prices)
    verdicts = []   # decide first, mark after: a mark must not change the neighbours of the next price
    for lst in groups.values():
        if len(lst) <= NB_MIN:
            continue
        kx0 = 111.2 * math.cos(math.radians(sum(s["lat"] for s, _p in lst) / len(lst)))
        xy = [(s["lat"] * 111.2, s["lon"] * kx0) for s, _p in lst]
        grid: Dict[tuple, List[int]] = defaultdict(list)
        for i, (x, y) in enumerate(xy):
            grid[(int(x // _CELL_KM), int(y // _CELL_KM))].append(i)
        for i, (s, p) in enumerate(lst):
            if any(_km(s["lat"], s["lon"], a, b) <= r for a, b, r in DUTY_FREE):
                continue
            cx, cy = int(xy[i][0] // _CELL_KM), int(xy[i][1] // _CELL_KM)
            cand = []
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    for j in grid.get((cx + dx, cy + dy), ()):
                        if j != i:
                            d = math.hypot(xy[j][0] - xy[i][0], xy[j][1] - xy[i][1])
                            if d <= CLUSTER_KM:
                                cand.append((d, lst[j][1]["price"], lst[j][1].get("source")))
            cand.sort()
            near_nb = [c for c in cand if c[0] <= NB_KM]
            same = [c for c in near_nb if c[2] == p.get("source")][:NB_K]   # one biased source must not mark another
            nb = same if len(same) >= NB_MIN else near_nb[:NB_K]
            if len(nb) < NB_MIN:
                continue
            prices = [c[1] for c in nb]
            med = statistics.median(prices)
            mad = 1.4826 * statistics.median(abs(x - med) for x in prices)
            dev = p["price"] / med - 1
            devs[id(s)][fuel_group(p)] = dev
            if abs(dev) < SUS_MILD or abs(p["price"] - med) <= SUS_MAD * mad:
                continue
            if sum(abs(c[1] / p["price"] - 1) <= REPEAT_TOL for c in near_nb) >= REPEAT_MIN:
                continue
            near = cand
            if sum(abs(c[1] / p["price"] - 1) <= CLUSTER_TOL for c in near) >= CLUSTER_MIN:
                continue
            tier = "strong" if abs(dev) >= SUS_STRONG else "mild"
            if tier == "strong" and (len(near) < 2 or LONE_HINT.search(f"{s.get('name') or ''} {s.get('city') or ''} {s.get('address') or ''}")):
                tier = "mild"   # a lone pump (island) or a motorway stop: expensive for a reason we cannot see
            verdicts.append((p, tier, round(dev * 100), s, fuel_group(p), dev))
    for p, tier, pct, s, g, dev in verdicts:
        if p.get("plausible") is False:
            continue
        # every fuel of the station is off the same way: a station-wide premium (motorway, island, tourist spot), not a typo
        if tier == "strong" and any(o != g and d * dev > 0 and abs(d) >= STATION_WIDE for o, d in devs[id(s)].items()):
            tier = "mild"
        p["plausible"] = False
        p["implausible_reason"] = f"suspicious_{tier}"
        p["suspicious_pct"] = pct
        counts[tier] += 1
    return counts
