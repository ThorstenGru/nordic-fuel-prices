"""One-off probe: which ENTSO-E signals exist per bidding zone (reservoir A72, unavailability A77/A80, wind+solar forecast A69).

Run from the 'ENTSO-E probe' workflow only (needs env ENTSOE_TOKEN). Prints status/size per zone and signal, never the URL
(it carries the token). Writes probe_out/entsoe_probe.json: coverage table + monthly reservoir filling per zone (MWh) since 2021.
"""
import asyncio
import json
import os
import sys
import xml.etree.ElementTree as ET
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import aiohttp

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))
from entsoe import API, ZONES  # noqa: E402

OUT = Path("probe_out")
tag = lambda e: e.tag.rsplit("}", 1)[-1]  # noqa: E731


def fmt(d: date) -> str:
    return d.strftime("%Y%m%d0000")


async def get(session, sem, token, **q):
    q["securityToken"] = token
    async with sem:
        try:
            async with session.get(API, params=q, timeout=aiohttp.ClientTimeout(total=90)) as r:
                return r.status, await r.text()
        except Exception as e:  # noqa: BLE001
            return type(e).__name__, ""


def series_count(xml):
    try:
        return sum(1 for e in ET.fromstring(xml).iter() if tag(e) == "TimeSeries")
    except ET.ParseError:
        return -1


def weekly_points(xml):
    """A72 -> [(date, MWh)] (weekly stored energy)."""
    pts = []
    try:
        root = ET.fromstring(xml)
    except ET.ParseError:
        return pts
    for per in (e for e in root.iter() if tag(e) == "Period"):
        kids = {tag(c): c for c in per}
        try:
            iv = {tag(c): c.text for c in kids["timeInterval"]}
            start = datetime.strptime(iv["start"], "%Y-%m-%dT%H:%MZ")
            step = {"P7D": 7, "P1D": 1}[kids["resolution"].text]
            for p in per:
                if tag(p) == "Point":
                    pos = int(next(c.text for c in p if tag(c) == "position"))
                    q = float(next(c.text for c in p if tag(c) == "quantity"))
                    pts.append(((start + timedelta(days=step * (pos - 1))).date(), q))
        except (KeyError, StopIteration, ValueError, TypeError):
            continue
    return pts


async def main():
    token = os.environ.get("ENTSOE_TOKEN", "")
    if not token:
        print("no token, nothing to do")
        return
    today = date.today()
    recent = (today - timedelta(days=14), today + timedelta(days=1))
    sem = asyncio.Semaphore(4)
    cov, res = {}, {}
    async with aiohttp.ClientSession() as s:
        async def probe(z):
            eic = ZONES[z]
            row = {}
            checks = {
                "A72_reservoir": dict(documentType="A72", processType="A16", in_Domain=eic, periodStart=fmt(today - timedelta(days=30)), periodEnd=fmt(today)),
                "A69_wind_solar_fc": dict(documentType="A69", processType="A01", in_Domain=eic, periodStart=fmt(recent[0]), periodEnd=fmt(recent[1])),
                "A77_gen_unavail": dict(documentType="A77", biddingZone_Domain=eic, periodStart=fmt(today - timedelta(days=7)), periodEnd=fmt(today + timedelta(days=30))),
                "A80_gen_unavail": dict(documentType="A80", biddingZone_Domain=eic, periodStart=fmt(today - timedelta(days=7)), periodEnd=fmt(today + timedelta(days=30))),
            }
            for k, q in checks.items():
                st, txt = await get(s, sem, token, **q)
                row[k] = {"status": st, "bytes": len(txt), "series": series_count(txt) if st == 200 else None}
            cov[z] = row
            if row["A72_reservoir"]["status"] == 200 and row["A72_reservoir"]["series"] > 0:
                pts = []
                for y in range(2021, today.year + 1):
                    st, txt = await get(s, sem, token, documentType="A72", processType="A16", in_Domain=eic,
                                        periodStart=fmt(date(y, 1, 1)), periodEnd=fmt(min(date(y + 1, 1, 1), today)))
                    if st == 200:
                        pts += weekly_points(txt)
                by = defaultdict(list)
                for d, q in pts:
                    by[d.strftime("%Y-%m")].append(q)
                res[z] = {m: round(sum(v) / len(v)) for m, v in sorted(by.items())}
            print(z, {k: (v["status"], v["series"]) for k, v in row.items()}, "reservoir months:", len(res.get(z, {})), flush=True)
        await asyncio.gather(*(probe(z) for z in ZONES))
    OUT.mkdir(exist_ok=True)
    (OUT / "entsoe_probe.json").write_text(json.dumps({"date": today.isoformat(), "coverage": cov, "reservoir_monthly_mwh": res}, indent=1))


asyncio.run(main())
