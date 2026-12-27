"""Cheapest electricity contracts per price area -> web/elavtal.json, every two weeks (.github/workflows/elavtal.yml).

Source: Elpriskollen (the regulator Energimarknadsinspektionen), the same open JSON its own search page loads. It is not a documented API:
when it changes, this script fails, the old file stays and the page shows its date.
Prices are öre/kWh ex VAT, `fee` is kr per year ex VAT, `disc` is already spread over the first year by the source (6 öre for 6 months = 3). Run: python src/elavtal.py
"""
import json
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

API = "https://www1.ei.se/elinservices/api/json/"
OUT = Path(__file__).resolve().parent.parent / "web" / "elavtal.json"
UA = {"User-Agent": "EuroFuelPrices/1.0 (+https://eurofuelprices.com)"}
POSTCODES = {"SE1": "97231", "SE2": "85231", "SE3": "11120", "SE4": "21120"}   # one city-centre postcode per area
TYPES = {2: "f1", 4: "f2", 5: "f3", 13: "mix", 10: "month", 27: "quarter"}     # AvtalTypId: fixed 1/2/3 years, 50/50, monthly mean, quarter-hour
KWH, KEEP, TRY = 13000, 5, 9


def get(path):
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(API + path, headers=UA), timeout=60) as r:
                return json.loads(r.read().decode("utf-8-sig"))
        except OSError:
            if i == 2:
                raise
            time.sleep(5)


def candidates(rows, typ):
    """The cheapest contract of each supplier, cheapest first: private customers, whole area, no open case at the regulator."""
    best = {}
    for a in rows:
        if a["AvtalTypId"] != typ or not a["Privatkund"] or a["AvtalGeografiskBegransning"] or a["ElLeverantorTillsynAktiv"]:
            continue
        k = a["ElLeverantorNamn"].strip()
        if k not in best or a["AvtalJamforPris"] < best[k]["AvtalJamforPris"]:
            best[k] = a
    return sorted(best.values(), key=lambda a: a["AvtalJamforPris"])


def offer(d, supplier_id, area):
    """One contract from its detail page, or None when its parts do not add up to the published price."""
    j, t = d["JamforKostnader"], d["Leveransvillkor"]
    v = lambda k: float(j.get(k) or 0)
    fix, spot, add, fee, disc, months = v("FastElpris"), v("Spotpris"), v("PaslagRorligt"), v("ArskostnadKrAr"), v("RabattOrekWh"), int(v("RabattAntalManader"))
    total = v("TotaltExMoms")
    if area[2] not in str(d["GiltigtForElomrade"]):
        return None
    if not 5 < total < 1500 or abs(fix + spot + add + fee * 100 / KWH - disc - total) > 0.1:
        return None
    unit = {"D": "dagar", "M": "månader", "K": "kalendermånader"}.get(t.get("UppsagningstidEnhet"), "")
    n = int(t.get("Uppsagningstid") or 0)
    return {"s": d["ElLeverantor"]["ElLeverantorNamn"].strip(), "b": d["Benamning"].strip(), "fix": round(fix, 3), "spot": round(spot, 3), "add": round(add, 3), "fee": round(fee, 2),
            "disc": round(disc, 3), "months": months, "notice": f"{n} {unit[:-2] if n == 1 and unit != 'dagar' else 'dag' if n == 1 else unit}" if n else "", "id": d["AvtalsId"], "l": supplier_id}


def build_area(area):
    post, res = POSTCODES[area], {}
    rows = get(f"SokAvtal?postNummer={post}&forbrukning={KWH}")
    # "plain" = monthly mean without any discount: discounted offers can fill the whole "month" list
    for key, typ, some in [(k, t, rows) for t, k in TYPES.items()] + [("plain", 10, [a for a in rows if not a["Rabattavtal"]])]:
        res[key] = []
        for a in candidates(some, typ)[:TRY]:   # cheapest first, so the first usable ones are the answer
            if len(res[key]) == (3 if key == "plain" else KEEP):
                break
            o = offer(get(f"GetAvtalDisplay?avtalId={a['AvtalId']}&forbrukning={KWH}&elLeverantorId={a['ElLeverantorId']}&postnummer={post}"), a["ElLeverantorId"], area)
            time.sleep(0.3)
            if o:
                res[key].append(o)
        if len(res[key]) < 3:
            raise SystemExit(f"{area} {key}: only {len(res[key])} usable contracts, keeping the old file")
    return res


def build():
    with ThreadPoolExecutor(2) as pool:   # two at a time: gentle on the service
        return {"updated": datetime.now(timezone.utc).strftime("%Y-%m-%d"), "kwh": KWH, "areas": dict(zip(POSTCODES, pool.map(build_area, POSTCODES)))}


if __name__ == "__main__":
    data = build()
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    for ar, r in data["areas"].items():
        for k, os_ in r.items():
            print(ar, k, " | ".join(f"{o['s']} {o['fix'] + o['spot'] + o['add'] + o['fee'] * 100 / KWH - o['disc']:.1f}" for o in os_))
