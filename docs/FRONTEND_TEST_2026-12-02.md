# Frontend test and usability list, 2026-12-02

Live site https://eurofuelprices.com, in-app browser (Claude in Chrome was not connected), desktop 1024 px and phone 375x812. Code read: `web/app.js`. Nothing was changed in the repo except this file.
Severity: H = user is blocked or misled, M = confusing or wrong, L = polish.

## Issues, with the possible fix

| ID | Sev | Finding (what I saw) | Possible fix |
|---|---|---|---|
| F1 | M | Route tab: "Plan my fuel stops" with empty From/To does nothing, no message (`rtGo`, `app.js:9178` returns silently). It also counts a `route_planned` event before the check (line 9175). | Show the existing "enter a place" style message and focus the empty field; move `track()` below the check. |
| F2 | M | A station popup stays open after other actions. After planning Malmö to Hamburg the Costco popup was still on the map at y = -328 px (half off-screen). It also stays open when switching Route, Trip, Charge and My car. | Close the popup in `goTab()` and at the start of `rtDraw()`. |
| F3 | M | Poll card "What do you mainly use this app for?" and its five answers are hard-coded English (`app.js:226`). It stays English in DE, SV, FR, ES, IT, NL. | Move the strings into the i18n table. |
| F4 | M | "Cheapest in view" and the top list entry for Sweden is "Costco (medlemskap krävs)", a members-only store, 16.89 SEK, community-reported, 22 h old. A price most people cannot use is the headline. | Exclude members-only stations from the headline and "cheapest" ranking (or add a "members only" badge and rank them after open stations). Needs a flag in the data (name contains "medlemskap" today). |
| F5 | M | Stale-looking freshness: "Updated 19 min ago" right after load, "Updated 3 h ago" a few minutes later in the same session. Two different timestamps (global meta vs the country file) are shown under one label. | Use one clock for the "Updated" line (oldest country file in view), or label it per country. |
| F6 | L | List note "Only 53 % of the 4088 stations here have a price listed" says "here" but 4088 is the whole country while the list shows the 78 stations in view. | Say "in Sweden", or count the stations in view. |
| F7 | L | Station name and subtitle repeat the place: "Costco ... · Arlöv: Vassvägen 27, Malmö" with "Malmö · bensinpriser.nu" below, and the popup shows "Malmö" twice. | De-duplicate city in the title builder when it is already in the address string. |
| F8 | L | Browser Back leaves the site from any open tab or sheet (history length stays 1 and the hash never changes). Known open item from 2026-10-08. | `history.pushState` on sheet open, close the sheet on `popstate`. Needs a real-phone test. |
| F9 | L | Language buttons: "NL" is 398 px wide, the other six are 61 px (it wraps to its own full-width row). | Use a grid with equal columns, or `flex: 0 0 auto` on the last item. |
| F10 | L | Small tap targets on phone: "In view" sort 78x32, "Updated" 120x26, "Not now" 51x32, "Set your car in My car" link 24 px high. Rest are 40-46 px. | Add padding or `min-height: 40px`. |
| F11 | L | Country view on phone: price labels overlap each other and the map controls (Sweden, Denmark) and some are clipped at the edge. | Collision-aware label hiding at low zoom, or show only the quintile dot below a zoom level. |
| F12 | L | `about.html`, `privacy.html`, `embed.html` exist in English only while the app has 7 languages. Public footer "Sources" opens `admin.html` ("Data Health Dashboard", no description, no h1, `Disallow` in robots.txt). | Rename the link to "Data sources" or point it to a public page; translate privacy at least into SV and DE. |
| F13 | L | `#ns-go` (the Go button in the near-me search) has no text and no `aria-label`, width 0 at the time of testing. | Add `aria-label`; confirm it is intentionally hidden. |
| F14 | L | The route line is hard to see on the map because price tags cover it (Malmö to Hamburg, route path exists, colour #0B8F6E). | Hide tags that are more than ~1 km from the route while a route is shown, or draw the line with a white casing and put it above the tags. |
| F15 | L | The 26 % of the screen to the right of the start screen on desktop is a blurred map, while the left list is already usable behind the overlay, so there are two competing entry points. | Decision, not a bug. |

## What worked (no issue found)

- Page load, 70 requests, all 200. Console: no JS error, no unhandled rejection in any tab. The single 404 in the console was my own probe URL.
- All 10 links on the home page and every internal link on about, privacy, admin, embed and widget return 200. External links not fetched (CORS), only their form checked: all `target="_blank"` links have `noopener`.
- `robots.txt`, `sitemap.xml`, `sitemap-seo.xml`, `manifest.json`, `sw.js`, `llms.txt`, icons, `og-image.png`: all 200. 404 page works.
- Start screen, search autocomplete (Malmö: place, stations, address), tabs List, Route, Trip, Charge, My car, Filter all open. Station card to popup to "Go" gives the navigation chooser (Google, Waze, HERE, Copy address, remember choice, Cancel).
- "Use my location" with permission denied shows a clear in-list message, no alert.
- Route Malmö to Hamburg: 4 h 41 min, fuel plan, total with fares, details fold. No error.
- Language switch EN, DE, SV, FR, ES, IT, NL: no error; only F3 is untranslated. No horizontal overflow at 375 px. Font size in inputs is 16 px (no iOS zoom).
- Country list has 45 entries, each with data (IL 1,253, GL 43, TR 5,858).

## Not tested (be aware)

- Real phone, real GPS ("Use my location" granted), Apple Maps/geo link on iOS.
- Favourites (Saved) persistence across reloads, share links `?s=`, report button, install helper, pull-to-refresh.
- Start screen car-type picks (Petrol, Hybrid, Plug-in, Electric) and tank buttons, the My car form with a real model, Charge flow, Trip "Border run".
- Dark theme visually, other 5 languages visually (only strings), tablet width, keyboard-only navigation and screen reader.
- Route with stops, ferry routes, long routes through countries that load slowly.

## Fix log (same day, each fix pushed and checked on the live site)

| ID | Result |
|---|---|
| F1 | Fixed: empty From/To shows "Address or place" and focuses the empty field; event counted only after the check. Verified live. |
| F2 | Fixed in code (`map.closePopup()` in `goTab` and `rtDraw`). Not verified live: I could not get a popup to open in the test browser. |
| F3 | Fixed: the survey card was built once and never re-rendered after a language change (the strings were translated). `setLang` now rebuilds it. Verified live. |
| F4 | Fixed: members-only shops (brand contains "medlemskap", "members only", ...) never win a cheapest headline (map card, near me, cheapest in view, route stops). Sweden now shows Circle K 17.65. Verified live. |
| F5 | By design (country file time when a country is in view, global time otherwise). Not changed. |
| F6 | Fixed: the coverage note now starts with the country name. Verified live. |
| F7 | Not a frontend issue: the station name comes from the source and already contains the address and city. |
| F8 | Fixed: on phones Back closes an open sheet instead of leaving the site (one history entry while a sheet is open). Verified live with history checks; not tried on a real phone. |
| F9, F10 | Fixed: equal-width language grid, tap targets 40 px. Verified live. |
| F11, F14 | Not changed (design work: label collisions at country zoom, route line under price tags). |
| F12 | Privacy page already names Photon, Open-Meteo, Valhalla, OSRM; now also names Open-Meteo for route weather. English only still. |
| F13 | Not a bug: `#ns-go` is filled when "near me" results exist. |

Found and fixed during the loop:
- **A1 (found in console):** route weather called `api.met.no`, which our CSP blocks, on every route with "Terrain and weather" on. Weather silently never worked. Now one batched Open-Meteo request (already allowed and listed). Verified live: 4 weather points, temperature and wind effect shown, no CSP errors. UI texts (7 languages) and privacy page updated.
- **A2:** "Lund" resolved to a hamlet far north (Malmo to Lund became a 10 h route). Town suggestions averaged the positions of all same-named towns (mean landed mid-Sweden); now the median, and route geocoding uses our own town list first for an exact town name. Verified live: Malmo to Lund 29 min. Test added.
- **A3:** the favourite star had no pressed state for screen readers; country rows (Trip tab) and "Load more" were `div`s you could not reach by keyboard. Fixed and verified.
- **A4:** a shared link to a missing station showed an unexplained default map; now a message.
- **A5:** `navigator.vibrate` before the first tap logged a Chrome error; guarded.

Checked and clean: JS errors in all tabs and 7 languages, horizontal overflow and clipped text in 7 languages at 375 px, colour contrast light and dark (5 tabs), `NaN/undefined` strings in all tabs and languages, 45 SEO pages of 8,301 (title, h1, canonical, 80 internal links all 200), widget, text search with script payloads (escaped).
Not reproduced: one CSP-blocked inline event handler in the console from an earlier page load (no inline handlers in our templates except `admin.html`, which allows them).

## Design round (2026-12-03)

| ID | Result |
|---|---|
| F11 | Fixed: `declutter()` also treats the map buttons, the "cheapest" card, chips, tab bar and the screen edge as obstacles, so tags are hidden instead of sitting under controls or cut off. Verified live at 375 px: 15 tags visible, 0 overlapping. |
| F14 | Fixed: route line, white casing and route pins live in their own map pane (z 605) above the price tags. Verified live (Malmö to Hamburg): line fully visible. |
| A6 | Fixed (found in the desktop design pass): on first load the station list could stay on "No stations match" although 4,088 stations were loaded. `loadCC` called `onNewData()` while the country was still in `loading`, so the "loading done, rebuild the list" test never passed for any country over 2,000 stations. The country now leaves `loading` first. Verified live: list shows 41 cards on load. |
| A7 | Fixed: an electric car with a model picked was told "Still missing: petrol use". That field is the comparable petrol car the electric car is measured against; the message now says so (7 languages). Verified live. Dark mode checked visually on Route, Trip, Charge and My car: no problems. Not fixed: the catalogue gives a Tesla Model 3 RWD 57 kWh a 554 km range at 10.3 kWh/100 km (battery basis), which looks optimistic; I cannot check the source data. |
| A8 | Fixed: Border run's default "drive to" country came from overlapping bounding boxes, so Sweden defaulted to Lithuania (no land border). A land-border table is now used first (Sweden now defaults to Denmark, then the cheapest of its real neighbours); users with a saved choice are unaffected. Verified live. |
| Checked clean | Favourites (add, reload, persist, remove), Border run (no errors), ferry route Göteborg to Frederikshavn (ferry flagged), plain route Stockholm to Malmö (618 km), route with a via stop (755 km). |
| A9 | Fixed: the "98+" chip in Sweden showed 311 stations but an empty map and no explanation (every 98 price from ANWB is flagged implausible, "octane_order"). The list note now says so, in 7 languages, whenever a chosen fuel has stations but no trusted price. Verified live. Checked clean: all fuel chips (no errors), search with accents and odd input. Note for the data side: Swedish 98 prices are all rejected by the octane-order check, so the 98 chip is empty for Sweden. |
| A10 | Fixed: choosing a country in the Filter panel changed the list but left the map on the old country (nothing visible changed on the map). `setCountry` now fits the map to the country, as the Trip tab already did. Verified live. Checked clean: fuel select, colour-by toggle, country list (DE 14,926, IL 1,253 stations), reset. Known: Norway's bounds include far islands, so the fitted view is wide. |
| F2 | Now verified live: the station popup closes when another tab opens. |
| Checked clean | Station popup (desktop): Share copies "price line + ?s= link" and shows "Link copied"; Save toggles; Report opens a prefilled GitHub issue; navigation chooser; no JS errors. |
| Open (not frontend) | "Nearby facilities" fails in the popup: `/api/fac` answers 502 `upstream` because the public Overpass mirrors do not answer (two of three timed out in a direct test). The UI handles it (message plus "Try again"). Nothing to change in the code; check again later or consider another mirror (Worker change = outward-facing, not done). |
| Design note | "Report" requires a GitHub account (opens an issue). Most drivers have none; a one-tap in-app report (the Worker already counts poll answers) would be a larger change, left for you to decide. |
| Checked clean | Phone (375 px) station sheet: no overflow, all states reachable. Stress test: flew DE, FR, ES, IT, PL, GB, TR, NO, SE at zoom 7 in one session: no JS errors, no failed country loads, at most 6 countries in memory (eviction works), marker render 17 to 268 ms, heap 105 to 119 MB. |
| A11 | Fixed (phone, 375 px scan of 6 panels): country rows in Trip were 26 px high (now 38), the source-grade badge on every station card was 17 px high (hit area extended, look unchanged), language and theme buttons showed the chosen option only by colour (now `aria-pressed`). Verified live. No horizontal overflow in any panel. Not a bug: Route's "hide unknown" checkbox is 20 px but sits in a tappable label; the search field has only a placeholder as its name. |
| A12 | Fixed: 17 German texts (route share link, car register notes) and the Italian and Dutch "shared station not found" message were missing and showed English; all 7 languages now have every key. Verified live. |
| A13 | Fixed: the two search fields had `outline:none` and no replacement, so keyboard users could not see focus; a focus ring now shows on their wrappers. The admin page had no `h1`; it has one now. |
| A14 | Fixed: about, privacy and admin pages logged a console error ("frame-ancestors is ignored in a meta tag"); the directive is removed from the meta tags (the real header still sends `X-Frame-Options: SAMEORIGIN`). |
| A15 | Fixed (owner approved): the analytics beacon was blocked on `embed.html` only (its meta CSP lacked `static.cloudflareinsights.com`); my first note wrongly named about, privacy and admin, which already allowed it. Host added to script-src and connect-src; verified live: the beacon loads and reports. |
| Checked clean | Static pages at 375 px (no overflow, all images load, one h1 each except the widget), manifest and icons (all 200), service worker (HTML network-first), all 7 languages on the station sheet (no undefined/NaN). |
| Checked clean | 82 town pages sampled across all 15 SEO sitemaps: all 200, one h1, canonical correct, no noindex, no duplicate titles, no broken values. |
| Checked clean | Widget: 17 countries x 2 fuels x 2 themes (68 variants) render, no overflow. Open-data JSON valid. Finding: the CSV copy is served stale by Cloudflare (11 h old, no Romania), see docs/REMAINING_2026-12-03.md item 1. |

## One recommendation (2026-12-23)

Austria, Germany, France, Portugal and Italy: the List sheet opens with one station (or "stay close") for the position, the town typed on the start screen, or a link `/?at=lat,lon&n=Town&f=DIESEL`. Official prices only (`recOfficial`, `recPick` in `web/app.js`; same rule in `tools/fb_local.py`, change both). Share on Facebook never carries the user position. Other countries keep the old card.
