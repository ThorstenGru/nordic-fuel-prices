# Spot-price outlook and where to charge (2026-12-08)

Trigger: the 12-month level predicted 0.97 SEK/kWh for November 2026 (SE4), the invoice said 2.64. All figures below: SE4 monthly means, SEK/kWh ex VAT, 2022-2026. Reproduce with `tools/calibrate_outlook.py` and `tools/outlook_scorecard.py`.

## What was tested and what was kept
| Idea | Result | Decision |
|---|---|---|
| Seasonal shift of the centre (winter factor) | Leave-one-year-out error 32 % -> 43 % (worse; only 3 target years, unstable) | Rejected |
| Recency: pull the centre towards the latest month (0.5 next month, halving) | 31.9 % vs 32.4 % flat; clearer at 1 month (22.6 % vs 25.9 %) | Kept, small |
| Seasonal, upward-skewed band | Flat +-40 % covered 61 % of months; x0.55-2.6 (Nov-Feb) and x0.4-1.7 (other) cover about 90 % in-sample | Kept: this is the main fix |
| 4+ months ahead: range only, no point | Policy, not a statistic | Kept |
| Ei fixed-price offers (Elpriskollen monthly averages, 1 year, villa) as a market-implied forward | 36 origins 2022-12..2025-11: error 82 % vs 49 % for the trailing level (biased +0.52); from 2023-07: 29.5 % vs 29.8 % at best (markup tuned to 0.30), 38 % at 0.15 | **Rejected**, no gain |
| Free forward or EPAD prices | None usable: EEX display only, Nasdaq exited, Euronext/Nord Pool paid | None |
| Norwegian reservoir anomaly (NVE, free API) | Correlation with the next 3 months of SE4 price vs level: NO2 -0.42, NO1+NO2+NO5 -0.40, Norway total -0.01 (n=45, overlapping months, so the real sample is about 15) | Risk note only, never a number |

Right now NO2 is 31 points below the normal level for the week (47.9 % full, normal about 79 %). Weak evidence, so the app says "the high end is more likely" and nothing more.

## What changed in the app
- `elOutlook`: centre = 12-month level pulled towards the latest month; band seasonal and skewed upward; `far` flag from the 4th month (range shown, no point). The band edges are the 5 % and 95 % points of a two-piece lognormal (`elProb`), used for the chances below.
- Where to charge (step 4 and the answer card): home price = tariff x spot; external charging default 5.50 SEK/kWh; the price at which petrol costs the same per km (the break-even of the answer card). Per month: chance that home beats petrol, chance that home beats external. Green at least 80 %, amber 50-80 %, red under 50 %. If the home price typed into My car differs from what the tariff gives at today's spot by 10 % or more, the card says so (the numbers use the tariff).
- Charger posts with no published price show a cost at the 5.50 default, labelled as assumed, and are never ranked above posts with a real price.
- `src/hydro.py` -> `data/hydro.json` (NVE, free, no key, 12 h minimum between fetches, never fails a run).

## All served countries (2026-12-08, second round)
- **Band per price zone.** The Swedish band (x0.55-2.6 winter, x0.4-1.7 other) was tested on the 33 ENTSO-E zones of `elpris_eu.json` (60 months each, leave-one-year-out): 87 % of months inside overall, but only 66-78 % in SE1/2, NO3/4, FI, FR, ES, PT. A fit per zone alone is worse (68 %, too few samples). Kept: the Swedish band **widened, never narrowed, by the zone's own 5 %/95 % points** (`elBandFit`): 90 % inside overall, at least 79 % in every zone (IE has 23 months: Swedish band). Winter top reaches x4.5 in SE1/2 and x6.9 in NO4, which is how those zones really behaved.
- **Where to charge outside Sweden** (`whMkt`): home price = the price you entered in My car. Default: fixed, so each month is simply cheaper than the alternative or not (all or nothing). Tick "My home price follows the spot price" and it moves with the zone's spot price from the level you entered today (`own - spot x (1 + VAT)` is the fixed part; VAT table `VAT_CC`, standard rates, approximate). External charging: your own price, else 5.50 SEK converted at the ECB rate, labelled as an assumption. The petrol break-even comes from the answer card as before.
- **Same recency pull and current-month blend** now in every country (`elRowsOf`), not only Sweden.
- Hydro note stays Swedish SE3/SE4 only.

## Every value recalculates (2026-12-08)
Test on the live site: for 30 input changes (car, own prices, currencies, charging settings, tariff fields, area, fuel, country, currency mode, card fee) compare the panels right after the change with the panels after a forced full recalculation. 24 of 30 were already identical; **currency mode and country change left stale values** (charge cost, tariff, outlook, spot card). Fix: `evSync()` recalculates everything when country, currency mode, card fee, fuel, station data or loaded currencies change (called from `setCurMode`, `setCountry`, `setFuel`, data load, map move, geolocation). Zone selection and the spot file load now also recalculate everything (the advice reads them).

## ENTSO-E signals, tested 2026-12-08 (CI job `entsoe-probe.yml`, `tools/backtest_reservoir.py`)
| Signal | Coverage | Result | Decision |
|---|---|---|---|
| Reservoir filling (A72), weekly, 2021-2026 | SE1-4, NO1-5, FI, CH, AT, FR, ES, PT, IT-North all return 71 months | Anomaly against the same month of other years vs the price the 12-month level missed over the next 3 months (n=45 per zone, about 15 independent): pooled correlation between -0.56 and +0.48, **sign flips between years in almost every zone** (SE4: -0.45 pooled, but +0.79 in 2023 and -0.44, -0.10, -0.53 after; AT -0.56 pooled, 0.06 / 0.17 / -0.05 after 2023) | **Rejected as a number**; the Swedish and Norwegian risk note stays a note |
| Wind and solar forecast (A69) | All zones | Day-ahead only (next 1-2 days): nothing about months ahead; the day-ahead prices already contain it | Not usable here |
| Unavailability of generation (A77/A80) | SE3 8+2 notices, SE4 1+1, FI 3+7, FR 107 (A80 refused for FR) | Notices exist; history (to backtest) and parsing of unit capacity not done | Open, only worth it for SE3/SE4 nuclear and FI |
First probe run (all 33 zones) was cancelled after 20 minutes: the yearly reservoir requests are slow; the second run limited itself to hydro zones and finished in 4 minutes.

## Not done, and why
- Nuclear / generation outages (A77/A80) as a risk note for SE3/SE4/FI: needs unit-level parsing and a history to test against. Neighbour-zone prices: not tested.
- Swedish hydro balance: no free feed found.
- Any claim that the outlook is a forecast. It is a range from past months.

## Limits to keep in mind
Three years of history, one regime change inside it, overlapping months. The coverage figures in `OUTLOOK_SCORECARD.md` are in-sample. Re-run the scorecard each month and widen the band if actual months fall outside it.

## Narrower near band (2026-12-27)
Owner: the range is too wide. Finding: with one band for every lead time, 1 month ahead held 100 % of the months (SE4 and 14 neighbour zones, 2024-26) instead of 90 %.
Change: centre leans on the latest month with weight 0.7, x 0.7 per month after (was 0.5 / 0.5); `EL_NEAR` gives months 1-3 their own band; `typ` = the range about every other month fell in.
| Ahead (34 zones, 2024-26) | Inside, old | Inside, new | Median width / price, old | new |
|---|---|---|---|---|
| 1 | 99 % | 91 % | 1.54 | 0.86 |
| 2 | 97 % | 92 % | 1.50 | 1.12 |
| 3 | 94 % | 92 % | 1.48 | 1.28 |
SE4 alone 1 month ahead: 83 % (36 months or fewer), so the summer band was widened a little afterwards (x0.64-1.45). The `typ` range held 34-54 % in SE4 before it was widened a little too. Figures are in-sample. From month 4 nothing narrower held up (77-88 % inside already), so that band stays.

## Running month and contract type (2026-12-27)
- Running month (`elPart`): tomorrow's published price counts as known; the rest = half the mean of the last 7 known days, half the month-level estimate. SE4 daily prices 2024-02..2026-11: mean error of the final month mean 0.118 -> 0.094 SEK/kWh; with 3 days or fewer left 0.031 -> 0.017. Reads `days` in elpris.json / elpris_eu.json, so that block is no longer only pipeline state.
- `elpris.html` has a contract type. Default = one price per month (plain mean of the month's spot prices, as on the checked Nov 2026 invoice); hourly prices are shown only for hourly contracts.

## 7-day forecast test (2026-12-27): not used
SE4 hourly prices, forecasts made daily at about 13:00 for days 2-7, 687 days 2025-02..2026-12, models refitted every two months on earlier data only, weather = the forecasts as issued days before (Open-Meteo previous runs; Skåne, Denmark, north Germany). Mean price 95.8 öre ex VAT.

| Method | Mean error of a day's mean, öre/kWh | Days within 10 % |
|---|---|---|
| Same day last week | 43.8 | 13 % |
| Mean of the last 7 days | 38.5 | 16 % |
| Fundamental (simplified merit order) | 31.9 | 19 % |
| Gradient boosting | 33.8 | 17 % |
| Neural network | 36.0 | 14 % |
| Hybrid (fundamental + boosting) | 33.4 | 17 % |
| Average of the four models | 30.5 | 18 % |

Better than no model, but far too imprecise to publish as a price. It does pick cheap days: the model's cheapest day of the next 6 cost 64.5 on average against 95.8 for any day and 52.7 with perfect hindsight. That only helps hourly contracts. Limits: only 3 weather points, no neighbour prices, gas or CO2 (download limits), one test script, not in the repo.

## Rörligt pris and elstöd (2026-12-27)
- Medelspotpris = plain mean of the month's SE4 spot prices, checked on two invoices: Sep 2026 1.20202 vs 1.20102, Nov 2026 2.64006 vs 2.64041. The volume weighting is in "rörliga kostnader" (invoice footnote: volympåslag), which moved from 0.07 to 0.09458, so a coming month can be off by a few öre.
- Elstöd: SFS 2026:2236 (Oct SE4 7 öre; Nov SE3 35, SE4 114 öre; Dec mean above 150 öre; 90 %, cap 5 000 kWh). The regulation says "spotpriset på Nord Pool"; excluding VAT is our reading (the Oct and Nov rates only fit ex VAT means). Constants `ES_RATE` in `web/elpris.html`; review when 2027 rules exist.

## Contract comparison (2026-12-27)
`src/elavtal.py` -> `web/elavtal.json`, workflow `elavtal.yml` on the 1st and 15th. Source: the JSON behind Elpriskollen's own search page (Ei). It is undocumented, so it can change without notice; the script then fails and the old file stays, with its date on the page. Every offer must add up to the published price. Discounts are already spread over the first year by the source. Not in the list: suppliers with an open case at Ei, geographically limited and company contracts. Variable prices use the mean of the 12-month outlook with equal use every month.

## Past months and live meter (2026-12-27)
Past months: typed or pasted by the user (`efp_hist`), only on the device. The fixed-price comparison uses today's cheapest 1-year offer, not what was on sale then.
`web/elpris-live.html` reads a HomeWizard P1 meter over its local API v1 (`/api/v1/data`, answers with `Access-Control-Allow-Origin: *`). It is a separate page because it needs `connect-src http:`. Only private addresses are accepted. Readings of the day: one per 5 minutes while the page is open (`efp_p1day`). An https page calling an http home address: Chrome asks for permission, Safari may block it.

## Private page (27 Dec 2026)

`web/elpris.html` is now only a login page. The content is AES-256-GCM encrypted in `web/elpris-page.json` and `web/elpris-data.json`; the readable source, its test and the meter script are in the owner's private repo. Do not edit the encrypted files by hand. A change to the TF-PURE functions in `app.js` must be copied there (its build test checks this).
