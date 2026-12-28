// Tests for the one-recommendation rule in web/app.js (REC-PURE block).  node tools/test_recommend.js
const fs = require('fs'), assert = require('assert'), eq = assert.strictEqual;
const m = fs.readFileSync(__dirname + '/../web/app.js', 'utf8').match(/\/\/ REC-PURE-BEGIN[^\n]*\n([\s\S]*?)\/\/ REC-PURE-END/); assert(m, 'pure block not found');
const { recPick, recCheck, nearPick, recOfficial } = new Function(m[1] + '; return { recPick, recCheck, nearPick, recOfficial };')();
const x = (km, price) => ({ s: { id: km + '-' + price }, km, p: { price } });
let r = recPick([x(0.3, 1.969), x(1, 1.899), x(9.6, 1.871)], 50, 0.07);          // the cheapest pump is too far, the middle one wins
eq(r.drive, true); eq(r.pick.km, 1); assert(r.save > 3 && r.save < 4);
r = recPick([x(1.3, 1.834), x(5.6, 1.819), x(3, 1.9)], 50, 0.07);                 // cheaper pump exists, the detour eats the gain
eq(r.drive, false); eq(r.pick.km, 1.3); eq(r.cheaper.km, 5.6);
r = recPick([x(1, 1.8), x(2, 1.8), x(3, 1.9)], 50, 0.07); eq(r.pick.km, 1); eq(r.cheaper, null);   // nearest is also the cheapest
r = recPick([x(0.1, 1.9), x(0.5, 1.87), x(3, 1.9)], 50, 0.07); eq(r.drive, false);                 // about 1.40 EUR: below the 2 EUR floor
eq(recPick([x(1, 1.8), x(2, 1.7)], 50, 0.07), null);                              // too few checked prices
const now = Date.parse('2026-12-23T12:00:00Z'), ago = h => new Date(now - h * 3600000).toISOString();
eq(recOfficial('DE', { source: 'tankerkoenig.de (MTS-K)' }, { source: 'tankerkoenig', checked_at: ago(6) }, now), true);
eq(recOfficial('DE', { source: 'tankerkoenig.de (MTS-K)' }, { source: 'tankerkoenig', checked_at: ago(13) }, now), false);
eq(recOfficial('DE', { source: 'tankerkoenig.de (MTS-K)' }, { source: 'anwb' }, now), false);
eq(recOfficial('DE', { source: 'anwb.nl (ANWB POI API)' }, {}, now), false);
{ const cut = Date.parse('2026-12-31T23:00:00Z'), p = ms => ({ source: 'tankerkoenig', checked_at: new Date(ms).toISOString() });   // read before the tax cut ended: valid until midnight, not after
  eq(recOfficial('DE', {}, p(cut - 36e5), cut - 1), true); eq(recOfficial('DE', {}, p(cut - 36e5), cut), false); eq(recOfficial('DE', {}, p(cut), cut), true); }
eq(recOfficial('AT', { source: 'e-control.at' }, { updated_at: null }, now), true);
eq(recOfficial('FR', { source: 'data.economie.gouv.fr' }, { updated_at: ago(24) }, now), true);
eq(recOfficial('FR', { source: 'data.economie.gouv.fr' }, { updated_at: ago(100) }, now), false);
eq(recOfficial('PT', { source: 'dgeg.gov.pt' }, { updated_at: ago(70) }, now), true); eq(recOfficial('PT', { source: 'dgeg.gov.pt' }, { updated_at: ago(80) }, now), false);
eq(recOfficial('IT', { source: 'mimit.gov.it' }, { updated_at: ago(160) }, now), true); eq(recOfficial('IT', { source: 'mimit.gov.it' }, { updated_at: ago(170) }, now), false);
eq(recOfficial('SE', { source: 'bensinpriser.nu' }, { updated_at: ago(1) }, now), false);
(async () => {
  const L = [x(1, 1.904), x(4, 1.83), x(16, 1.70), x(5, 1.9)];                     // Lisbon: the cheapest pump is across the bridge
  let n = 0; const road = m => async y => { n++; return m[y.p.price] ?? y.km; };
  let q = await recCheck(L, 50, 0.07, road({ 1.7: Infinity })); eq(q.drive, true); eq(q.pick.p.price, 1.83);        // toll or ferry: never named
  q = await recCheck(L, 50, 0.07, road({ 1.7: 40 })); eq(q.pick.p.price, 1.83); eq(L[2].km, 16);                    // far longer by road; the input stays untouched
  q = await recCheck(L, 50, 0.07, road({ 1.7: Infinity, 1.83: Infinity })); eq(q.drive, false); eq(q.pick.km, 1); eq(q.blocked, true);   // "also the cheapest" would be untrue
  q = await recCheck([x(1, 1.8), x(2, 1.8), x(3, 1.9)], 50, 0.07, road({})); eq(q.blocked, false);
  eq(await recCheck(L, 50, 0.07, async () => Infinity), null);
  n = 0; eq(await recCheck(Array.from({ length: 40 }, (_, i) => x(1 + i / 10, 1.9)), 50, 0.07, async () => { n++; return Infinity; }), null); eq(n, 6);   // bounded
  q = await recCheck(Array.from({ length: 40 }, (_, i) => x(1 + i / 10, i === 30 ? 1.7 : 1.9)), 50, 0.07, async y => y.km * 1.8); eq(q.drive, true); eq(q.pick.p.price, 1.7);   // dense city, every road longer than estimated
  q = await recCheck([x(1, 2), ...Array.from({ length: 20 }, (_, i) => x(6 + i / 10, 1.8 - i / 500))], 50, 0.07, async y => y.km + (y.km > 2 ? 9 : 0)); eq(q.drive, true); assert(q.pick.ok && q.near.ok);      // limit reached: a checked one
  await assert.rejects(recCheck(L, 50, 0.07, async () => { throw new Error('down'); }));
  // best price nearby: s = position on a line in km
  const y = (at, price) => ({ s: { at }, km: Math.abs(at), p: { price } }), gap = (a, b) => Math.abs(a.at - b.at);
  const hull = [y(13.8, 1.528), y(14.5, 1.53), y(-6, 1.569), y(-13, 1.569), y(1, 1.65)]; n = 0;
  q = await nearPick(hull, 19.5, async z => { n++; return z.s.at > 10 ? 40 : z.km * 1.3; }, gap); eq(q.s.at, -6); eq(n, 2);         // over the bridge: out, its neighbour not even asked for
  q = await nearPick([y(0.7, 1.72), y(-3, 1.72), y(9, 1.72)], 19.5, async z => z.s.at === 0.7 ? 6.4 : z.km * 1.3, gap); eq(q.s.at, -3);      // same price: nearest by road
  n = 0; eq(await nearPick(Array.from({ length: 30 }, (_, i) => y(3 * i, 1.5 + i / 100)), 19.5, async () => { n++; return Infinity; }, gap), null); eq(n, 6);
  console.log('recommendation tests ok');
})().catch(e => { console.error(e); process.exit(1); });
