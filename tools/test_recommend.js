// Tests for the one-recommendation rule in web/app.js (REC-PURE block).  node tools/test_recommend.js
const fs = require('fs'), assert = require('assert'), eq = assert.strictEqual;
const m = fs.readFileSync(__dirname + '/../web/app.js', 'utf8').match(/\/\/ REC-PURE-BEGIN[^\n]*\n([\s\S]*?)\/\/ REC-PURE-END/); assert(m, 'pure block not found');
const { recPick, recOfficial } = new Function(m[1] + '; return { recPick, recOfficial };')();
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
eq(recOfficial('AT', { source: 'e-control.at' }, { updated_at: null }, now), true);
eq(recOfficial('FR', { source: 'data.economie.gouv.fr' }, { updated_at: ago(24) }, now), true);
eq(recOfficial('FR', { source: 'data.economie.gouv.fr' }, { updated_at: ago(100) }, now), false);
eq(recOfficial('PT', { source: 'dgeg.gov.pt' }, { updated_at: ago(70) }, now), true); eq(recOfficial('PT', { source: 'dgeg.gov.pt' }, { updated_at: ago(80) }, now), false);
eq(recOfficial('IT', { source: 'mimit.gov.it' }, { updated_at: ago(160) }, now), true); eq(recOfficial('IT', { source: 'mimit.gov.it' }, { updated_at: ago(170) }, now), false);
eq(recOfficial('SE', { source: 'bensinpriser.nu' }, { updated_at: ago(1) }, now), false);
console.log('recommendation tests ok');
