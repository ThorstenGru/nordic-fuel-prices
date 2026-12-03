# Remaining items and how to fix them (2026-12-03)

State: all frontend bugs found in the test loop (A1 to A15, F1 to F14) are fixed, pushed and checked on the live site. This list is what is left. "Me" = something I can do in code without asking; "You" = needs your decision or an outward-facing change (Cloudflare, Worker deploy, data source, content).

## A. Found in the last run, needs you (outward-facing)

| # | Item | What I saw | Suggested fix | Who |
|---|---|---|---|---|
| 1 | Open-data CSV is stale on Cloudflare | `/open-data/national-averages.csv` is served from the Cloudflare cache with Age 40,600 s (11 h) although origin says max-age 14,400 s, and it has no Romania rows; the JSON next to it is fresh (08:55 today). All other URLs I checked are fresh (`cf-cache-status: DYNAMIC`). Anyone reusing the CSV gets old prices. | Purge the cache for `/open-data/*` once, then add a Cache Rule for `/open-data/*`: Edge TTL 10 minutes (or "respect origin"). Check that no rule is set to "Cache Everything" with a long Edge TTL. | You (Cloudflare) |
| 2 | "Nearby facilities" never loads | The popup shows "Could not load facilities". `/api/fac` answers 502 `upstream`: the public Overpass mirrors do not answer (two of three timed out in a direct test). | Edit `OVERPASS` in `worker/route/index.mjs`: remove dead mirrors, add a working one, raise the per-mirror timeout from 7 s to 10 s, redeploy the Worker. Optional: store the last good answer per cell for 30 days and serve it when all mirrors fail. | You (Worker deploy) |

## B. Data and pipeline

| # | Item | Detail | Suggested fix | Who |
|---|---|---|---|---|
| 3 | Swedish 98 octane is empty | All 311 Swedish 98 prices (ANWB) fail the `octane_order` check (98 below 95), so the "98+" chip shows nothing. The map now explains this, but the data stays unusable. | In the pipeline, compare 98 with 95 from the same source and the same day only; or drop the ANWB 98 for SE if its 95 is the wrong grade; or find a Swedish 98 source. | You (pipeline) |
| 4 | Swedish place names lose letters | The town "Åre" is stored as "Are" (source writes it without the Å), so search finds "Are". | Add a small alias/normalisation table in the SE scraper (Are to Åre, and check Malmo, Goteborg-style cases), or restore diacritics from OSM place names. | You or me (scraper) |
| 5 | EV catalogue figures look optimistic | Tesla Model 3 RWD 57 kWh: 554 km range at 10.3 kWh/100 km (battery basis). | Check the vehicle catalogue source: range and consumption may be mixed between WLTP "wall" and "battery" basis, or from the 2024 Highland variant. Re-run the import and compare 10 popular models with the official WLTP sheets. | You (data) |
| 6 | Norway map fit is wide | Choosing Norway zooms out because the country bounds include far islands (Svalbard). | Use a mainland bounding box for Norway in the country-bounds table (`CB`), same for other countries with islands (France, Spain, Portugal, Denmark/Greenland). | Me, if you say go |

## C. Product decisions

| # | Item | Suggested fix | Who |
|---|---|---|---|
| 7 | "Report" needs a GitHub account (opens an issue) | Add a one-tap in-app report (wrong price / closed / other) posting to the Worker, rate-limited, stored in D1; show a "thanks" toast. | You (decision), then me |
| 8 | About, privacy and embed pages exist only in English | Translate privacy first (it is a legal text), then about and embed, at least into Swedish and German; serve at `/sv/…`, `/de/…` with `hreflang`. | You (content) |
| 9 | Footer "Sources" links to `admin.html` (internal dashboard, disallowed in robots.txt) | Point it to the public sources section on `about.html`, or rename the link "Data health". | Me, if you say go |
| 10 | Two clocks under one "Updated" label (country file time vs global time) | By design today. Show one clock (the oldest country in view) or label per country. | You (decision) |
| 11 | Start screen on desktop: blurred map plus a usable list behind it | Decide whether desktop skips the start screen. | You (decision) |

## D. Not tested (cannot be done from this environment)

| # | Area | Suggested step |
|---|---|---|
| 12 | Real phone with real GPS ("Use my location", near me, route from my location) | 10-minute test on an iPhone and an Android phone, in Safari and Chrome. |
| 13 | iOS-specific behaviour: Back button closing a sheet, sheet dragging by touch, Apple Maps and `geo:` links, install-to-home-screen, pull to refresh | Same session on the iPhone; I can give you a checklist. |
| 14 | Screen reader (VoiceOver, TalkBack) | One pass over map, list, station sheet, Route form. Known gap to fix first: the search field has only a placeholder as its name (add `aria-label`, small code change by me). |
| 15 | Third-party limits under load (Photon and Nominatim for route search, Open-Meteo for weather) | Watch for 429 answers in the first busy week; the code falls back from Photon to Nominatim but I have not stress-tested it. |
| 16 | An unreproduced blocked inline handler in the console (seen once early on) | Keep an eye on the console after releases; open a note if it returns. |

## E. Small things I can do on my own (low value, not done yet)

- `aria-label` on the search field (see 14).
- After a deploy, different Cloudflare nodes serve the old and the new `index.html` for a few minutes (I saw both hashes). Harmless because `app.js` is hash-versioned, but a "purge cache" step at the end of `deploy-web.yml` would make releases cleaner (needs a Cloudflare API token as a secret: your call).
- Fuzzy search returns odd matches for three single letters ("a b c"); could require a minimum of two letters per word.

## F. Checked and clean in this loop (for reference)

Station popup and sheet (desktop and 375 px), Share, Save, Report, navigation chooser, favourites across reloads, all fuel chips, Filter panel, search with accents and script payloads, Route (plain, ferry, via stop, weather), Trip and Border run, Charge and My car with a real electric model, dark mode, all 7 languages (every text key present), 17-country widget in 68 variants, open-data JSON, 82 town pages across 15 sitemaps, static pages at 375 px, manifest, icons, service worker, stress test across 9 countries.

## G. Resolution (2026-12-03, owner's decisions applied)

| # | Item | Result |
|---|---|---|
| 1 | Stale CSV | Fixed and verified live: the Worker now serves `/open-data/*` with a 10-minute cache; CSV matches JSON, Romania present. |
| 2 | Nearby facilities | Fixed by a browser-side fallback (Worker first, then the mirrors from the browser; Cloudflare CSP header rule "Frame protection" now lists the three mirrors). Worker itself is still blocked by the mirrors. The Worker's own calls fail: `overpass.openstreetmap.fr` answers 403 to the Worker's User-Agent, the other mirrors time out from Cloudflare. I did not change or spoof the User-Agent to get past the 403. Options: ask the mirror operator to allow the Worker, self-host Overpass, or call Overpass from the browser (needs the Cloudflare CSP header changed in the dashboard). |
| 3 | Swedish 98 octane | Left as is on purpose. The guard hides a source whose whole 98 slot is priced below the national 95 median, which is mislabelled data. Showing it would show wrong prices. Needs a real Swedish 98 source. |
| 4 | "Åre" stored as "Are" | Fixed in `src/scrapers/sweden.py` (`_restore_diacritics`): an ASCII-only city takes the accented spelling used elsewhere in the same file (checked on current data: Malmo 10 to 0, Åre 1 to 2). Live after the next scrape. |
| 5 | EV catalogue | Checked, no error: Tesla Model 3 RWD 57 kWh = 554 km (WLTP, 2024 model), 57/554 = 10.3 kWh/100 km, same basis as ID.3 (58/428 = 13.6). The figures are WLTP, so real-world range is lower. |
| 6 | Norway bounds | No change: the box (57.97 to 71.19 N) already excludes Svalbard; the zoom-out is just Norway's length. Spain's box includes the Canaries on purpose (it decides when data loads). |
| 7 | Report | Removed (button, function, whitelist entry). Action row now has 3 buttons. |
| 8 | About/privacy/embed | Stay English only. |
| 9 | Footer Sources | Now links to `about.html#sources`. |
| 10 | Two update clocks | One clock: the oldest country in view. |
| 11 | Desktop start screen | Skipped on desktop. |
| E | aria-label, fuzzy search | Done. Cache purge step: not done, needs a Cloudflare API token with Cache Purge permission stored as repo secret `CF_PURGE_TOKEN`; the wrangler login cannot purge. |
