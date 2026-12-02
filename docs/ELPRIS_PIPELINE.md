# Electricity price pipeline (`src/elpris.py` -> `data/elpris.json`)

Source choice and licensing: see `ELPRIS_SOURCES_2026-11-06.md`.
**Since 2026-12-02 the source is ENTSO-E directly** (secret `ENTSOE_TOKEN`), converted EUR to SEK with the ECB rate of the previous publication day (`entsoe.make_rate`; ECB `eurofxref-hist-90d.xml`).
Checked against the old source over 232 SE1-SE4 months 2022-2026: mean difference 0.09 %, worst 0.5 %. elprisetjustnu.se stays as the fallback per area (no token, no ECB rates, or ENTSO-E has no today).
The published `source` field says which one was used. DK, NO, FI, DE-LU and 25 more zones: `ENTSO-E zones` below.
DK (Energi Data Service), NO, FI and DE-LU are not implemented (rate limits / licence or token unresolved).

## Run
- CI: step "Electricity prices" in `.github/workflows/scrape.yml`, after the scrapers, `continue-on-error: true`. Runs on every
  scrape run (about every 15 min): 8 small requests (today + tomorrow x 4 areas) plus any missing days of the current/previous month.
- Local: `PYTHONIOENCODING=utf-8 python src/elpris.py`
- One-off seed from ENTSO-E (needs `ENTSOE_TOKEN`, about 5 minutes): `python src/elpris.py --backfill-entsoe [YYYY-MM-DD]`. Rewritten 2026-12-02 (months ENTSO-E covers completely are replaced, others kept). Old route via elprisetjustnu.se: `python src/elpris.py --backfill [YYYY-MM-DD]` writes
  `src/seed/elpris_monthly.json` (committed, about 7,000 requests, 4 parallel). Re-run only to extend history; past months are frozen.
  The seed already holds every complete month up to 2026-10 (checked 2026-11-07). It cannot be extended offline: once a month, run `python src/elpris.py --backfill 2022-01-01` (needs the network, about 7,000 requests) and commit the new `src/seed/elpris_monthly.json`.
  `fetch_prev` (last published file) treats a clean 404 on every Pages base as "none yet" and any other failure as "unknown" (the run keeps the old file instead of rebuilding from the seed).
- Tests: `cd src && python -m unittest tests.test_elpris` (offline; includes the Sep 2026 SE4 invoice check, tolerance 0.002).

## State and failure handling
`data/*.json` is gitignored and `data/` is rebuilt on every CI run, so the previous run's state is read from the
published `elpris.json` (same mechanism as `meta.json`: `resolve_pages_base`, local `data/elpris.json` wins if present).
- No tomorrow file yet (404, before about 13:00 CET): `tomorrow` is `null`. 404s are never cached.
- Today's file missing or invalid for an area: that area keeps its last good block. All areas failing: previous file is republished unchanged.
  Nothing previous and nothing fetched: no file is written (never publish empty).
- Day files are validated: at least 20 rows, SEK/kWh within -5..50.
- Today in Sweden is computed without tzdata (EU DST rule), because Windows has no tz database.
- The `updated` timestamp is of the last successful refresh; the UI should compare `today.date` with the local date to detect staleness.

## Format (`schema: 1`, prices SEK/kWh ex VAT)
```
{"schema":1,"updated":"2026-11-06T13:35:00Z","source":"elprisetjustnu.se (ENTSO-E)",
 "areas":{"SE4":{
   "slot_min":60,
   "today":{"date":"2026-11-06","sek":[24 hourly means; 23/25 on DST days]},
   "tomorrow":{"date":"2026-11-07","sek":[...]} | null,
   "monthly":{"2022":[12 means or null],...,"2026":[... current month partial]},
   "partial":{"month":"2026-11","days":6} | null,
   "days":{"YYYY-MM-DD":[mean,rows],...}   // state only: previous + current month, UI can ignore
 }}}
```
- Hourly values are the mean of the 15-minute rows of each local clock hour (source is 15-min since 2025-10-01).
- `monthly` = equal weight per price row (matches the retailer Medelspotpris within 0.001). The current month is partial (see `partial`).
- No `seasonal` block any more (removed 2026-12-01). Backtest on SE4 2024-26: the same calendar month of past years was off by 74 % on average, the mean of the last 12 complete months by 25-38 % at 1-6 months ahead. The page computes that level from `monthly` (`elLevel` in `web/index.html`) and widens the band with the horizon (+-40 % now, +-64 % at 6 months).
- Months-ahead estimate for the home tariff = `(level + variable) * 1.25 + fixed part`, with `level` = mean of the last 12 complete months and the band as above.

## Attribution
"Elpriser: ENTSO-E Transparency Platform" (Elpriset just nu.se only while the fallback is used). The browser reads only the same-origin `elpris.json`, so no CSP change for this file.

## ENTSO-E zones (`src/entsoe.py` -> `data/elpris_eu.json`)
Everything except Sweden, same block format, prices EUR/kWh ex VAT (`"unit":"EUR/kWh"`; key inside today/tomorrow is still `sek`).
Needs secret `ENTSOE_TOKEN` (ticket #9481974 requested 2026-12-01); without it the step is a no-op. After the token arrives: run
`python src/entsoe.py --backfill` once, commit `src/seed/entsoe_monthly.json`, check the run log for failed zones (EIC codes were written from memory).
The web UI does not read this file yet (its tariff model is SEK/Sweden only).
