// Run: node tools/test_route_worker.mjs   (needs Node 18+)
import assert from 'node:assert/strict';
import w, { validFac, validRoute, normalise, facQuery, tally, EVENTS, POLL, DIMS, stats } from '../worker/route/index.mjs';

const ok = { locations: [{ lat: 55.6049, lon: 13.0038 }, { lat: 53.5511, lon: 9.9937 }], alternates: 2 };
const n = normalise(JSON.stringify(ok));
assert.deepEqual(n.locations, [{ lat: 55.605, lon: 13.004 }, { lat: 53.551, lon: 9.994 }]);   // rounded to ~100 m
assert.equal(n.alternates, 2); assert.equal(n.costing, 'auto');
assert.equal(normalise(JSON.stringify({ ...ok, alternates: 99 })).alternates, 2);           // capped
assert.equal(normalise('not json'), null);
assert.equal(normalise(JSON.stringify({ locations: [ok.locations[0]] })), null);              // needs at least two points
const mid = { lat: 54.3, lon: 11.0 }, v3 = normalise(JSON.stringify({ locations: [ok.locations[0], mid, ok.locations[1]], alternates: 2 }));
assert.equal(v3.locations.length, 3); assert.equal(v3.alternates, 0);                          // one via stop: allowed, no alternatives
const v6 = normalise(JSON.stringify({ locations: [ok.locations[0], mid, mid, mid, mid, ok.locations[1]], alternates: 2 }));
assert.equal(v6.locations.length, 6); assert.equal(v6.alternates, 0);                          // four via stops (the Route tab's maximum): allowed
assert.equal(normalise(JSON.stringify({ locations: [ok.locations[0], mid, mid, mid, mid, mid, ok.locations[1]] })), null);   // more than four via stops: refused
assert.equal(normalise(JSON.stringify({ locations: [ok.locations[0], { lat: 40.7, lon: -74 }, ok.locations[1]] })), null);   // a via stop outside Europe: refused
assert.equal(normalise(JSON.stringify({ locations: [{ lat: 40.7, lon: -74 }, ok.locations[1]] })), null);   // outside Europe
assert.equal(normalise(JSON.stringify({ locations: [{ lat: '55', lon: '13' }, ok.locations[1]] })), null); // strings refused
assert.equal(Object.keys(normalise(JSON.stringify({ ...ok, costing: 'bus', date_time: 1 }))).sort().join(), 'alternates,costing,directions_type,locations');  // no pass-through

// fetch handler with a fake cache and a fake upstream
const store = new Map(); let upstream = 0, mode = 'ok';
globalThis.caches = { default: { match: async k => store.get(k.url) && new Response(store.get(k.url)), put: async (k, r) => { store.set(k.url, await r.text()); }, delete: async k => store.delete(k.url) } };
globalThis.fetch = async () => { upstream++; return mode === 'ok' ? new Response('{"trip":{"status":0,"legs":[{"shape":"abc"}]}}') : new Response('x', { status: 500 }); };
const pending = []; const ctx = { waitUntil: p => pending.push(p) };
const call = (h, url) => w.fetch(new Request(url, { headers: h }), {}, ctx);
const url = 'https://eurofuelprices.com/api/route?json=' + encodeURIComponent(JSON.stringify(ok));

assert.equal((await call({}, url)).status, 403);                                              // no site header
assert.equal((await call({ Referer: 'https://evil.example/' }, url)).status, 403);
assert.equal((await call({ 'Sec-Fetch-Site': 'same-origin' }, 'https://eurofuelprices.com/api/route?json=x')).status, 400);
let r = await call({ 'Sec-Fetch-Site': 'same-origin' }, url);
assert.equal(r.status, 200); assert.equal(r.headers.get('x-cache'), 'MISS'); assert.equal(upstream, 1); await Promise.all(pending);
r = await call({ Referer: 'https://eurofuelprices.com/' }, url);
assert.equal(r.headers.get('x-cache'), 'HIT'); assert.equal(upstream, 1);                    // second call served from cache
mode = 'fail'; store.clear();
assert.equal((await call({ 'Sec-Fetch-Site': 'same-origin' }, url)).status, 502);
assert.equal([...store.keys()].filter(k => !k.includes('/rl/') && !k.includes('/ug/')).length, 0);                    // failures are not cached (rate counters are not routes)
// rate limit: more than RL_MAX uncached requests from one visitor in a minute -> 429, before the upstream is called again
store.clear(); mode = 'ok'; upstream = 0;
const via = (ip, i) => call({ 'Sec-Fetch-Site': 'same-origin', 'CF-Connecting-IP': ip }, 'https://eurofuelprices.com/api/route?json=' + encodeURIComponent(JSON.stringify({ ...ok, locations: [{ lat: 55.6 + i / 1000, lon: 13.0 }, ok.locations[1]] })));
for (let i = 0; i < 20; i++) assert.equal((await via('1.2.3.4', i)).status, 200);
const before = upstream; r = await via('1.2.3.4', 99);
assert.equal(r.status, 429); assert.equal(r.headers.get('retry-after'), '60'); assert.equal(upstream, before);
assert.equal((await via('5.6.7.8', 0)).status, 200);                                          // another visitor is not affected
// global ceiling: a script that spreads requests over many addresses still cannot use us as an open relay (UP_MAX = 120 uncached calls a minute, all visitors)
store.clear(); upstream = 0;
for (let i = 0; i < 120; i++) assert.equal((await via('10.0.' + (i >> 8) + '.' + (i & 255), i)).status, 200);
const before2 = upstream; r = await via('10.9.9.9', 500);
assert.equal(r.status, 429); assert.equal(upstream, before2);                                  // 121st: refused before the upstream is called
assert.equal((await via('10.9.9.8', 0)).status, 200);                                         // a route that is already in the cache is still served
store.clear();
assert.equal((await w.fetch(new Request(url, { method: 'POST' }), {}, ctx)).status, 405);
// ── ORS backup: conversion to the Valhalla shape the app reads
import { orsToValhalla } from '../worker/route/index.mjs';
const decode6 = s => { const o = []; let i = 0, a = 0, b = 0; const n = () => { let c, sh = 0, r = 0; do { c = s.charCodeAt(i++) - 63; r |= (c & 31) << sh; sh += 5; } while (c >= 32); return (r & 1) ? ~(r >> 1) : (r >> 1); }; while (i < s.length) { a += n(); b += n(); o.push([a / 1e6, b / 1e6]); } return o; };
const coords = [[13.0038, 55.6049], [12.9, 55.0], [11.0, 54.1], [9.9937, 53.5511]];                 // [lon, lat]
const ors = { features: [{ geometry: { coordinates: coords }, properties: { summary: { distance: 374.2, duration: 16000 },
  segments: [{ steps: [{ distance: 100, duration: 4000, way_points: [0, 1] }, { distance: 40, duration: 6000, way_points: [1, 2] }, { distance: 234.2, duration: 6000, way_points: [2, 3] }] }],
  extras: { waytypes: { values: [[0, 1, 1], [1, 2, 9], [2, 3, 1]] }, tollways: { values: [[0, 3, 0]] } } } }] };
const v = orsToValhalla(ors), leg = v.trip.legs[0];
assert.equal(v.trip.status, 0); assert.equal(v.trip.summary.length, 374.2); assert.equal(v.trip.summary.time, 16000);
assert.equal(leg.summary.has_ferry, true); assert.equal(v.trip.summary.has_toll, false);
assert.deepEqual(leg.maneuvers.map(m => m.ferry), [false, true, false]);                              // ferry step flagged
assert.deepEqual(leg.maneuvers.map(m => m.highway), [true, false, true]);                             // 90 km/h, 24 km/h, 140 km/h
const back = decode6(leg.shape); assert.equal(back.length, 4);
back.forEach(([la, lo], i) => { assert.ok(Math.abs(la - coords[i][1]) < 1e-6 && Math.abs(lo - coords[i][0]) < 1e-6); });   // polyline6 round trip

// fallback order: Valhalla first, ORS only when Valhalla fails and the secret exists
const seen = []; store.clear(); pending.length = 0;
globalThis.fetch = async (u, o) => { seen.push(String(u).includes('heigit') ? 'ors' : 'valhalla'); return String(u).includes('heigit') ? new Response(JSON.stringify(ors)) : new Response('x', { status: 503 }); };
const sameSite = { 'Sec-Fetch-Site': 'same-origin' };
assert.equal((await w.fetch(new Request(url, { headers: sameSite }), {}, ctx)).status, 502);          // no secret: no ORS call
assert.deepEqual(seen, ['valhalla']);
seen.length = 0; r = await w.fetch(new Request(url, { headers: sameSite }), { ORS_KEY: 'k' }, ctx);
assert.equal(r.status, 200); assert.equal(r.headers.get('x-src'), 'ors'); assert.deepEqual(seen, ['valhalla', 'ors']);
assert.equal(JSON.parse(await r.text()).trip.legs[0].summary.has_ferry, true);
// facilities proxy: fixed query, rounded cell, first working mirror, cached a week, bad input refused
assert.equal(facQuery(40.7, -74), null); assert.equal(facQuery(NaN, 10), null);
assert.match(facQuery(55.60491, 13.00381).q, /around:200,55\.605,13\.004/);
store.clear(); pending.length = 0; seen.length = 0;
globalThis.fetch = async (u) => { seen.push(String(u).split('/')[2]); return String(u).includes('overpass.openstreetmap.fr') ? new Response('x', { status: 504 }) : new Response(JSON.stringify({ elements: [{ lat: 1, lon: 2, tags: { amenity: 'cafe' } }] })); };
const furl = 'https://eurofuelprices.com/api/fac?la=55.6049&lo=13.0038';
r = await w.fetch(new Request(furl, { headers: sameSite }), {}, ctx);
assert.equal(r.status, 200); assert.equal(r.headers.get('x-cache'), 'MISS'); assert.deepEqual(seen, ['overpass.openstreetmap.fr', 'overpass-api.de']);   // first mirror failed, second answered
assert.equal(JSON.parse(await r.text()).elements.length, 1);
await Promise.all(pending);
seen.length = 0; r = await w.fetch(new Request(furl, { headers: sameSite }), {}, ctx);
assert.equal(r.headers.get('x-cache'), 'HIT'); assert.deepEqual(seen, []);
assert.equal((await w.fetch(new Request('https://eurofuelprices.com/api/fac?la=1&lo=1', { headers: sameSite }), {}, ctx)).status, 400);
assert.equal((await w.fetch(new Request(furl), {}, ctx)).status, 403);                         // not from our pages
// all mirrors down: 502, and the same cell is not searched again right away
store.clear(); pending.length = 0; seen.length = 0;
globalThis.fetch = async (u) => { seen.push(String(u).split('/')[2]); return new Response('x', { status: 502 }); };
assert.equal((await w.fetch(new Request(furl, { headers: sameSite }), {}, ctx)).status, 502); await Promise.all(pending);
const calls = seen.length; assert.equal(calls, 5);
assert.equal((await w.fetch(new Request(furl, { headers: sameSite }), {}, ctx)).status, 502); assert.equal(seen.length, calls);   // guard: no new upstream calls
// every mirror attempt counts against the shared upstream ceiling: with 117 used, the pre-check makes 118 and the 2nd and 3rd mirror 119 and 120, the 4th is refused
store.clear(); pending.length = 0; seen.length = 0;
store.set('https://eurofuelprices.com/api/route/ug/all/' + Math.floor(Date.now() / 60000), '117');
assert.equal((await w.fetch(new Request(furl, { headers: sameSite }), {}, ctx)).status, 502); await Promise.all(pending);
assert.equal(seen.length, 3);
// /open-data/*: always fetched under a 10-minute cache key, never older than that, served with a short max-age
{
  const urls = []; globalThis.fetch = async (u) => { urls.push(String(u)); return new Response('a,b', { status: 200, headers: { age: '40000', 'cache-control': 'max-age=14400' } }); };
  const od = await w.fetch(new Request('https://eurofuelprices.com/open-data/national-averages.csv'), {}, ctx);
  assert.equal(od.status, 200); assert.equal(await od.text(), 'a,b');
  assert.match(urls[0], /national-averages\.csv\?_=\d+$/); assert.equal(od.headers.get('cache-control'), 'public, max-age=600'); assert.equal(od.headers.get('age'), null);
  assert.equal((await w.fetch(new Request('https://eurofuelprices.com/open-data/x.csv', { method: 'POST' }), {}, ctx)).status, 405);
  urls.length = 0; await w.fetch(new Request('https://eurofuelprices.com/open-data/national-averages.csv?bust=123&_=9'), {}, ctx);
  assert.match(urls[0], /national-averages\.csv\?_=\d+$/); assert.ok(!urls[0].includes('bust'));   // visitor's query string is dropped
  globalThis.fetch = async () => new Response('nope', { status: 404 });
  assert.equal((await w.fetch(new Request('https://eurofuelprices.com/open-data/missing.csv'), {}, ctx)).headers.get('cache-control'), 'no-store');   // errors are not cached
}
// counters: only whitelisted names, POST only, same-origin only, one upsert each
const dbCalls = []; const env2 = { DB: { prepare: sql => ({ bind: (...a) => ({ run: async () => { dbCalls.push([sql.split(' ')[2], ...a]); } }) }) } };
const post = (q, h = sameSite) => w.fetch(new Request('https://eurofuelprices.com/api/poll?' + q, { method: 'POST', headers: h }), env2, ctx);
store.clear(); pending.length = 0;
assert.equal((await post('e=route_planned')).status, 204); assert.equal(dbCalls[0][0], 'events'); assert.match(dbCalls[0][1], /^\d{4}-\d{2}-\d{2}$/); assert.equal(dbCalls[0][2], 'route_planned');
assert.equal(dbCalls[0][3], 20000);                                                             // daily cap per counter row (bound into "... DO UPDATE SET n = n + 1 WHERE n < ?")
assert.equal((await post('q=use&a=route')).status, 204); assert.deepEqual(dbCalls[1], ['poll', 'use', 'route', 5000]);
const capSql = []; await tally(new Request('https://eurofuelprices.com/api/poll?e=visit', { method: 'POST' }), { DB: { prepare: s => { capSql.push(s); return { bind: () => ({ run: async () => {} }) }; } } });
assert.match(capSql[0], /DO UPDATE SET n = n \+ 1 WHERE n < \?/);                              // the cap is enforced by the database, not by a read-then-write
assert.equal((await post('e=drop_table')).status, 400); assert.equal((await post('q=use&a=hack')).status, 400); assert.equal((await post('q=zzz&a=route')).status, 400);
assert.equal((await post('e=route_planned', {})).status, 403);                                  // not from our pages
assert.equal((await w.fetch(new Request('https://eurofuelprices.com/api/poll?e=route_planned', { headers: sameSite }), env2, ctx)).status, 405);   // GET refused
assert.equal(dbCalls.length, 2); assert.ok(EVENTS.has('trip_calc') && EVENTS.has('fb_follow_click') && EVENTS.has('visit') && EVENTS.has('visit_fb') && POLL.next.includes('alerts'));
store.clear(); let last; for (let i = 0; i < 41; i++) last = await post('e=nearby_used');
assert.equal(last.status, 429);                                                                  // 40 a minute per visitor
// events with one dimension from a fixed list; the search text and anything else is never accepted
store.clear(); dbCalls.length = 0;
assert.equal((await post('e=fuel_filter&d=diesel')).status, 204); assert.equal(dbCalls[0][2], 'fuel_filter:diesel');
assert.equal((await post('e=country_view&d=SE')).status, 204); assert.equal(dbCalls[1][2], 'country_view:SE');
assert.equal((await post('e=nav_go&d=waze')).status, 204); assert.equal((await post('e=search_used')).status, 204); assert.equal((await post('e=app_installed')).status, 204);
assert.equal((await post('e=fuel_filter&d=hamburg')).status, 400);                               // free text refused
assert.equal((await post('e=fuel_filter')).status, 400);                                          // a dimension event needs its dimension
assert.equal((await post('e=search_used&d=berlin')).status, 400);                                 // a plain event takes no dimension
assert.equal(dbCalls.length, 5); assert.ok(DIMS.country_view.includes('DE') && DIMS.fuel_filter.includes('all'));
// stats export: token required, constant answer shape
const sdb = { DB: { prepare: sql => ({ bind: (...a) => ({ all: async () => ({ results: [{ day: '2026-11-17', name: 'visit', n: 3 }] }) }), all: async () => ({ results: [{ q: 'use', a: 'route', n: 1 }] }) }) }, STATS_TOKEN: 'secret-token' };
const getStats = h => w.fetch(new Request('https://eurofuelprices.com/api/stats?days=30', { headers: h }), sdb, ctx);
assert.equal((await getStats({})).status, 401); assert.equal((await getStats({ Authorization: 'Bearer wrong-token' })).status, 401);
const okRes = await getStats({ Authorization: 'Bearer secret-token' }); assert.equal(okRes.status, 200);
const okBody = await okRes.json(); assert.equal(okBody.events[0].name, 'visit'); assert.equal(okBody.poll[0].a, 'route');
assert.equal((await w.fetch(new Request('https://eurofuelprices.com/api/stats', { headers: { Authorization: 'Bearer x' } }), { DB: sdb.DB }, ctx)).status, 401);   // no secret set: always closed
assert.equal((await getStats({ Authorization: 'Bearer secret-token-longer' })).status, 401);   // different length: still a plain 401
store.clear(); let st; for (let i = 0; i < 11; i++) st = await getStats({ Authorization: 'Bearer wrong-token' });
assert.equal(st.status, 429);                                                                   // guessing is throttled before the token check
store.clear();
store.clear(); let last2; for (let i = 0; i < 41; i++) last2 = await post('e=nearby_used');
assert.equal(last2.status, 429);
// the old Where-to-charge page is gone: its origin and its events are refused
store.clear(); dbCalls.length = 0;
assert.equal((await post('e=visit', { Origin: 'https://thorstengru.github.io' })).status, 403);
assert.equal((await post('e=wtc_visit')).status, 400); assert.equal((await post('e=wtc_car&d=bev')).status, 400);
assert.equal(dbCalls.length, 0);
// a failing database (free-plan quota used up) never turns the counter into an error page
const failing = { DB: { prepare: () => ({ bind: () => ({ run: async () => { throw new Error('D1 quota'); } }) }) } };
assert.equal((await w.fetch(new Request('https://eurofuelprices.com/api/poll?e=visit', { method: 'POST', headers: { Origin: 'https://eurofuelprices.com' } }), failing, ctx)).status, 204);
assert.equal((await w.fetch(new Request('https://eurofuelprices.com/api/poll?e=nope', { method: 'POST', headers: { Origin: 'https://eurofuelprices.com' } }), failing, ctx)).status, 400);   // bad names are still refused
console.log('test_route_worker: all passed');

// I-6: only well-formed upstream bodies are cached
assert.equal(validFac('{"elements":[{"id":1}]}'), 'full');
assert.equal(validFac('{"elements":[]}'), 'empty');
assert.equal(validFac('{"elements":[],"remark":"runtime error: Query timed out"}'), null);   // Overpass timeout is not "no facilities"
assert.equal(validFac('{"error":"x"}'), null); assert.equal(validFac('nope'), null); assert.equal(validFac('null'), null);
assert.equal(validRoute('{"trip":{"legs":[{"shape":"abc"}]}}'), true);
assert.equal(validRoute('{"trip":{"status":0}}'), false); assert.equal(validRoute('{"error":"x"}'), false); assert.equal(validRoute('{"trip":{"legs":[{"shape":""}]}}'), false);
assert.equal(validRoute('x'.repeat(2e6 + 1)), false);
console.log('validFac/validRoute ok');
