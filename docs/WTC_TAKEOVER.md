# Where to charge today? (WTC) taken over into My car (status 2026-12-01)

WTC (`ThorstenGru/where-to-charge`, thorstengru.github.io/where-to-charge/) is being folded into **My car**. Gap analysis and decisions: owner's `C0_Luckenanalyse_WTC_vs_MyCar.md`.

## Done in My car
- Catalogue from manufacturer documents and open-ev-data only (`tools/vehicles/*.json`, `docs/TANK_SIZES.md`); typical profiles (no model); electric cars as a car type.
- Verdict with minimum gain and "close call" (`docs/CLOSE_CALL.md`); hold level and battery level; charge per kWh/km/cost/saving; yearly estimate; tomorrow's distance; round trip with one stop.
- Charging speed table (sockets 6 to 16 A, wallbox, public AC), fast charging 10 to 80 %, public list prices for Sweden, consumption log, municipality lookup (`web/kommun.json`: price area, energy tax zone, grid fee).
- Cheapest hours card also for electric cars; national petrol reference for Sweden from the EU Weekly Oil Bulletin plus the tax steps; reset to factory settings.
- Swedish station prices: `src/scrapers/_bensinpriser.py` reads bensinpriser.nu itself (permission in `docs/PERMISSIONS.md`), 95 only, one request at a time, stops on HTTP 429.

## Who sees what (2026-12-01, owner's decision)
- **My car** = the vehicle: type cards (petrol or diesel, hybrid without a plug, plug-in hybrid, electric; also on the start screen), model picker, tank, consumption, battery and range, the card currency fee, app settings.
- **Charge** (own tab, only for plug-in hybrids and electric cars, and while no type is chosen) = everything about charging: the answer, the electricity price and where you charge, your day (battery level, hold level, charges per week, tomorrow, round trip), results, price outlook, tariff and municipality, charging settings, speed tables, public prices, consumption log.
- A hybrid without a plug is its own type (`hev`): fuel prices, Trip and Route, no charging comparison.

## Moving the users (settings hand-over)
WTC (until it went private) showed a banner with a link `https://eurofuelprices.com/#wtc=<base64url JSON>` (car, edited values, home price when typed, distances, log, area, municipality). The data stays in the address fragment, so it never reaches a server. My car shows an "Import" card and applies nothing before the tap (`mcWtc` in `web/index.html`, tested in `tools/test_mycar_summary.js`).

## Switching WTC off (done 2026-12-01 at the owner's request)
1. WTC got the My car tab "Charge" (own tab in the bar: the daily answer, your day, tomorrow and trip, speeds, log). Docs, tools, tests and the weekly price watch moved here (`docs/wtc/`, `tools/wtc/`, `.github/workflows/price-watch.yml`).
2. The old page `thorstengru.github.io/where-to-charge/` was replaced by a redirect to `https://eurofuelprices.com/` that carries the visitor's saved settings in the address fragment (My car asks before importing).
3. The repository `ThorstenGru/where-to-charge` was made private and archived. GitHub Pages does not serve a private repository on the free plan, so the old URL stops answering after that; the redirect only lived for the moment between steps 2 and 3. To bring the old URL back: unarchive, make it public again.
4. `wo-laden-heute-v1` stays on user devices (no cleanup needed).

## Not taken over, on purpose
- WTC's own calculation core (`calc`, `advice`): My car has its own tested model; WTC's about 100 browser checks stay in its repository.
- Live charger status and routing: neither project has them.
