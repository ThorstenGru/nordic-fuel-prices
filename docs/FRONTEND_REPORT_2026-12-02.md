# Frontend report 2026-12-02 (speed, safety, Lighthouse)

Live site https://eurofuelprices.com, Lighthouse 13.6 (headless Chrome), plus a browser-pane measurement and code read of `web/index.html`.
Reply with the option IDs you want (e.g. "S1, P1, P3a, A1").

## 1. Scores

| | Mobile (4x CPU slowdown, slow 4G) | Desktop |
|---|---|---|
| Performance | **46** | 85 |
| Accessibility | 93 | 93 |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |
| FCP / LCP | 2.5 s / **5.3 s** | 0.6 s / 0.6 s |
| Total blocking time | **3,040 ms** | 310 ms |
| Time to interactive | **8.3 s** | 1.9 s |
| CLS | 0 | 0 |
| Server response | 80 ms | 240 ms |

Reading: network is fine, **CPU is the bottleneck.** On a phone-class CPU the page spends 8.5 s on the main thread, 5.5 s of it evaluating JavaScript.
This matches your "95% phones" audience, so mobile is the number that matters. The earlier 1.56 s FCP was a fast desktop, not a phone.

Where the 5.7 s boot time goes (mobile):
- `index.html` inline script: 2.8 s (1.4 s pure scripting)
- `maplibre-gl-csp-5.6.1.js`: 2.7 s (2.4 s scripting)
- unattributed (workers, tile decode): 1.8 s
- `leaflet-maplibre-gl.js` bridge: 0.75 s

Weight: 3.4 MB transferred, but about 1.7 MB of that is map tiles and sprites from openfreemap (not ours to shrink).
Own code: HTML 263 KB, MapLibre 221 KB + 103 KB worker, `se.json` 154 KB.

## 2. Correction to my first answer

- I said "pick one map library". **That is wrong.** The app runs MapLibre GL *inside* Leaflet through the `leaflet-maplibre-gl` bridge. Dropping one is a map rewrite, not a cheap fix (see P3).
- I said one `target="_blank"` link might lack `noopener`. **All 6 have it** (`rel="me noopener"` on the Facebook link). No fix needed.
- Note: `web/index.html` currently has someone's uncommitted edits (68 insertions, 25 deletions) that are not mine. I changed nothing in the repo except this report.

## 3. Safety findings

| ID | Finding | Severity | Effort |
|---|---|---|---|
| S1 | CSP is only a meta tag. Cloudflare can send it as a real header (and add `frame-ancestors`, `upgrade-insecure-requests`). | Low-Med | Small |
| S2 | `'unsafe-inline'` for scripts (150 inline `onclick`, one big inline script). If unescaped data ever reached `innerHTML`, the CSP would not stop it. | Medium | Large |
| S3 | 79 `innerHTML` uses; I spot-checked, `esc()` and `escId()` look correct, one dynamic case (line 4524) interpolates `a.name` from a constant list, not user data. Not fully audited. | Low | Medium |
| S4 | Third parties see visitor IPs and typed queries: Nominatim, Photon (address search), OSRM, Valhalla (routes), open-meteo, Cloudflare beacon, openfreemap tiles. Check `privacy.html` names all of them. | Low (legal) | Small |
| S5 | `/api/fac` returns 403 to anonymous requests (good). No rate-limit or CORS review done on `/api/route` and `/api/poll`. | Unknown | Small |

Options:
- **S1a** Cloudflare Transform Rule: send the current CSP as a header (same policy as the meta tag). I need your go-ahead and access before I touch Cloudflare; this is outward-facing.
- **S1b** Same, plus remove `static.cloudflareinsights.com` from the allow-list if you stop using the beacon.
- **S2a** Replace the 150 `onclick` with one delegated listener (`data-act` attributes), keep the inline script but give it a nonce/hash. Strong gain, roughly a day of careful work and re-testing.
- **S2b** Leave as is; accept the risk (it is mitigated by `esc()` and no user accounts).
- **S3a** I audit all 79 `innerHTML` sites and report each (read-only, about an hour).
- **S4a** I diff `privacy.html` against the list of third parties and propose wording.
- **S5a** I review the Worker (`worker/route/index.mjs`) for CORS, rate limits and input validation.

## 4. Performance findings and options

| ID | Finding | Gain (mobile) | Effort |
|---|---|---|---|
| P1 | Main-thread JS is 5.5 s: inline script 2.8 s plus MapLibre 2.7 s. Biggest lever. | high | medium-large |
| P2 | Leaflet JS and CSS are render-blocking (Lighthouse: about 230 ms). | ~0.2 s FCP | small |
| P3 | Two map stacks: Leaflet + MapLibre bridge. 119 KB of 220 KB MapLibre unused; 72 KB of the inline JS unused. | 0.5-1 s | large |
| P4 | Cache lifetimes: fonts, MapLibre, Leaflet are 4 h. Lighthouse estimates 286 KB saved on repeat visits. GitHub Pages sets this; Cloudflare can override. | repeat visits | small |
| P5 | `index.html` 833 KB raw, one file, invalidated on each deploy. | repeat visits | medium |
| P6 | Large countries: IT 1.4 MB gz (10 MB JSON), DE 1.2 MB, FR 0.7 MB. Not in the home-page test (SE loads), but heavy when a user picks them. | big for those users | medium-large |
| P7 | JS not minified (43 KB), CSS (3 KB), legacy JS transpile (17 KB). | small | small |
| P8 | Forced reflow flagged by Lighthouse (layout thrash in the inline script). | part of P1 | medium |

Options:
- **P1a** Profile the inline script (Chrome trace) and find the top 5 startup functions; defer what is not needed for the first screen (translations, My car, route planner, charger layer) until the tab is opened. Best value per effort. I report before changing.
- **P1b** Show a lightweight first paint (price list for the country) before MapLibre initialises; init the map in `requestIdleCallback`.
- **P2a** Load Leaflet with `defer`/async init ordering, or inline critical CSS. Small, safe.
- **P3a** Keep both, but lazy-load MapLibre only after first paint and use plain Leaflet raster tiles until it arrives.
- **P3b** Full migration to MapLibre only (drops Leaflet and the bridge). Large rewrite and risk; only worth it if P1a shows maps dominate.
- **P4a** Cloudflare cache rule: `immutable`, 1 year for `/vendor/*` and `/fonts/*` (they have versioned names or never change). I need your go-ahead for Cloudflare.
- **P5a** Move CSS and JS out of `index.html` into versioned files + build step. Medium, and conflicts with the current "single file" workflow.
- **P6a** Split large country files into tiles by region or zoom (data pipeline change).
- **P6b** Load only the stations in the map viewport (needs P6a).
- **P7a** Add a minify step (esbuild) in the deploy workflow. Small, but see P5 for the build-step cost.

## 5. Accessibility findings (score 93)

| ID | Finding | Effort |
|---|---|---|
| A1 | `#p-station` has `role="dialog"` with `aria-labelledby="st-name"` but Lighthouse says it has no accessible name (probably `#st-name` is empty at load). | Tiny |
| A2 | Contrast: `<small class="al">` fails 4.5:1. | Tiny |
| A3 | Images without width/height (`logo.svg`, `flags/*.png`) cause no CLS today (CLS 0) but are flagged. | Tiny |
| A4 | Missing source maps for first-party JS (only matters for debugging). | skip |

Options: **A1a** set a static `aria-label` fallback; **A2a** darken the colour token for `.al`; **A3a** add width/height. All three together are a single small edit.

## 6. Suggested bundles

- **Quick wins (about half a day):** A1a, A2a, A3a, P2a, S4a, S3a (audit only). No data or infrastructure change.
- **Cloudflare (needs your go-ahead and access):** S1a, P4a. Minutes each, easy to roll back.
- **The real mobile fix:** P1a then P1b, and P3a if the profile points at maps. This is where 46 can move toward 70+; I cannot promise a number before profiling.
- **Defer:** S2a, P3b, P5a, P6a/b. Big, only after the profile shows they are worth it.

## 7. What was not checked

- Real-device numbers (Lighthouse simulates a mid-tier phone; your iPhone 13 mini will be faster).
- Route planner, My car and Charge screens (only the home screen was loaded).
- Lighthouse was a single run per form factor; scores vary a few points between runs.
- Worker code, CORS and rate limits (S5).

## 8. Quick wins done (2026-12-02, local, not committed or deployed)

- **A1a** `#p-station` got `aria-label="Station details"` (fallback until a station name exists). Local Lighthouse: aria-dialog-name passes.
- **A2a** `.cty-b small.al`: removed `opacity:.8` (was 3.8:1, now `--sub` 5.9:1 light, 7.1:1 dark). Local Lighthouse: color-contrast passes.
- **A3a** only the start-screen logo got `width="133"`. Flags skipped: their aspect ratios vary (10 different heights) and CLS is already 0.
- **P2a** not done: `leaflet.js` is already at the end of `<body>`; only `leaflet.css` blocks rendering and the map needs it. Real gain is in P1/P3, not here.
- **S3a** audit (targeted, not all 79 lines): Nominatim/Photon results, share-link decode (`shDecode`/`shNorm`), station and route fields are escaped or strictly validated. The only unescaped attribute values are country codes from internal data and numbers coerced with `+v`. No exploitable path found.
- **S4a** `privacy.html` lists Nominatim and OpenFreeMap/Esri/OSM but **not** Photon (photon.komoot.io, address search), Open-Meteo (weather in My car) or the routing servers by name (it says "a routing server through our own proxy"; the app also calls OSRM and Valhalla directly from the browser per the CSP). Suggested wording, EN: "Address search also uses Photon (photon.komoot.io). The My car temperature check calls Open-Meteo (api.open-meteo.com) with an approximate location. Routes are calculated by OSRM (router.project-osrm.org) or Valhalla (valhalla1.openstreetmap.de). These services see your IP address and the text or coordinates you send." Same for DE (line 83 area). Not applied; say the word.

## 9. P1a profile result (2026-12-02, Chrome CPU profile, mobile viewport, 4x CPU slowdown, slow 4G)

Busy JavaScript during load: **2.8 s** (at 4x). By file: **MapLibre 1.34 s**, own inline script **1.04 s**, Leaflet 0.21 s, Cloudflare beacon 0.09 s, leaflet-maplibre bridge 0.01 s.
Hot own functions (self time at 4x): `acNorm` 101 ms (the search index, already built in idle time since line 5307), the country-select builder 95 ms (`localeCompare` inside a sort, line 4149), `fxDate` 79 ms (a new `Intl` date formatter on every call, line 4361), `renderCompare` 35 ms, `priceStats` 35 ms, `acBuildCities` 32 ms, `curLbl` 31 ms. Nothing above 100 ms; the inline script is a long tail, not one hot spot.
`glStart()` (line 4106) runs synchronously at the end of the start-up script, so MapLibre's 1.3 s competes with the first render.

Conclusion: the own code is not the main problem; **MapLibre is** (about half of all JavaScript, plus its tile decoding in a worker). The cheap fixes below remove roughly 0.25 s at 4x (about 60 ms on a real phone); the map start-up order is where the real gain is.

Options (pick):
- **P1c** Memoise `fxDate` and use one `Intl.Collator` in `buildSelects`. Tiny and safe, about 0.15 s at 4x.
- **P1d** Start MapLibre after first paint (`load` + idle) instead of synchronously. The price tags and list appear sooner; the base map fills in a moment later. Needs a decision: show a plain background or the old raster tiles meanwhile (raster means Esri/OSM requests, see the privacy page).
- **P1e** Stop the Cloudflare beacon from loading before the app is interactive (0.09 s).
- **P3a** (from section 4) is the same idea as P1d, larger scope.
- **P3c** Ship a smaller MapLibre build or a lighter vector library: a library change, not a quick fix.

## 10. P1c + P1d done (2026-12-02, local, not yet deployed)

- **P1c** `fxDate` caches its result per date and language; `buildSelects` uses one `Intl.Collator`.
- **P1d** MapLibre now starts after the `load` event and browser idle (max 1.5 s wait), not synchronously. `_glPending` is set first, so no raster tiles (Esri/OSM) are requested in the meantime: the map background is plain until the vector map is ready. `glStart` also clears `_glPending` when WebGL is missing (otherwise the new early flag would have left that path without any basemap).
- Measured with the local file against the live site (mobile viewport, 4x CPU, slow 4G, two runs each): first price tag **3.7-3.8 s -> 3.0 s**, first contentful paint **1.7-2.1 s -> 1.5-1.6 s**, long-task blocking time **3.8 s -> 3.2-3.6 s**. The vector map still loads (WebGL canvas present), no raster tiles, no console errors.
- Tests: page syntax, data versions and all `tools/test_*.js` pass.
- Not tested: a device without WebGL (fallback path), dark-theme switch right at start-up, real phone.

## 11. Cloudflare (S1a, P4a) 2026-12-02

- **S1a done and live:** the existing rule "Frame protection (all except widget)" now sends the full CSP (the `index.html` meta policy plus `frame-ancestors 'self'`). Verified with curl on `/`, `/about.html`, `/privacy.html`, `/se.json` and a town page; `/widget.html` still has no frame headers. The home page loads with the vector map, no console errors, no CSP violations. Drift risk: the header and the meta policy must be edited together (noted in `docs/SECURITY_SETTINGS.md`).
- **P4a done and live (second attempt; the first stalled on a dashboard that stayed on "Loading dashboard"):** new Response Header Transform rule "Long browser cache (fonts and vendor)": if the path starts with `/fonts/` or `/vendor/`, `Cache-Control: public, max-age=2592000` (30 days). Verified with curl on a font, `leaflet.js` and the MapLibre file; `/` and `/se.json` are unchanged at `max-age=600`. Not edge-cached, so the "cached 404 for 4 h" gotcha does not apply. Rollback: delete the rule. Caveat: Leaflet and the fonts have no version in the URL, so a changed file needs a new URL or visitors keep the old one for up to 30 days.

## 12. Lighthouse re-run and Worker review (2026-12-02, evening)

### Lighthouse on the live site, after P1c/P1d, S1a, P4a
- Four local mobile runs: performance 43 / 45 / 45 / 58, blocking time 5.7-8.3 s, time to interactive 9.9-12.8 s. Desktop 74 (blocking 0.6 s). Accessibility **100** (was 93), best practices 100, SEO 100.
- **These performance numbers are not a valid baseline.** The same throttled-load script that gave a first price tag at 3.7 s this afternoon now gives 11.8-19 s for the *unchanged* live site, so this machine (several Claude sessions, heavy OneDrive CPU) is much slower right now. A three-way comparison (before the Route commit, before P1d, now) was equally noisy; "now" was not worse than either older version.
- Moving MapLibre after first paint puts its CPU time inside Lighthouse's blocking-time window (it counts from first paint to idle), so that metric can look worse while the page shows prices sooner. The only fair judgement of P1d is the first-price-tag time, which was 3.0 s vs 3.7 s in the quiet measurement.
- PageSpeed Insights (Google's servers, would give a machine-independent number) refused: the key-less daily quota is used up. A free API key would fix that (needs a Google Cloud account, not created).
- Open: re-run Lighthouse when the machine is idle, or with a PSI key.

### Worker review (`worker/route/index.mjs`, 166 lines; `worker/watchdog/index.mjs` skimmed)
Checked by reading the code and by live probes (a handful of requests, no load test).

Good:
- No CORS header is sent (same-origin only); HSTS, CSP and X-Frame-Options from the Cloudflare rules also reach Worker responses.
- Plain curl or a foreign `Origin` gets 403. `/api/stats` without the bearer token gets 401 (constant-time compare, token is a secret). `/api/poll` via GET gets 405. Empty or invalid payloads and a non-numeric `/api/fac` position get 400.
- Inputs are validated and rounded (about 100 m, Europe bounding box), the upstream hosts are fixed (no SSRF), event names are whitelisted, nothing personal is stored or logged, and an upstream failure is never cached.

Findings:
1. **W1 (functional, found by cross-check): the Route tab can send up to 6 points, the Worker accepts at most 4.** The client allows 4 stops (`RT_MAX_VIAS = 4`, 6 points with start and end); `normalise()` rejects more than 4 points (comment: "start, up to 2 via stops"). A 5-point request returns 400 live. The client then falls back to calling Valhalla directly (line 7357), so routes with 3-4 stops still work, but they skip the proxy: no cache, no rate limit, and **unrounded coordinates go straight to a third party** (privacy page says "through our own proxy", with the new fallback sentence it is still true but weaker). Fix: raise the Worker cap to 6 and redeploy (`npx wrangler deploy` from `worker/route`), plus a test.
2. **W2 (low): the origin check can be faked by any script** (confirmed: curl with `Origin: https://eurofuelprices.com` gets 200). It is documented in the code. Limits that remain: 20 uncached requests per visitor per minute (cache-based, per data centre, best effort) plus the Cloudflare rule of 40 per 10 s. Worst case: someone burns the free Worker quota (100k requests per day) or gets our proxy blocked by the public Valhalla/Overpass servers. No data exposure.
3. **W3 (low): poll counters can be inflated by a script** (same cause). Effect is only on your usage statistics; the D1 free-plan write quota is caught and ignored, so the site is unaffected.
4. **W4 (info):** the per-visitor limiter is not atomic (read-then-write). Fine for a safety valve, as the code says.
5. Not checked: behaviour under real load, the rate-limit rule actually firing (I did not hammer the site), the watchdog's alert logic beyond a skim, the D1 schema.

Options: **W1a** raise the cap to 6 and redeploy the Worker; **W1b** leave as is and accept the direct fallback for 3-4 stop routes; **W2a** none needed for now (a Turnstile or signed-token check would be the real fix, but costs complexity); **W3a** none.


### W1 fixed and deployed (2026-12-02)
Worker cap raised from 4 to 6 points (start, up to 4 via stops, destination) in `worker/route/index.mjs`; `tools/test_route_worker.mjs` updated (6 points allowed, 7 refused, 6-point test passes). Deployed with `wrangler deploy` (version 393a64c3); the previous deployment already matched the repo, so only this change went out. Live: 2, 5 and 6 points return 200, 7 returns 400, no-origin 403. The first 6-point probe right after deploy still returned 400 (edge propagation); it was 200 on every retry.

### W2/W3 hardened and deployed (2026-12-02, Worker version 98f4cc06; previous 393a64c3 is the rollback target)
The origin check itself cannot be made unspoofable without a browser-attestation service (Cloudflare Turnstile is free but needs a widget key, a third-party script, a CSP and privacy-page change; not done). Instead the damage a script can do is capped:
- **W2:** a shared ceiling of 120 uncached upstream calls per minute from all visitors together (per data centre) for `/api/route` and `/api/fac`, on top of the existing 20 per visitor. Many addresses no longer turn us into an open relay for the public Valhalla/Overpass servers. Cached routes are still served when the ceiling is hit.
- **W3:** each counter row can grow by at most 20,000 per day (events) and 5,000 in total (survey answers), enforced inside the database (`... DO UPDATE SET n = n + 1 WHERE n < ?`, no read-then-write). A script can no longer flood the statistics or use up the free D1 write quota (a row at its cap is not written again).
- Tests: `tools/test_route_worker.mjs` covers the shared ceiling (121st request refused, cache hit still served) and the capped SQL. The capped upsert was also checked in SQLite (stops at the cap). Live: 2 and 6 points 200, 7 points 400, a spoofed poll POST increments the counter (my one test event was removed again, so today's `app_installed` is back to its real value).
- **Found on the way:** `tools/test_route_worker.mjs` and `tools/test_watchdog.mjs` were never run by CI (the loop only matched `test_*.js`). `.github/workflows/tests.yml` now runs `tools/test_*.mjs` too.
- Not done / limits: the ceilings are per data centre and best effort (cache-based counters); real limits would need a Durable Object (paid or complex). A real attacker with many IPs can still reach 120 upstream calls a minute per data centre.

### Lighthouse re-run, second attempt (machine less busy, CPU about 10-30 %)
Mobile performance 59 / 46 / 43, blocking time 6.0-7.5 s, time to interactive 10-12 s, LCP 2.6-4.8 s. Lighthouse's own CPU benchmark was 825-842 now versus 735-780 an hour ago and 1037 on the first run today, so the machine is still about 20 % slower than at the start.
Reading: the score is roughly unchanged (43-59 against 46 at the start, within the run-to-run spread). Blocking time reads higher than the first 3.0 s **because P1d moved MapLibre's CPU work after first paint, into the window Lighthouse counts**; the page itself shows prices sooner. If the score matters more than the first-price time, P1d works against it; to improve the score the work itself has to shrink (P3, P5) rather than move.
