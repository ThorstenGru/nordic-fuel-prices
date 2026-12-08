"""Norwegian reservoir filling against the normal level for the week -> data/hydro.json.  See docs/OUTLOOK_2026-12.md.

Source: NVE magasinstatistikk, open API without a key (the latest week, weekly on Wednesdays, and the 20-year median per week).
Used only as a risk note next to the electricity outlook: low southern-Norway reservoirs went together with higher SE4 prices over
the next three months in 2022-2026 (correlation about -0.4 on 45 overlapping months: weak). It never changes a number.
No file is written when a fetch fails; a run that finds a file younger than 12 hours does nothing (the data is weekly).
"""
import json
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "hydro.json"
BASE = "https://biapi.nve.no/magasinstatistikk/api/Magasinstatistikk/"
UA = {"User-Agent": "EuroFuelPrices/1.0 (+https://eurofuelprices.com)"}
AREAS = {1: "NO1", 2: "NO2", 3: "NO3", 4: "NO4", 5: "NO5"}


def build(last, med):
    """last = rows of HentOffentligDataSisteUke, med = rows of HentOffentligDataMinMaxMedian -> the published block, or None."""
    m = {(r["omrnr"], r["iso_uke"]): r["medianFyllingsGrad"] for r in med if r.get("omrType") == "EL"}
    areas, date, week = {}, None, None
    for r in last:
        if r.get("omrType") != "EL" or r.get("omrnr") not in AREAS:
            continue
        mid = m.get((r["omrnr"], r["iso_uke"]))
        f = r.get("fyllingsgrad")
        if not isinstance(f, (int, float)) or not isinstance(mid, (int, float)) or not 0 <= f <= 1 or not 0 <= mid <= 1:
            continue
        areas[AREAS[r["omrnr"]]] = {"fill": round(f, 4), "median": round(mid, 4), "diff": round(f - mid, 4)}
        date, week = r.get("dato_Id"), r.get("iso_uke")
    if not areas or not date:
        return None
    return {"schema": 1, "source": "NVE magasinstatistikk", "date": str(date)[:10], "week": week, "areas": areas}


def fresh(path=OUT, now=None):
    try:
        u = datetime.fromisoformat(json.loads(path.read_text(encoding="utf-8"))["updated"].replace("Z", "+00:00"))
    except (OSError, ValueError, KeyError, AttributeError):
        return False
    return (now or datetime.now(timezone.utc)) - u < timedelta(hours=12)


def get(name):
    with urllib.request.urlopen(urllib.request.Request(BASE + name, headers=UA), timeout=30) as r:
        return json.load(r)


def run():
    if fresh():
        print("[hydro] file is younger than 12 h: nothing to do")
        return 0
    try:
        out = build(get("HentOffentligDataSisteUke"), get("HentOffentligDataMinMaxMedian"))
    except Exception as e:  # noqa: BLE001
        print(f"[hydro] fetch failed ({type(e).__name__}: {e}): keeping the old file")
        return 0
    if not out:
        print("[hydro] no usable rows: keeping the old file")
        return 0
    out["updated"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"[hydro] week {out['week']}: " + ", ".join(f"{k} {v['diff']:+.2f}" for k, v in out["areas"].items()))
    return 1


if __name__ == "__main__":
    sys.exit(0 if run() >= 0 else 1)
