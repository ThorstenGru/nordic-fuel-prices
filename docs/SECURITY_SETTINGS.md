# Security settings in place (set 2026-11-17)

## GitHub (ThorstenGru/nordic-fuel-prices, public)
- Dependabot alerts and security updates: **on** (version updates for pip and github-actions via `.github/dependabot.yml`).
- Secret scanning and push protection: on. Private vulnerability reporting: on (`SECURITY.md`).
- CodeQL default setup: on (actions, javascript/typescript, python).
- Ruleset "main: no force-push, no deletion": active. Pull requests are NOT required (the bots commit data straight to main).
- Actions: only GitHub-owned actions plus `peaceiris/actions-gh-pages@*`; **commit-SHA pinning required**; default workflow permission read-only (each workflow asks for `contents: write` only where it commits).
- Secrets now: CHARGEFINDER_KEY, FB_PAGE_ID, FB_PAGE_TOKEN, GOON_API_KEY, NOBIL_API_KEY, TANKERKOENIG_API_KEY (OCM_API_KEY deleted). `FB_PAGE_TOKEN` does not expire: rotate yearly and after any suspicion (`docs/facebook/GRAPH_API_SETUP.md`).
- Open for the owner: passkey/2FA on the GitHub account; revoke old personal access tokens.

## Cloudflare (zone eurofuelprices.com, Free plan)
- Response Header Transform Rule "Security headers (all pages)": `Strict-Transport-Security: max-age=31536000; includeSubDomains` (includeSubDomains since 2026-12-03; DNS holds only www and autoconfig as web hosts, both proxied; no `preload` on purpose), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` (OSM tiles need a valid Referer, so no stricter policy), `Permissions-Policy: geolocation=(self), camera=(), microphone=(), payment=(), usb=()`.
- Response Header Transform Rule "Frame protection (all except widget)": `X-Frame-Options: SAMEORIGIN` and, since 2026-12-02, the **full** `Content-Security-Policy` header (a copy of the `index.html` meta policy plus `frame-ancestors 'self'`; was `frame-ancestors 'self'` only) on every path **except `/widget.html`**, which other websites embed in an iframe. Since 2026-12-02 the meta policy in `web/index.html` is **stricter than this header**: its `script-src` has no `'unsafe-inline'` (the app script is `app.js`, every click/input handler is a `data-on-*` attribute run by the ACT interpreter in `app.js`, and the one theme bootstrap script is allowed by hash). The header keeps `'unsafe-inline'` on purpose, because the other pages it covers (about, admin, generated country and Europe pages) still use inline scripts; the browser applies both policies, so `index.html` gets the strict one. **When the meta policy in `web/index.html` changes (a new connect-src host, for example), update this header value too**, or the header will block the new host. Rollback: set the value back to `frame-ancestors 'self'`.
- Response Header Transform Rule "Long browser cache (fonts and vendor)" (added 2026-12-02): `Cache-Control: public, max-age=2592000` (30 days) for paths starting `/fonts/` or `/vendor/`. Not an edge-cache rule. If a file under those paths changes, give it a new URL (`?v=`) or visitors keep the old copy for up to 30 days. Rollback: delete the rule.
- Response Header Transform Rule "Private page may read the meter at home (elpris.html only)" (added 2026-12-28, must stay **last**, the last rule wins): on `/elpris.html` only, a `Content-Security-Policy` equal to that page's meta policy plus `frame-ancestors 'self'`. Its `connect-src 'self' http:` lets the owner's page read a meter in the home network. Rollback: delete the rule.
- Rate limiting rule "API rate limit (/api/*)": 40 requests per 10 seconds per IP, block for 10 seconds (the Free plan allows one rule and only these values). The Worker keeps its own limit (20 uncached requests per visitor per minute).
- Not enabled on purpose: Bot Fight Mode. GitHub runners (datacenter IPs) download state files from the site with curl; a bot challenge could break the scrape and the Facebook bot. Test first.
- Email Routing: enabled, no custom rules (the old `contact@` rule is gone, checked 2026-12-03); the catch-all is on Drop and disabled.

## Monitoring
- Cloudflare Worker `efp-watchdog` (every 30 min, ntfy push): data older than 60 minutes or `meta.json` unreachable (chain dead or site down), stale countries, stale charger files, and (new) a country whose station count falls under 70 % of its remembered level.
