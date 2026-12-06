# Charger pipeline: data/ev_<cc>.json (2026-11-07, changed 2026-11-13)

**Change 2026-11-13 (owner decision): Open Charge Map is dropped** (old data, operator names missing). SE and NO now come from NOBIL only (official Nordic register, CC BY 4.0, key `NOBIL_API_KEY`, one datadump call per country: SE about 7.9k stations before dedupe, NO about 2.8k; the free key answers only SWE and NOR). **DK and DE are frozen**: their last Open Charge Map files are re-published unchanged (`REPUBLISH_ONLY` in `src/chargers.py`) until ChargeFinder replaces them. **ChargeFinder (chargefinder.com) now feeds DK, DE, NL, BE, IE and IS** (first live files 2026-11-14: DK 9.1k, DE 46.7k stations; local test crawls NL 69k (4.2 MB, 1.1 MB gzipped, loaded only when the map or route reaches NL), BE 27k, IE 944, IS 372; FR 35.9k (2.5 MB) and GB 26k (1.7 MB) added too; at most 2 countries are crawled per scrape run so the chain is never held up) (`src/chargefinder.py`, written consent in PERMISSIONS.md: scrapers, unlimited, use the app's endpoints and key). Their website reads `GET api.chargefinder.com/stations/<geohash7 NE>-<geohash7 SW>?exact=1`, answered AES-GCM encrypted with the app key; the key is the GitHub secret `CHARGEFINDER_KEY` (never in the repo or in output; the run refuses a file that contains it). The crawl tiles the country in 0.5 x 0.8 degree boxes and splits a box in four when an answer has 380 or more stations; 2 requests at a time, 0.5 s pause, honest User-Agent, stops at once on HTTP 403/429 or when many answers do not match their box (one that does not is an empty sea box and is skipped). Weekly (file older than 6 days), runs after `chargers.py` in the scrape workflow, never fails the run; a failed or refused try keeps the last good file and stamps `attempted`. First DK test: 9,056 stations after dedupe (Open Charge Map had about 1.5k), with operator names. Only static fields are used (position, operator, Type 2 count, kW, free/card flags). These countries stay in `REPUBLISH_ONLY` of `chargers.py` as the re-publisher: `chargers.py` copies the published file, ChargeFinder then replaces it when due. The sections below still describe the old Open Charge Map design where they mention it.

Backend for the "Chargers + typical prices" feature (Type 2 AC, Santa Fe PHEV). Design and measurements: `CHARGER_DATA_DESIGN_2026-11-07.md`. Code: `src/chargers.py`, tests `src/tests/test_chargers.py` (no network). No web/ code is touched by this step.

## What it does

- Countries: SE, NO, DK, DE. One OCM call per country (`connectiontypeid=25,1036`, compact, `maxresults=100000`, header `X-API-Key`), 1.5 s apart, plus one `referencedata` call per run for operator names and licence text.
- Filter, in order: keep Type 2 connectors (25, 1036) not marked not operational/planned/removed; drop private usage (2, 3, 6); drop station status 100/150/200/210; drop provider 26 (Oplaadpalen.nl, NonCommercial); dedupe within 30 m (richer record wins, points = max, never the sum).
- Optional NOBIL merge for SE/NO (see below). Stations outside the country box are dropped and counted.
- Cadence: no scheduler. The step runs on every scrape run but is cheap: it re-publishes the previous file (local `data/ev_<cc>.json`, else the live site) and calls the APIs only when `generated` is more than 6 days old. `FORCE_REFRESH=1` (the workflow "force" input) or `--force` overrides.
- Last-good retention: a refresh that fails or is refused keeps the previous file and stamps `attempted` with today's date, so a persistent failure retries once a day, not every 15 minutes. A second workflow step curls the live file back if the run produced none.
- Refused (previous file kept): no usable answer; count outside the band (SE 2000-12000, NO 1500-4000, DK 1000-4000, DE 10000-40000); fewer than 80% of the previous count; more than 2% of stations outside the country box; any key string present in the output; NOBIL configured but unusable (fewer than 500 stations).
- Nothing prints a URL or an exception text (both can contain a key). Tests assert the key is absent from the file.

## Schema (v1)

```
{"v":1,"cc":"SE","generated":"2026-11-07","source":"ocm"|"ocm+nobil",
 "sources":["OCM","NOBIL"],                       // providers present in the file (short names, for the UI)
 "attribution":["Open Charge Map contributors ... (CC BY 4.0 unless stated)","NOBIL (NOBIL by Enova ... CC BY 4.0)", ...],
 "medVerified":2024, "n":3185, "dropped_outside_box":0,
 "ops":["Circle K","E.ON Drive", ...],           // operator display names, index 1..n, 0 = unknown
 "s":[[lat5,lon5,opIdx,kW,points,flags,verifiedYY,"title"], ...],
 "notes":[[stationIdx,"cost text, cut to 80 chars"], ...],
 "attempted":"2026-11-14"}                        // only present after a refused refresh
```

kW = max Type 2 kW rounded (0 unknown). Flags (bitmask): 1 free (source text says free and holds no other number), 2 membership/charging card needed, 4 notice required, 8 pay at location, 16 parking-fee text hint (weak), 32 cost note in `notes` (verbatim, unverified), 64 only tethered Type 2 (own cable not needed), 128 NOBIL says parking fee. `verifiedYY` is the two-digit year of the last verification (OCM) or update (NOBIL): show "verified 2024", never "available". The client computes staleness from `generated` (older than 21 days: "not updated since <date>").

No OCM id, no NOBIL id or `International_id`, no raw NOBIL attribute and no key is written. Operator names go through a small alias table (`ALIAS` in `chargers.py`, for example "Incharge (SE)" and "Vattenfall InCharge" both become "Vattenfall InCharge") so the later price table has one key space; extend it when the price table is written.

## Sizes (live run 2026-11-07, OCM only)

| | Stations | Raw | gzip -9 | Notes |
|---|---|---|---|---|
| SE | 3,185 | 179 KB | 64 KB | 69 cost notes |
| NO | 2,197 | 127 KB | 46 KB | 3 provider-26 stations dropped |
| DK | 1,851 | 102 KB | 34 KB | 314 duplicates merged, 16 provider-26 dropped |
| DE | 16,753 | 954 KB | 324 KB | 2,257 duplicates merged, 297 provider-26 dropped |

Counts equal the design doc (SE 3,185 matches exactly). With NOBIL merged, SE/NO will differ (more stations, operators and parking flags).

## Run locally

```
set OCM_API_KEY=...            (never write it into a file or a log)
set NOBIL_API_KEY=...          (optional)
python src/chargers.py            # all four, only the ones older than 6 days
python src/chargers.py SE --force # one country now
```
Output goes to `data/ev_<cc>.json` (gitignored like the other data files). Tests: `cd src; python -m unittest tests.test_chargers -q`.

## Owner steps

1. `OCM_API_KEY` is already a GitHub secret. Nothing else is needed for the OCM-only files.
2. Optional, SE/NO only: request a NOBIL key (https://info.nobil.no/api, see `NOBIL_TEST_2026-11-06.md` section 3), add it as secret `NOBIL_API_KEY`. Without the secret the job runs OCM-only and says nothing. Before the first NOBIL-derived publish, write to NOBIL about republishing a derived file (their API terms: internal use, data must be processed or cached by an intermediate service; this job is that service and publishes only the reduced tuples).
3. First deploy: the files appear after the first scrape run following the push (no previous file exists, so every country is due). To force a later refresh run the workflow with "force".

## Not verified

- The NOBIL parsing follows the v3 documentation and has never seen a live response (no key). Unverified assumptions: `chargerstations[].csmd/attr.st/attr.conn` layout, connector value 32 = Type 2, `Position` as "(lat,lon)", availability attribute 2 value 1 = public, parking-fee attribute 7 value 1 = yes, station-status attribute 21 text for closed stations, kW read from the capacity text, and the id used for matching (`id` or `International_id` digits against the digits of OCM `DataProvidersReference`). A wrong guess degrades to "no match" (position match within 30 m, then NOBIL-only stations), and an unreadable answer keeps the last good file. Check the first NOBIL run log lines (`NOBIL {...}`, `merge {...}`): `matched` near the OCM provider-19 count means the id guess is right.
- The workflow YAML was not executed; indentation was checked by eye only.
- OCM rate limits are unpublished; one call per country per week was well within what was observed (22 calls in the design and live runs, no 429).

## Fast chargers: `ev_dc_se.json`, `ev_dc_no.json` (added 2026-11-19)

Sister files made from the same NOBIL dump in the same refresh (no extra API call); `ev_<cc>.json` stays exactly version 1 for the main site. Rows: `[lat, lon, operator index (1-based into "ops"), kW, points, flags, year % 100, title, connector mask]`; mask bits 1 CCS, 2 CHAdeMO, 4 Tesla, 8 MCS (`"conn"` names them). Stations with CCS, CHAdeMO, Tesla or MCS connectors, public, cars only (medium/heavy trucks, hydrogen, biogas dropped), 30 m dedupe merging connector types and keeping the highest kW. kW is the rated power of the charger (NOBIL label such as "400 kW DC"), a ceiling, not what a car gets.

Probe 2026-11-19 (NOBIL SWE dump, counts only): 10,520 stations, all `Station_status` 1 (the dump holds active stations only); 2,437 with DC and no Type 2, 394 with both; 2,804 stations with CCS, 543 CHAdeMO. After filter and dedupe: 2,295 fast-charger stations (53 KB gz), 112 operators, every row has an operator. This is above the earlier estimate of 1,000 to 2,500 stations. Guards: sanity band 800 to 6,000 stations (SE), drop of more than 20 % refused, key never in the output; a failure never touches `ev_<cc>.json`. `scrape.yml` restores the last good file with the other ev files.

Known mapping problems of the Type 2 reducer that were found in the same research and are NOT fixed here: station attribute 21 is "real-time info" (Yes/No), not a status (the dump has only active stations anyway); payment attribute 19 is a connector attribute; open-24h (24) and fixed cable (25) are not mapped.

**Fast chargers for the ChargeFinder countries (2026-12-06):** `ev_dc_<cc>.json` for DK, DE, NL, BE, IE, IS, FR, GB comes from the same weekly crawl as `ev_<cc>.json` (`src/chargefinder.py`, `dc=True` reducer). ChargeFinder fields (probe run of `cf-probe.yml`, DK/DE/NL boxes): `plugCCS`, `plugChademo`, `plugTesla` are plug counts, mask bits 1/2/4; there is no MCS field, so bit 8 is never set here. `maxCapacity` is the station's highest rated kW, a ceiling. A station is kept when public with at least one such plug; `pts` is the sum of those plugs; same flags and 30 m dedupe as the Type 2 file. Guards: `DC_BAND` in `src/chargers.py` (wide first guesses), drop of more than 20 % refused, key never in the output, a refusal never touches `ev_<cc>.json`. A missing `ev_dc_<cc>.json` makes the country due, so the first files appear over the next scrape runs (2 countries per run); `scrape.yml` restores the published files before the crawl and keeps the last good ones afterwards.
