"""One-off probe: ENTSO-E reservoir filling (A72) per hydro zone since 2021, and whether nuclear/generation outage notices (A77/A80) exist.

Run from the 'ENTSO-E probe' workflow only (needs env ENTSOE_TOKEN). Never prints the URL (it carries the token).
Wind/solar forecasts (A69) were probed in the first run: every zone has them, but only for the next day or two, so they say nothing about months ahead.
Writes probe_out/entsoe_probe.json after every finished zone: monthly mean reservoir stored energy (MWh) per zone + outage document counts.
"""
import asyncio
import io
import json
import os
import sys
import xml.etree.ElementTree as ET
import zipfile
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path

import aiohttp

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))
from entsoe import API, ZONES  # noqa: E402

OUT = Path("probe_out")
HYDRO = ["SE1", "SE2", "SE3", "SE4", "NO1", "NO2", "NO3", "NO4", "NO5", "FI", "CH", "AT", "FR", "ES", "PT", "IT-North"]
OUTAGE = ["SE3", "SE4", "FI", "FR"]
tag = lambda e: e.tag.rsplit("}", 1)[-1]  # noqa: E731


def fmt(d: date) -> str:
    return d.strftime("%Y%m%d0000")


async def get(session, sem, token, **q):
    q["securityToken"] = token
    for attempt in range(2):
        async with sem:
            try:
                async with session.get(API, params=q, timeout=aiohttp.ClientTimeout(total=60)) as r:
                    return r.status, await r.read()
            except Exception as e:  # noqa: BLE001
                err = type(e).__name__
        await asyncio.sleep(3)
    return err, b""


def xml_docs(body: bytes):
    """ENTSO-E answers either one XML or a ZIP of XMLs."""
    if body[:2] == b"PK":
        z = zipfile.ZipFile(io.BytesIO(body))
        return [z.read(n) for n in z.namelist()]
    return [body] if body else []


def weekly_points(xml: bytes):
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
    sem = asyncio.Semaphore(8)
    res, outages, status = {}, {}, {}
    OUT.mkdir(exist_ok=True)

    def save():
        (OUT / "entsoe_probe.json").write_text(json.dumps({"date": today.isoformat(), "reservoir_monthly_mwh": res, "outage_docs": outages, "status": status}, indent=1))

    async with aiohttp.ClientSession() as s:
        async def hydro(z):
            eic = ZONES[z]
            pts, st = [], []
            for y in range(2021, today.year + 1):
                code, body = await get(s, sem, token, documentType="A72", processType="A16", in_Domain=eic,
                                       periodStart=fmt(date(y, 1, 1)), periodEnd=fmt(min(date(y + 1, 1, 1), today)))
                st.append(code)
                if code == 200:
                    for doc in xml_docs(body):
                        pts += weekly_points(doc)
            by = defaultdict(list)
            for d, q in pts:
                by[d.strftime("%Y-%m")].append(q)
            res[z] = {m: round(sum(v) / len(v)) for m, v in sorted(by.items())}
            status[z] = st
            print(z, "reservoir months:", len(res[z]), "status", st, flush=True)
            save()

        async def outage(z):
            eic = ZONES[z]
            row = {}
            for doc_type in ("A77", "A80"):
                code, body = await get(s, sem, token, documentType=doc_type, biddingZone_Domain=eic,
                                       periodStart=fmt(today - timedelta(days=7)), periodEnd=fmt(today + timedelta(days=30)))
                row[doc_type] = {"status": code, "docs": len(xml_docs(body)) if code == 200 else None, "bytes": len(body)}
            outages[z] = row
            print(z, "outages", row, flush=True)
            save()

        await asyncio.gather(*[hydro(z) for z in HYDRO], *[outage(z) for z in OUTAGE])
    save()


asyncio.run(main())
