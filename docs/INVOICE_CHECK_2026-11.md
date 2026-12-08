# Invoice check, November 2026 (SE4, one household)

Rates only; no names, numbers or consumption are kept here. All SEK, ex VAT unless "inc VAT". Billing month 2026-11-01 to 2026-11-30.

## Did the invoices add up?
Yes, both, to the öre (VAT 25 %, öresutjämning only).
- Retailer: spot x kWh + variable costs + fixed markup + monthly fee - the two discounts = net; VAT on net. Spot is quoted ex VAT.
- Grid: monthly fee pro rata by days + transfer x kWh + energy tax x kWh. The two per-kWh lines come out 0.09 and 0.13 kr above rate x displayed kWh because the grid operator bills the unrounded reading (1625.36 kWh, both lines fit it).

## Model vs invoice
| Part | App before | Invoice | Now |
|---|---|---|---|
| Spot month mean | pipeline 2.64041 | 2.64006 | (data source confirmed, diff 0.00035) |
| Retailer variable costs | 0.07 | 0.09458 | 0.09458 |
| Markup / discount | 0.06 / 0.06 | 0.06 / -0.06 | unchanged |
| Retail monthly fee | 39.20, waived to 2027-05-31 | 39.20, waived | unchanged |
| Transfer / energy tax | 0.2584 / 0.36 | 0.2584 / 0.36 | unchanged |
| Grid monthly fee | 656 | 668 (1-27 Nov), 510 (from 28 Nov) | 510 |

Marginal price per extra kWh inc VAT at the November spot: old model 4.161, invoice 4.191, new default 4.191.
The reason for the grid fee drop on 28 Nov is not on the invoice; confirm with the December invoice.

## Spot outlook (flat mean of the last 12 months) - first look; the follow-up with the changes made is in `OUTLOOK_2026-12.md`
The level for November was 0.97 against an actual 2.64 (-63 %, outside the +-40 % band). Backtest on SE4 2022-2026 (35 months at horizon 1, 195 forecasts at horizons 1-6): last 12 months 25.9 % / 30.0 % mean error; last month 23.4 % / 35.2 %; last 3 months 27.1 % / 34.0 %; 12 months blended with last month 22.6 % / 31.0 %. No simple rule is clearly better, and every one of them under-predicts November by over 50 %, so the method stays and the band is the honest part. Revisit when more winter months exist.

## External (public) charging default
When no price is given: 5.50 SEK/kWh (`RT_AC_DEF`, `EV_PUB`, input placeholder). Was 3.50 (public AC) and 5.80 (public fast charge).
