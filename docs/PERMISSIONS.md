# Source permissions (status 2026-12-01)

Status of the right to reuse each source. "Granted" is the EuroFuelPrices owner's statement of 2026-11-07. Details of licences are in `LICENCE_OUTREACH.md`, `REGULATORY_REPORTING.md` and the per-source docstrings.

| Source | Country | Status | Note |
|---|---|---|---|
| hintatutka.net | FI | **Granted** by the site owner (2026-11-07) | Keep the attribution "Hintatutka.net". Code: `src/sources/fi_hintatutka.py` |
| ANWB POI API (unofficial feed) | many, fallback | **Granted** (2026-11-07) | Still unofficial and undocumented; can change without notice. Code: `src/scrapers/_anwb.py` |
| peco-online.ro | RO | Not asked | Default Romanian source. Answers 403 from some networks |
| monitorulpreturilor.info | RO | **Pending / not asked** | Used only with `ROMANIA_SOURCE=official\|both`, see `ROMANIA_SETUP.md` |
| MIMIT (osservaprezzi) | IT | Not asked | Official open dataset; reuse terms not confirmed in writing |
| fuel-prices.eu | IT (fallback; other markets possible) | **Granted in writing (owner holds the reply, 2026-11-11)** | Station API `/live/api.php?action=stations`, max 100 per call; credit "Data: fuel-prices.eu, CC BY 4.0" with link next to the data; station data keep the source licence (IODL 2.0 for IT); User-Agent names us; one crawl a day, ~1.5 req/s |
| Tankerkoenig free API | DE | Pending | Free API terms limit use (1 request per minute, 25 km); test mode only. Commercial API unsigned, see `TANKERKOENIG_SETUP.md` |
| bensinpriser.nu (direct, not via henrikhjelm.se) | SE | **OK to scrape the site and pull its API, owner's statement 2026-12-01 (owner holds the reply)** | The old henrikhjelm.se proxy ended 2026-11 (its author stopped it, README says the source no longer allows retrieval). Scope, attribution wording and API access still to be filed here. robots.txt carries Content-Signal reservations; user agent: Cloudflare blocks a self-declared bot UA (403 since 2026-12-20), so the owner allowed us to identify as a browser (statement relayed by the project owner 2026-12-21; the owner holds the reply). Still one request at a time, stop on 429, no other bypassing of blocks |
| bensinpriskollen.se (Hojjo Sverige AB) | SE | **OK to scrape the site and pull its API, owner's statement 2026-12-01 (owner holds the reply)** | robots.txt disallows /api/ for crawlers, so the permission is what allows it. Scope, attribution and API access to be filed here. Data is thin (about 67 reports a week) |
| EU Weekly Oil Bulletin | EU (SE reference price) | Open | The workbook states reproduction is authorised with the source named; code `tools/wob_history.py`; used as the national reference price for Sweden in My car (2026-12-01) |
| NOBIL (Enova) | SE, NO (this key; the API accepts only SWE and NOR) | **Consent for unlimited use of the free version (owner, 2026-11-13; owner holds it)** | CC BY 4.0, credit "NOBIL by Enova". API terms (doc v3): key for internal use, data processed/cached by our own pipeline before it reaches users, never the key or the API in `web/`. Code: `src/chargers.py` |
| ChargeFinder (chargefinder.com) | SE, NO, DK, IS, BE, DE, FR, GB, IE, NL (station pages per its sitemap) | **Granted in writing, unlimited, scrapers and the site's built-in API key (owner holds the reply, quoted 2026-11-13)** | Their wording: "Charge Finder hereby consent to build scrapers to get data (unlimited) from our page, using the build in in our website api key to connect to our datastores. In short use the app's endpoints or key. Take the way you see fit." Still: honest User-Agent, polite rate, credit "ChargeFinder", keep the key out of the repo (GitHub secret), contact info@chargefinder.com. Terms of use (2024-01-10) forbid scraping without agreement: this reply is the agreement |
| fuel-prices.eu | GR (locations) | Open | CC BY 4.0, no key |
| fuelGR-scraper | GR | Removed 2026-11-07 | No licence; code deleted |
| data.economie.gouv.fr | FR | Official / open | Licence Ouverte 2.0, attribution |
| Other official government feeds (ES, PT, AT, SI, HR, LU, ...) | | Official / open | Per-country terms in `REGULATORY_REPORTING.md`; not individually confirmed in writing |
| OpenStreetMap (Overpass) | locations | Open | ODbL, attribution |
| FPS Economy / Statbel "official rate for petroleum products" (open data CSV) | BE | Belgian open data, public CSV, robots.txt allows; attribution "FPS Economy / Statbel" | Belgian legal maximum pump prices, 1 request per run, honest user agent; used in `src/scrapers/belgium.py` (2026-12-21) |
