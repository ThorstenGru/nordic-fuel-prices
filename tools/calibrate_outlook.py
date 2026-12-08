"""Calibrate and backtest the spot-price outlook (web/app.js elOutlook) on monthly SE4 means.  python -I tools/calibrate_outlook.py [elpris.json]
Reads src/seed/elpris_monthly.json (+ a live elpris.json if given), forecasts every month 1..12 ahead from every origin that has 24 months
of history, and reports: mean absolute % error, share of actuals inside the 10-90 band, with the seasonal ratios and the recency weight
taken from the other years only (leave-one-year-out), so the numbers are not in-sample.  Prints the constants used by the app."""
import json, math, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
seed = json.loads((ROOT / "src/seed/elpris_monthly.json").read_text(encoding="utf-8"))["SE4"]
srcs = [seed]
if len(sys.argv) > 1:
    srcs.append(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))["areas"]["SE4"]["monthly"])
ser = {}
for s in srcs:
    for y, a in s.items():
        for i, v in enumerate(a):
            if v is not None: ser[int(y) * 12 + i] = v
last = max(ser)
while last not in ser or any(k not in ser for k in range(last - 11, last + 1)): last -= 1
ser = {k: v for k, v in ser.items() if k <= last}
mean = lambda x: sum(x) / len(x)
WINTER = (10, 11, 0, 1)
season = lambda m: "w" if m in WINTER else "s"
L = lambda t: mean([ser[t - i] for i in range(12)])
origins = [t for t in ser if all(t - i in ser for i in range(12)) and t - 23 in ser]
cases = [(t, h) for t in origins for h in range(1, 13) if t + h in ser]
def q(x, p):
    x = sorted(x); i = p * (len(x) - 1); a = int(i); b = min(a + 1, len(x) - 1); return x[a] + (x[b] - x[a]) * (i - a)

def forecast(t, h, w0, dec, kseas, med):
    w = w0 * dec ** (h - 1)
    base = (1 - w) * L(t) + w * ser[t]
    return base * (1 + kseas * (med[season((t + h) % 12)] - 1))

def medians(excl_year=None):   # median of actual / 12-month level by season, from the other years' targets
    r = {"w": [], "s": []}
    for t, h in cases:
        if excl_year is not None and (t + h) // 12 == excl_year: continue
        r[season((t + h) % 12)].append(ser[t + h] / L(t))
    return {k: q(v, .5) for k, v in r.items()}

years = sorted({(t + h) // 12 for t, h in cases})
print("months", len(ser), "forecasts", len(cases), "target years", years)
best = None
for w0 in (0, .25, .5, .75):
    for dec in (.4, .6, .8):
        for ks in (0, .5, 1):
            errs = []
            for y in years:
                med = medians(y)
                for t, h in cases:
                    if (t + h) // 12 == y:
                        a = ser[t + h]; errs.append(abs(forecast(t, h, w0, dec, ks, med) - a) / a)
            e = mean(errs)
            if best is None or e < best[0]: best = (e, w0, dec, ks)
            if dec == .6 or w0 == 0: print(f"w0={w0} decay={dec} seasonStrength={ks}: LOYO mean error {100*e:.1f}%")
print("BEST", best)
base = (0, 0, 0, 0)
e0, w0, dec, ks = best
# band: quantiles of actual / forecast by season and horizon bucket, leave-one-year-out coverage
def buckets(h): return "h1-3" if h <= 3 else "h4-12"
def ratios(excl):
    r = {}
    med = medians(excl)
    for t, h in cases:
        if excl is not None and (t + h) // 12 == excl: continue
        r.setdefault((season((t + h) % 12), buckets(h)), []).append(ser[t + h] / forecast(t, h, w0, dec, ks, med))
    return r
cov = [0, 0]; belowhi = 0
for y in years:
    r = ratios(y); med = medians(y)
    for t, h in cases:
        if (t + h) // 12 != y: continue
        key = (season((t + h) % 12), buckets(h)); f = forecast(t, h, w0, dec, ks, med); a = ser[t + h]
        lo, hi = q(r[key], .1) * f, q(r[key], .9) * f
        cov[0] += lo <= a <= hi; cov[1] += 1
print("LOYO coverage of the 10-90 band: %.0f%% of %d" % (100 * cov[0] / cov[1], cov[1]))
print("flat 12-month baseline error %.1f %%" % (100 * mean([abs(L(t) - ser[t + h]) / ser[t + h] for t, h in cases])))
print("CONSTANTS (all data):")
print(" level weight on last month w0=%s decay=%s seasonStrength=%s" % (w0, dec, ks), " medians", {k: round(v, 3) for k, v in medians(None).items()})
rr = ratios(None)
for k in sorted(rr): print(" ", k, "n=%d p10 %.2f p50 %.2f p90 %.2f" % (len(rr[k]), q(rr[k], .1), q(rr[k], .5), q(rr[k], .9)))
