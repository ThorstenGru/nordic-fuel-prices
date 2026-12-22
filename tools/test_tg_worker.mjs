// Run: node tools/test_tg_worker.mjs   (needs Node 18+). Telegram bot for Belgium: parsing, privacy rounding, commands, auth of webhook and job API.
import assert from 'node:assert/strict';
import w from '../worker/route/index.mjs';
import { parse, roundLoc, inBelgium, langOf, expires, handle, webhook, jobApi } from '../worker/route/tg.mjs';

// pure helpers
assert.equal(roundLoc(51.0549), 51.06); assert.equal(roundLoc(3.7149), 3.72); assert.equal(roundLoc(51.0449), 51.04);   // 0.02 degree grid
assert.ok(inBelgium(51.05, 3.72)); assert.ok(!inBelgium(52.37, 4.9)); assert.ok(!inBelgium('51', 3)); assert.ok(!inBelgium(NaN, 3));   // Amsterdam and strings refused
assert.equal(langOf('fr-BE'), 'fr'); assert.equal(langOf('en'), 'en'); assert.equal(langOf('nl'), 'nl'); assert.equal(langOf('de'), 'nl'); assert.equal(langOf(undefined), 'nl');
assert.equal(expires('2026-12-21'), '2027-03-21');
const msg = (text, extra) => ({ message: { chat: { id: 7, type: 'private' }, from: { language_code: 'nl' }, text, ...extra } });
assert.equal(parse({ message: { chat: { id: 7, type: 'group' }, text: '/start' } }), null);           // groups are ignored
assert.equal(parse({ edited_message: {} }), null);
assert.equal(parse(msg('/start@EfpBot')).type, 'start');
assert.equal(parse(msg('/RADIUS 12')).n, 12); assert.ok(Number.isNaN(parse(msg('/radius abc')).n));
assert.equal(parse(msg('hallo')).type, 'help');
assert.deepEqual([parse(msg(undefined, { location: { latitude: 51.05, longitude: 3.72 } })).type], ['loc']);

// fake D1: the few statements the bot uses
const rows = new Map();
const db = { prepare(sql) {
  return { all: async () => ({ results: [...rows.values()].filter(r => r.fuel && r.lat != null) }), bind(...a) { return {
    first: async () => rows.get(a[0]) || null,
    run: async () => {
      if (sql.startsWith('INSERT')) { const [id, la, lo, lang, since] = a; const old = rows.get(id);
        rows.set(id, old ? { ...old, lat: a[5], lon: a[6], base: null, sent_day: null, since: a[7], warned: 0 } : { chat_id: id, lat: la, lon: lo, fuel: null, radius: 5, lang, base: null, sent_day: null, since, warned: 0 }); }
      else if (sql.startsWith('DELETE')) rows.delete(a[0]);
      else if (sql.startsWith('UPDATE subs SET fuel')) Object.assign(rows.get(a[1]), { fuel: a[0], base: null, sent_day: null });
      else if (sql.startsWith('UPDATE subs SET radius')) Object.assign(rows.get(a[1]), { radius: a[0], base: null, sent_day: null });
      else if (sql.startsWith('UPDATE subs SET since')) Object.assign(rows.get(a[1]), { since: a[0], warned: 0 });
      else if (sql.startsWith('UPDATE subs SET base')) Object.assign(rows.get(a[3]), { base: a[0], sent_day: a[1], warned: a[2] });
      return {};
    } }; } };
}, batch: async st => { for (const s of st) await s.run(); } };
const sent = []; globalThis.fetch = async (url, init) => { sent.push({ url, body: JSON.parse(init.body) }); return new Response('{}'); };
const env = { DB: db, TG_BOT_TOKEN: 'T', TG_WEBHOOK_SECRET: 'wh', TG_JOB_SECRET: 'job' };
const NOW = Date.parse('2026-12-21T10:00:00Z');
const last = () => sent[sent.length - 1];

await handle(msg('/start'), env, NOW);
assert.match(last().body.text, /Hallo/); assert.ok(last().url.includes('/botT/sendMessage'));
await handle(msg(undefined, { location: { latitude: 52.37, longitude: 4.9 } }), env, NOW);          // Amsterdam
assert.match(last().body.text, /alleen België/); assert.equal(rows.size, 0);                           // refused, nothing stored
await handle(msg(undefined, { location: { latitude: 51.0549, longitude: 3.7149 } }), env, NOW);
assert.equal(rows.get(7).lat, 51.06); assert.equal(rows.get(7).lon, 3.72);                             // stored rounded, never exact
assert.match(last().body.text, /Welke brandstof/); assert.equal(last().body.reply_markup.inline_keyboard[0].length, 2);
await handle({ callback_query: { id: 'c1', data: 'f:diesel', message: { chat: { id: 7, type: 'private' } }, from: { language_code: 'nl' } } }, env, NOW);
assert.equal(rows.get(7).fuel, 'diesel'); assert.match(last().body.text, /Klaar: Diesel, straal 5 km/);
await handle({ callback_query: { id: 'c2', data: 'f:hack', message: { chat: { id: 7, type: 'private' } } } }, env, NOW);
assert.equal(rows.get(7).fuel, 'diesel');                                                              // unknown callback data ignored
await handle(msg('/radius 99'), env, NOW); assert.equal(rows.get(7).radius, 5); assert.match(last().body.text, /2 tot 20/);
await handle(msg('/radius 10'), env, NOW); assert.equal(rows.get(7).radius, 10);
await handle(msg('/status'), env, NOW); assert.match(last().body.text, /Diesel, straal 10 km, rond 51.06, 3.72.*2027-03-21/);
await handle(msg('/renew'), env, NOW + 864e5 * 30); assert.equal(rows.get(7).since, '2027-01-20');
await handle(msg('/stop'), env, NOW); assert.equal(rows.size, 0); assert.match(last().body.text, /Alles gewist/);   // delete at once
await handle(msg('/status'), env, NOW); assert.match(last().body.text, /nog geen alert/);

// webhook authentication
const post = (hdr, body = '{}') => new Request('https://eurofuelprices.com/api/tg', { method: 'POST', headers: hdr, body });
assert.equal((await webhook(post({}), env)).status, 401);
assert.equal((await webhook(post({ 'X-Telegram-Bot-Api-Secret-Token': 'wrong' }), env)).status, 401);
assert.equal((await webhook(post({ 'X-Telegram-Bot-Api-Secret-Token': 'wh' }, 'not json'), env)).status, 200);   // bad body: still 200, Telegram must not retry
assert.equal((await webhook(post({ 'X-Telegram-Bot-Api-Secret-Token': 'wh' }), { ...env, TG_WEBHOOK_SECRET: '' })).status, 401);   // no secret configured: closed

// job API
rows.set(9, { chat_id: 9, lat: 51.06, lon: 3.72, fuel: 'p95', radius: 5, lang: 'nl', base: null, sent_day: null, since: '2026-12-01', warned: 0 });
rows.set(10, { chat_id: 10, lat: 51.06, lon: 3.72, fuel: null, radius: 5, lang: 'nl', base: null, sent_day: null, since: '2026-12-01', warned: 0 });
const job = (path, method, auth, body) => jobApi(new Request('https://eurofuelprices.com' + path, { method, headers: auth ? { Authorization: auth } : {}, body: body && JSON.stringify(body) }), env, path);
assert.equal((await job('/api/tg/subs', 'GET', null)).status, 401);
assert.equal((await job('/api/tg/subs', 'GET', 'Bearer nope')).status, 401);
const list = await (await job('/api/tg/subs', 'GET', 'Bearer job')).json();
assert.deepEqual(list.rows.map(r => r.chat_id), [9]);                                                  // rows without a fuel are not checked
assert.equal((await job('/api/tg/done', 'POST', 'Bearer job', { rows: [{ chat_id: 9, base: 'x', sent_day: null, warned: 0 }] })).status, 400);
assert.equal((await job('/api/tg/done', 'POST', 'Bearer job', { rows: [{ chat_id: 9, base: 2.01, sent_day: '2026-12-21', warned: 1 }], drop: [10] })).status, 200);
assert.deepEqual([rows.get(9).base, rows.get(9).sent_day, rows.get(9).warned, rows.has(10)], [2.01, '2026-12-21', 1, false]);
assert.equal((await job('/api/tg/done', 'GET', 'Bearer job')).status, 405);

// routing in the main Worker: the webhook needs no Origin, the job API is rate limited and closed
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
assert.equal((await w.fetch(new Request('https://eurofuelprices.com/api/tg', { method: 'POST', body: '{}' }), env, {})).status, 401);
assert.equal((await w.fetch(new Request('https://eurofuelprices.com/api/tg/subs'), env, {})).status, 401);
console.log('tg worker: ok');
