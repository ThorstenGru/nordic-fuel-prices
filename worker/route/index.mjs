// Routing proxy for eurofuelprices.com, served at eurofuelprices.com/api/route (Worker Route on the zone).
// Why: one place to cache, validate and (later) swap the routing provider; the browser never talks to the router directly.
// Privacy: coordinates are rounded to ~100 m and never logged (no console.log of the request, no analytics binding).
const UPSTREAM = 'https://valhalla1.openstreetmap.de/route';   // FOSSGIS public Valhalla: ferries included. Swap provider here only.
const SITE = /^https:\/\/(www\.)?eurofuelprices\.com(\/|$)/;
const EUROPE = { la: [27, 72], lo: [-32, 45] };                  // rough bounding box; everything outside is refused
const TTL = 6 * 3600;
// The origin check cannot stop a script that sends our Origin header, so these ceilings bound what such a script can do:
const UP_MAX = 120;                                             // uncached upstream calls (Valhalla, Overpass) per minute from ALL visitors together, per data centre: we are not an open relay for the public servers
const DAY_CAP = 20000;                                          // one event counter row grows by at most this much per day (a script cannot flood the stats or use up the free D1 write quota)
const POLL_CAP = 5000;                                          // same for one survey answer (lifetime)
const RL_MAX = 20;                                             // uncached (= upstream) requests per visitor and minute; a trip needs 1-3. Best effort per data centre: the origin check below can be faked by a script                                           // a route does not change within hours; prices are priced client-side

const json = (o, status, extra) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...extra } });
const num = (v, [lo, hi]) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;

// Pure: turn the client's request into a canonical, safe Valhalla request (or null). Exported for tests.
export function normalise(raw) {
  let j; try { j = JSON.parse(raw); } catch (_) { return null; }
  const L = j && j.locations;
  if (!Array.isArray(L) || L.length < 2 || L.length > 6) return null;            // start, up to 4 via stops (the Route tab's RT_MAX_VIAS), destination
  for (const p of L) if (!p || !num(p.lat, EUROPE.la) || !num(p.lon, EUROPE.lo)) return null;
  return {
    locations: L.map(p => ({ lat: +p.lat.toFixed(3), lon: +p.lon.toFixed(3) })),
    costing: 'auto', directions_type: 'maneuvers',
    alternates: L.length === 2 ? Math.max(0, Math.min(2, j.alternates | 0)) : 0,   // Valhalla gives alternatives for two-point routes only
  };
}

// ── Backup router: OpenRouteService (free key). api.openrouteservice.org is shut down (Nov 2026); the supported host is api.heigit.org.
// Answer is converted to the Valhalla trip shape the app already reads, so the browser needs no second code path.
const ORS_URL = 'https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson';
const orsBody = q => ({ coordinates: q.locations.map(p => [p.lon, p.lat]), extra_info: ['waytype', 'tollways'], instructions: true, units: 'km' });
function encode6(pts) {                                          // [[lat,lon]...] -> Google polyline, 6 decimals (what the app decodes)
  let la = 0, lo = 0, out = '';
  const enc = v => { v = v < 0 ? ~(v << 1) : v << 1; let s = ''; while (v >= 32) { s += String.fromCharCode((32 | (v & 31)) + 63); v >>= 5; } return s + String.fromCharCode(v + 63); };
  for (const [a, b] of pts) { const A = Math.round(a * 1e6), B = Math.round(b * 1e6); out += enc(A - la) + enc(B - lo); la = A; lo = B; }
  return out;
}
// Pure: ORS geojson -> { trip } in Valhalla's shape. Motorway flag is an approximation (average step speed >= 85 km/h): ORS has no motorway class.
export function orsToValhalla(j) {
  const f = j.features[0], p = f.properties, c = f.geometry.coordinates;
  const way = (p.extras && p.extras.waytypes && p.extras.waytypes.values) || [];
  const ferryAt = i => way.some(([a, b, t]) => t === 9 && i >= a && i < b);                  // waytype 9 = ferry; ranges share end points, so half-open
  const toll = ((p.extras && p.extras.tollways && p.extras.tollways.values) || []).some(v => v[2] === 1);
  const steps = (p.segments || []).flatMap(s => s.steps || []);
  const maneuvers = steps.map(s => ({ length: s.distance, time: s.duration, highway: s.duration > 0 && s.distance / (s.duration / 3600) >= 85, ferry: ferryAt(s.way_points[0]) }));
  const hasFerry = way.some(v => v[2] === 9);
  return { trip: { status: 0, summary: { length: p.summary.distance, time: p.summary.duration, has_toll: toll },
    legs: [{ shape: encode6(c.map(([lo, la]) => [la, lo])), maneuvers, summary: { has_ferry: hasFerry, has_toll: toll } }] } };
}

// Per-visitor counter in the Worker cache (no KV, free). Not exact (read-then-write), which is fine for a safety valve.
// `who` replaces the visitor IP: 'all' gives one shared counter (a ceiling for everybody together, per data centre).
export async function overLimit(req, now = Date.now(), max = RL_MAX, bucket = 'rl', who = null) {
  const ip = who || req.headers.get('CF-Connecting-IP') || 'none';
  const key = new Request('https://eurofuelprices.com/api/route/' + bucket + '/' + encodeURIComponent(ip) + '/' + Math.floor(now / 60000));
  const hit = await caches.default.match(key);
  const n = hit ? (+(await hit.text()) || 0) + 1 : 1;
  await caches.default.put(key, new Response(String(n), { headers: { 'cache-control': 'max-age=120' } }));
  return n > max;
}

// Cookieless counters (POST /api/poll?e=<event> or ?q=<question>&a=<answer>): what people use, and a two-question survey. Only whitelisted names are counted,
// nothing else is stored (no IP, no user agent): one row per day and event, one row per question and answer. Read it with wrangler (docs/OPERATIONS.md).
export const EVENTS = new Set(['route_planned', 'station_opened', 'charger_opened', 'facilities_opened', 'trip_calc', 'mycar_opened', 'plan_shared', 'nearby_used', 'install_shown', 'fb_follow_shown', 'fb_follow_click', 'visit', 'visit_fb', 'search_used', 'app_installed'])
// Events with ONE small dimension from a fixed list (never free text): stored as "name:dim" in the same table.
export const DIMS = { fuel_filter: ['p95', 'p98', 'diesel', 'e10', 'e5', 'lpg', 'e85', 'hvo100', 'cng', 'all'], nav_go: ['google', 'waze', 'apple', 'here', 'other'],
  country_view: ['AD', 'AL', 'AT', 'BA', 'BE', 'BG', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GB', 'GL', 'GR', 'HR', 'HU', 'IE', 'IL', 'IS', 'IT', 'LI', 'LT', 'LU', 'LV', 'MC', 'MD', 'ME', 'MK', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'RS', 'SE', 'SI', 'SK', 'SM', 'TR', 'XK'] };
export const POLL = { use: ['cheapest', 'route', 'ev', 'compare', 'other'], next: ['alerts', 'countries', 'ev', 'route', 'speed'] };
export async function tally(req, env, now = Date.now()) {
  const u = new URL(req.url), e = u.searchParams.get('e'), q = u.searchParams.get('q'), a = u.searchParams.get('a'), d = u.searchParams.get('d');
  const name = e && EVENTS.has(e) && d == null ? e : e && DIMS[e] && DIMS[e].includes(d) ? e + ':' + d : null;
  try {
    if (name) {
      await env.DB.prepare('INSERT INTO events (day, name, n) VALUES (?, ?, 1) ON CONFLICT (day, name) DO UPDATE SET n = n + 1 WHERE n < ?').bind(new Date(now).toISOString().slice(0, 10), name, DAY_CAP).run();
    } else if (q && POLL[q] && POLL[q].includes(a)) {
      await env.DB.prepare('INSERT INTO poll (q, a, n) VALUES (?, ?, 1) ON CONFLICT (q, a) DO UPDATE SET n = n + 1 WHERE n < ?').bind(q, a, POLL_CAP).run();
    } else return json({ error: 'request' }, 400);
  } catch (_) {}   // e.g. the free plan's daily write quota: the visitor never sees it, the count is simply lost
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}

// Read-only export of the counters for the weekly usage report (GET /api/stats?days=N, header Authorization: Bearer <STATS_TOKEN>, a Worker secret).
// Nothing personal is in these tables, but the endpoint is closed anyway so that nobody can hammer the database.
async function safeEq(a, b) {   // compare SHA-256 digests: constant length, so no early return on a length mismatch
  const h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([h(a), h(b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return d === 0;
}
export async function stats(req, env, now = Date.now()) {
  const tok = env.STATS_TOKEN || '';
  if (!tok || !(await safeEq(req.headers.get('Authorization') || '', 'Bearer ' + tok))) return json({ error: 'auth' }, 401);
  const days = Math.min(Math.max(parseInt(new URL(req.url).searchParams.get('days'), 10) || 90, 1), 400);
  const since = new Date(now - days * 864e5).toISOString().slice(0, 10);
  const ev = await env.DB.prepare('SELECT day, name, n FROM events WHERE day >= ? ORDER BY day, name').bind(since).all();
  const po = await env.DB.prepare('SELECT q, a, n FROM poll ORDER BY q, a').all();
  return json({ generated: new Date(now).toISOString(), days, events: ev.results || [], poll: po.results || [] }, 200);
}

// Nearby facilities (/api/fac?la=&lo=): the browser's direct Overpass calls often time out, so this Worker asks the public mirrors in turn and caches the answer a week
// per ~100 m cell. Coordinates are rounded and never logged; the query is fixed here (the browser cannot send its own).
// Checked 2026-12-03: overpass.openstreetmap.fr answered in about 1 s while the three older mirrors returned 502 or timed out; it goes first. (overpass.osm.ch only holds Switzerland: do not add it.)
const OVERPASS = ['https://overpass.openstreetmap.fr/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://lz4.overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const FAC_TTL = 7 * 86400, FAC_EMPTY_TTL = 86400;
const MAX_BODY = 2e6;                                            // characters; a real answer is far smaller
// Pure: is this upstream body worth caching? Overpass answers 200 with a "remark" when it ran out of time or memory: that is not "no facilities".
export function validFac(text) {   // 'full' | 'empty' | null
  let j; try { j = JSON.parse(text); } catch (_) { return null; }
  if (!j || !Array.isArray(j.elements) || j.remark || text.length > MAX_BODY) return null;
  return j.elements.length ? 'full' : 'empty';
}
// Pure: a Valhalla-shaped route with a polyline, or false.
export function validRoute(text) {
  if (typeof text !== 'string' || text.length > MAX_BODY) return false;
  let j; try { j = JSON.parse(text); } catch (_) { return false; }
  const l = j && j.trip && j.trip.legs;
  return Array.isArray(l) && l.length > 0 && typeof l[0].shape === 'string' && l[0].shape.length > 0;
}
export function facQuery(la, lo) {   // Pure: the fixed Overpass query for rounded numbers, or null
  if (!num(la, EUROPE.la) || !num(lo, EUROPE.lo)) return null;
  la = Math.round(la * 1000) / 1000; lo = Math.round(lo * 1000) / 1000;
  return { la, lo, q: `[out:json][timeout:8];(nwr(around:200,${la},${lo})[amenity~"^(cafe|restaurant|fast_food|toilets)$"];nwr(around:200,${la},${lo})[shop~"^(convenience|supermarket|kiosk)$"];);out center tags 60;` };
}
async function facility(req, ctx) {
  const u = new URL(req.url), f = facQuery(parseFloat(u.searchParams.get('la')), parseFloat(u.searchParams.get('lo')));
  if (!f) return json({ error: 'request' }, 400);
  const key = new Request(`https://eurofuelprices.com/api/fac/c?la=${f.la}&lo=${f.lo}`);
  const hit = await caches.default.match(key);
  if (hit) return new Response(hit.body, { status: 200, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-cache': 'HIT' } });
  const bad = new Request(`https://eurofuelprices.com/api/fac/f?la=${f.la}&lo=${f.lo}`);   // a search that is still running or just failed: do not start another one for this cell
  const bm = await caches.default.match(bad);
  if (bm) return json({ error: 'upstream', tried: await bm.json().catch(() => []) }, 502, { 'retry-after': '30' });
  if (await overLimit(req) || await overLimit(req, Date.now(), UP_MAX, 'ug', 'all')) return json({ error: 'rate' }, 429, { 'retry-after': '60' });
  await caches.default.put(bad, new Response('1', { headers: { 'cache-control': 'max-age=30' } }));   // 30 s guard; the search itself can take 21 s
  // The mirrors are often at capacity. The search keeps going after the browser was answered (waitUntil) and fills the cache, so the browser's retry button finds it.
  const tried = [];   // what each mirror said: returned with the 502 so a failure can be diagnosed without log access
  const work = (async () => {
    for (const [i, m] of OVERPASS.entries()) {
      try {
        if (i && await overLimit(req, Date.now(), UP_MAX, 'ug', 'all')) { tried.push('upstream limit'); break; }   // the check above counted mirror 1; every further mirror is one more upstream call
        const r = await fetch(m, { method: 'POST', body: 'data=' + encodeURIComponent(f.q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'eurofuelprices.com facilities proxy' }, signal: AbortSignal.timeout(6000) });
        if (!r.ok) { tried.push(new URL(m).host + ' ' + r.status); continue; }
        const text = await r.text();
        const v = validFac(text);
        if (!v) { tried.push(new URL(m).host + ' bad-body'); continue; }
        await caches.default.put(key, new Response(text, { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=' + (v === 'full' ? FAC_TTL : FAC_EMPTY_TTL) } }));
        await caches.default.delete(bad);
        return text;
      } catch (e) { tried.push(new URL(m).host + ' ' + ((e && e.name) || 'error')); }
    }
    await caches.default.put(bad, new Response(JSON.stringify(tried), { headers: { 'cache-control': 'max-age=60' } }));   // all mirrors failed: leave this cell alone for a minute
    return null;
  })();
  ctx.waitUntil(work);
  const text = await Promise.race([work, new Promise(res => setTimeout(() => res(null), 8000))]);
  if (text) return new Response(text, { status: 200, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-cache': 'MISS' } });
  return json({ error: 'upstream', tried }, 502);   // never cached; the browser then tries the mirrors itself
}

// /open-data/*: Cloudflare kept serving a CSV that was 11 hours old (zone cache outlives the file's own max-age, and our token cannot purge). The Worker asks for the file under a key that changes every 10 minutes, so the copy is never older than that.
async function openData(req) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('method', { status: 405 });
  const o = new URL(new URL(req.url).pathname, req.url); o.searchParams.set('_', String(Math.floor(Date.now() / 600000)));   // path only: a visitor's own query string never reaches the origin
  const r = await fetch(o.toString(), { method: req.method });
  const h = new Headers(r.headers); h.set('cache-control', r.ok ? 'public, max-age=600' : 'no-store'); h.delete('age');
  return new Response(r.body, { status: r.status, headers: h });
}
export default {
  async fetch(req, env, ctx) {
    if (new URL(req.url).pathname.startsWith('/open-data/')) return openData(req);
    if (new URL(req.url).pathname.startsWith('/api/stats')) {
      if (req.method !== 'GET') return json({ error: 'method' }, 405);
      return (await overLimit(req, Date.now(), 10, 'st')) ? json({ error: 'rate' }, 429, { 'retry-after': '60' }) : stats(req, env);   // throttle before the token check: guessing is capped per visitor and minute
    }
    const poll = new URL(req.url).pathname.startsWith('/api/poll');
    if (req.method !== (poll ? 'POST' : 'GET')) return json({ error: 'method' }, 405);
    const from = req.headers.get('Origin') || req.headers.get('Referer') || '';
    if (req.headers.get('Sec-Fetch-Site') !== 'same-origin' && !SITE.test(from)) return json({ error: 'origin' }, 403);   // not a browser on our own pages
    if (poll) return (await overLimit(req, Date.now(), 40, 'pl')) ? json({ error: 'rate' }, 429) : tally(req, env);
    if (new URL(req.url).pathname.startsWith('/api/fac')) return facility(req, ctx);
    const q = normalise(new URL(req.url).searchParams.get('json'));
    if (!q) return json({ error: 'request' }, 400);

    const body = JSON.stringify(q);
    const key = new Request('https://eurofuelprices.com/api/route/c?j=' + encodeURIComponent(body));
    const hit = await caches.default.match(key);
    if (hit) return new Response(hit.body, { status: 200, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-cache': 'HIT' } });

    if (await overLimit(req) || await overLimit(req, Date.now(), UP_MAX, 'ug', 'all')) return json({ error: 'rate' }, 429, { 'retry-after': '60' });   // before any upstream call; cache hits above are free
    let text = null, src = 'valhalla';
    try {
      const r = await fetch(UPSTREAM + '?json=' + encodeURIComponent(body), { headers: { 'user-agent': 'eurofuelprices.com route proxy' }, signal: AbortSignal.timeout(12000) });
      if (r.ok) text = await r.text();
      if (text != null && !validRoute(text)) text = null;           // 200 with an error or empty body: try the backup, never cache it
    } catch (_) { text = null; }
    if (text == null && env.ORS_KEY) {            // backup router, only when the secret ORS_KEY is set (wrangler secret put ORS_KEY)
      try {
        const r = await fetch(ORS_URL, { method: 'POST', headers: { 'content-type': 'application/json', authorization: env.ORS_KEY }, body: JSON.stringify(orsBody(q)), signal: AbortSignal.timeout(12000) });
        if (r.ok) { const t = JSON.stringify(orsToValhalla(await r.json())); if (validRoute(t)) { text = t; src = 'ors'; } }
      } catch (_) {}
    }
    if (text == null) return json({ error: 'upstream' }, 502);   // never cached: the client falls back to its own router chain
    ctx.waitUntil(caches.default.put(key, new Response(text, { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=' + TTL } })));
    return new Response(text, { status: 200, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-cache': 'MISS', 'x-src': src } });
  },
};
