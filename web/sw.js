// EuroFuelPrices Service Worker
// HTML shell (index.html/admin.html/'/'): network-first, falls back to cache when offline.
//   (Was cache-first — meant anyone who had ever opened the app kept seeing the shell from the
//   day they first visited, forever, with no way to get a layout/bugfix short of clearing site
//   data. Data is king; the app itself must stay just as fresh.)
// Data JSON: the app asks for `<cc>.json?v=<fetched_at from meta.json>` — a URL that never changes
//   content — so those are cache-first (instant on repeat visits, nothing re-downloaded until the
//   data really changed) and older versions of the same country are pruned. meta.json and other
//   unversioned JSON stay network-first, with a short timeout so slow 4G falls back to the cache.
// Versioned CDN libraries (URL contains the version) and small static icons: cache-first — safe,
// because a version bump changes the URL itself.

const SHELL_CACHE = 'efp-shell-v65';   // v65: a full device cache no longer costs a downloaded file; ?t= addresses are not stored. // v64: cache-first only for /fonts/, /vendor/, /flags/, /og/ (other same-origin files, e.g. /open-data/*.csv, are no longer stored forever); old entries are purged with the old cache. // v63: the app script is its own file, app.js?v=<hash>, served cache-first (a changed hash is a new URL). // v38: new app icon (euro drop); icons and logos are network-first so a changed icon never stays behind the cache. v33: declutter pass (one Details fold per route result and My car, station sheet More, one settings place, bare start screen, usually-cheapest line; price_cycles.json is read by the country note too). v25: quotes escaped in esc() (shared-plan attribute injection fix). v24: share a route plan as a link (#p1=, plan inputs only, nothing stored server-side). v23: charging posts (Type 2) layer, sheet and list near the destination (data/ev_<cc>.json is plain unversioned JSON, network-first; ac_tariffs.json is requested as ?v=, cache-first). v22: route planner review fixes (incremental border tip, electricity note, fare-aware picks, departure hint wording, collapsed plan card). v21: route planner wave 3 (energy strip, navigation export, backup pump, return trip, public AC verdict, departure hint; price_cycles.json is plain unversioned JSON, network-first). v20: route planner wave 2 (trip cost, alternatives, fare list, border tip, noon note). v19: route plan review fixes (reserve below start fuel, reach, undated pumps, focus). v18: route planner wave 1 (fuel plan, assumptions panel). v17: My car self-explanatory pass 2 (electric-only note, price source wording, decimal comma, aria-describedby). v16: My car clarity pass (answer card, numbered steps, plain help). v15: tariff expiry, partial-month blend, temperature-matched verdict, privacy consent. v14: home tariff, price outlook, temperature model. v9 (app 2.0.0): Nordic Paper remake, self-hosted fonts + new icons precached. v7: purges Nominatim/OSRM responses that older versions cached by mistake (see the fetch handler)
const DATA_CACHE  = 'efp-data-v3';
const SLOW_NET_MS = 3500;   // flaky/slow connection: serve the cached copy instead of waiting

const SHELL_ASSETS = [
  './',
  './index.html',
  './admin.html',
  './manifest.json',
  './icon.svg',
  './logo.svg',
  './logo-dark.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './fonts/bricolage-grotesque-latin-wght-normal.woff2',
  './fonts/bricolage-grotesque-latin-ext-wght-normal.woff2',
  './fonts/schibsted-grotesk-latin-wght-normal.woff2',
  './fonts/schibsted-grotesk-latin-ext-wght-normal.woff2',
];

// Leaflet 1.9.4, self-hosted (same origin, so no third-party host is needed to draw the map)
const CDN_ASSETS = [
  './vendor/leaflet/leaflet.css',
  './vendor/leaflet/leaflet.js',
  './vendor/leaflet/images/layers.png',
  './vendor/leaflet/images/layers-2x.png',
  './vendor/leaflet/images/marker-icon.png',
  './vendor/leaflet/images/marker-icon-2x.png',
  './vendor/leaflet/images/marker-shadow.png',
];

self.addEventListener('install', event => {
  event.waitUntil(
    Promise.all([
      caches.open(SHELL_CACHE).then(c => c.addAll([...SHELL_ASSETS, ...CDN_ASSETS]).catch(() => {})),
    ])
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys
        .filter(k => k !== SHELL_CACHE && k !== DATA_CACHE)
        .map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // HTML navigations and the shell pages themselves: always try the network first, so a deploy
  // reaches every open/installed app on the very next load instead of being stuck behind the cache.
  const isHtmlShell = event.request.mode === 'navigate'
    || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/admin.html')
    || url.pathname === '/' || url.pathname.endsWith('/');
  if (isHtmlShell && url.origin === self.location.origin) {
    // one cache entry per page, not per query string: every shared link (/?s=<station>) used to store its own 210 KB copy of the app
    const key = event.request.mode === 'navigate' ? new Request(url.origin + url.pathname) : event.request;
    event.respondWith(networkFirst(event.request, SHELL_CACHE, SLOW_NET_MS, key));
    return;
  }

  // Data JSON
  if (url.origin === self.location.origin && /\.json$/.test(url.pathname)) {
    if (url.searchParams.has('v') && url.pathname !== '/manifest.json') {
      event.respondWith(versionedData(event.request, url));
    } else if (!url.searchParams.has('t')) {   // ?t=<time> (private page, admin): a new address each time, a copy would never be used again
      event.respondWith(networkFirst(event.request, DATA_CACHE, SLOW_NET_MS));
    }
    return;
  }

  // The app script: app.js?v=<hash> never changes content, so a cached copy is always right; a new deploy is a new URL.
  if (url.origin === self.location.origin && url.pathname === '/app.js' && url.searchParams.has('v')) {
    event.respondWith(versionedScript(event.request, url));
    return;
  }

  // Stylesheets (theme.css for about/admin/town pages): network first, so a style change is not stuck behind the cache until someone bumps the shell version
  if (url.origin === self.location.origin && /\.css$/.test(url.pathname)) {
    event.respondWith(networkFirst(event.request, SHELL_CACHE, SLOW_NET_MS));
    return;
  }

  // App icons and logos: network first (they used to be cache-first, so a new icon only arrived with a shell version bump)
  if (url.origin === self.location.origin && /^\/(icon|apple-touch-icon|logo)[^/]*\.(png|svg)$/.test(url.pathname)) {
    event.respondWith(networkFirst(event.request, SHELL_CACHE, SLOW_NET_MS));
    return;
  }

  // Tile images: network-only (too large to cache, and stale tiles aren't useful)
  if (/(^|\.)(tile\.openstreetmap\.org|arcgisonline\.com)$/.test(url.hostname)) {
    event.respondWith(fetch(event.request).catch(() => new Response('', { status: 503 })));
    return;
  }

  // Third-party APIs (Nominatim place search / reverse geocoding, OSRM routes, analytics) are never cached: answers would go stale,
  // and reverse-geocode URLs contain the user's coordinates — they must not pile up in a cache on the device. Returning without
  // respondWith() lets the browser fetch them normally.
  if (url.origin !== self.location.origin) return;
  // Our own API (the routing proxy): same reasons, the URL carries the route's coordinates
  if (url.pathname.startsWith('/api/')) return;

  // Immutable static assets only (self-hosted fonts and libs, flags, share images): cache-first. Anything else (e.g. /open-data/*.csv) goes to the network untouched.
  if (/^\/(fonts|vendor|flags|og)\//.test(url.pathname)) event.respondWith(cacheFirst(event.request));
});

async function networkFirst(request, cacheName, timeoutMs, cacheKey = request) {
  const cache = await caches.open(cacheName);
  const net = fetch(request, { cache: 'no-cache' }).then(res => {
    if (res.ok) cache.put(cacheKey, res.clone());
    return res;
  });
  net.catch(() => {});                       // a late failure after the race must not surface
  // A page the person asked for gets a readable message, not raw JSON; data requests keep the JSON the app expects.
  const offline = () => request.mode === 'navigate'
    ? new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EuroFuelPrices – offline</title><body style="font:16px system-ui;max-width:32rem;margin:15vh auto;padding:0 16px"><h1>No connection</h1><p>EuroFuelPrices could not reach the server. Check your internet connection (or DNS/VPN) and reload this page.</p><p><a href="/">Reload</a></p>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
    : new Response(JSON.stringify({ error: 'offline' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
  try {
    if (!timeoutMs || !(await cache.match(cacheKey))) return await net;
    return await Promise.race([net, new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), timeoutMs))]);
  } catch (_) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
    try { return await net; } catch (e) { return offline(); }
  }
}

// Keeps only the newest version of a file. If the device cache is full, the older ones make room; a full device cache must never cost the person the file just downloaded.
async function storeLatest(cache, request, url, copy) {
  try {
    const old = (await cache.keys()).filter(k => { const u = new URL(k.url); return u.pathname === url.pathname && u.search !== url.search; });
    try { await cache.put(request, copy.clone()); }
    catch (_) { await Promise.all(old.map(k => cache.delete(k))); await cache.put(request, copy); return; }
    await Promise.all(old.map(k => cache.delete(k)));
  } catch (_) {}
}

// Versioned data URL = immutable content: cache-first, then drop older versions of the same file.
async function versionedData(request, url) {
  const cache = await caches.open(DATA_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  try {
    const res = await fetch(request);
    if (res.ok) {
      await storeLatest(cache, request, url, res.clone());
    }
    return res;
  } catch (_) {
    const any = (await cache.keys()).find(k => new URL(k.url).pathname === url.pathname);   // offline: last version we have
    return any ? cache.match(any) : new Response(JSON.stringify({ error: 'offline' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
  }
}

async function versionedScript(request, url) {
  const cache = await caches.open(SHELL_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  try {
    const res = await fetch(request);
    if (res.ok) {
      await storeLatest(cache, request, url, res.clone());
    }
    return res;
  } catch (_) {
    const any = (await cache.keys()).find(k => new URL(k.url).pathname === url.pathname);   // offline: last version we have
    return any ? cache.match(any) : Response.error();
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(SHELL_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (_) {
    return new Response('Offline', { status: 503 });
  }
}
