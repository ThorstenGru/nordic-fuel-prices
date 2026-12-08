"""Does the reservoir anomaly (ENTSO-E A72, tools/entsoe_probe.py output) tell anything about the spot price of the next 3 months?

python tools/backtest_reservoir.py probe_out/entsoe_probe.json elpris_eu.json
Per zone: origin month t, anomaly = stored energy / mean of the same calendar month in the other years - 1 (a little look-ahead: only 5 years exist),
target = log(mean price of months t+1..t+3 / mean of the 12 complete months up to t) = what the outlook's level misses. Reports Pearson correlation, n (origins overlap: the real sample is about n/3)
and the sign of the correlation in each target year. Only a negative, stable link would justify using it (full reservoir -> cheaper).
"""
import json
import math
import sys
from statistics import mean


def corr(a, b):
    ma, mb = mean(a), mean(b)
    sa = math.sqrt(sum((x - ma) ** 2 for x in a)); sb = math.sqrt(sum((y - mb) ** 2 for y in b))
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / (sa * sb) if sa > 0 and sb > 0 else float("nan")


probe = json.load(open(sys.argv[1]))["reservoir_monthly_mwh"]
areas = json.load(open(sys.argv[2]))["areas"]
for z, res in sorted(probe.items()):
    a = areas.get(z)
    if not a or len(res) < 36:
        print(f"{z:9s} reservoir months {len(res)}: skipped")
        continue
    price = {f"{y}-{m + 1:02d}": v for y, arr in a["monthly"].items() for m, v in enumerate(arr)
             if isinstance(v, (int, float)) and not (a.get("partial") and a["partial"]["month"] == f"{y}-{m + 1:02d}")}
    by_cal = {}
    for ym, v in res.items():
        by_cal.setdefault(ym[5:], []).append((ym[:4], v))
    anom = {}
    for ym, v in res.items():
        others = [x for y, x in by_cal[ym[5:]] if y != ym[:4]]
        if others and mean(others) > 0:
            anom[ym] = v / mean(others) - 1

    def add(ym, k):
        y, m = int(ym[:4]), int(ym[5:])
        m += k
        y += (m - 1) // 12
        m = (m - 1) % 12 + 1
        return f"{y}-{m:02d}"
    xs, ys, yr = [], [], []
    for ym, an in anom.items():
        prev = [price.get(add(ym, -i)) for i in range(0, 12)]
        nxt = [price.get(add(ym, i)) for i in (1, 2, 3)]
        if any(p is None or p <= 0 for p in prev + nxt):
            continue
        xs.append(an)
        ys.append(math.log(mean(nxt) / mean(prev)))
        yr.append(ym[:4])
    if len(xs) < 12:
        print(f"{z:9s} n={len(xs)}: too few origins")
        continue
    signs = {}
    for y in sorted(set(yr)):
        a1 = [x for x, yy in zip(xs, yr) if yy == y]; b1 = [v for v, yy in zip(ys, yr) if yy == y]
        if len(a1) >= 5:
            signs[y] = round(corr(a1, b1), 2)
    print(f"{z:9s} n={len(xs):2d} corr={corr(xs, ys):+.2f}  by year {signs}")
