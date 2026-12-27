// web/elpris.html: its copied tariff functions must equal app.js, and the month must match a real invoice.  node tools/test_elpris_page.js
const fs = require('fs'), assert = require('assert');
const read = f => fs.readFileSync(__dirname + '/../web/' + f, 'utf8').split('\r\n').join('\n');
const page = read('elpris.html'), app = new Set(read('app.js').match(/\/\/ TF-PURE-BEGIN[^\n]*\n([\s\S]*?)\/\/ TF-PURE-END/)[1].split('\n'));
const cut = n => page.match(new RegExp(`// ${n}-BEGIN[^\\n]*\\n([\\s\\S]*?)// ${n}-END`))[1];
for (const l of cut('EL-COPY').split('\n')) assert(app.has(l), 'elpris.html differs from app.js: ' + l);
const { TF_DEFAULT, elMonth, elBasis, elRows, ES_RATE, esDec, esPay, elParts, elOffer, elHist } = new Function(cut('EL-COPY') + cut('EL-PAGE') + '; return { TF_DEFAULT, elMonth, elBasis, elRows, ES_RATE, esDec, esPay, elParts, elOffer, elHist };')();
const near = (a, b, e) => assert(Math.abs(a - b) <= e, `${a} != ${b}`);
// Nov 2026 rates (docs/INVOICE_CHECK_2026-11.md) at 1000 kWh: marginal 4.1913 per kWh + 637.50 fees
const m = elMonth({ ...TF_DEFAULT, kwh: 1000 }, 2.64006, '2026-11');
near(m.total, 4191.3 + 637.5, 0.5);
for (const ym of ['2026-11', '2027-06']) { const x = elMonth(TF_DEFAULT, 1, ym); near([...x.trade, ...x.grid].reduce((s, r) => s + r[1], 0) + x.vat, x.total, 1e-6); }   // rows add up, also after the discount ends
const mo = { 2026: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 3] };
assert.deepStrictEqual(elBasis({ monthly: mo, partial: { month: '2026-12' } }, '2026-12'), { v: 3, ym: '2026-12', part: true });
assert.deepStrictEqual(elBasis({ monthly: mo, partial: null }, '2027-01'), { ym: '2026-12', v: 3 });
const o = elRows({ monthly: { 2025: Array(12).fill(1), 2026: mo[2026] }, partial: { month: '2026-12', days: 31 } }, '2026-12');
near(o[0].mean, 3, 1e-9); assert(o.length === 12 && o[1].mean > 1 && o[1].low < o[1].mean && o[4].far);   // a fully known month is exact, the next one is pulled towards it
assert.strictEqual(elRows({ monthly: { 2026: [1] }, partial: null }, '2026-02'), null);
// the two invoices of Nov 2026 per 1000 kWh, ex VAT: retailer 2640.06 + 94.58, grid 258.4 + 360 + 510
const s = r => r.reduce((a, x) => a + x[1], 0); near(s(m.trade), 2734.64, 0.01); near(s(m.grid), 1128.4, 0.01);
{ // the four shares and the two bills add up to the month's total; Nov 2026 invoices: retail 5 554.75, grid 2 071.65
  const m = elMonth({ ...TF_DEFAULT, gridFee: 652.2 }, 2.64006, '2026-11'), q = elParts(m, 25);
  near(q.spot + q.trader + q.grid + q.tax, m.total, 1e-6); near(q.trade, 5554.75, 0.1); near(q.net, 2071.65, 0.5);
}
{ // contracts: at the listed spot price and 13 000 kWh a year every offer in elavtal.json gives the price Elpriskollen shows
  near(elOffer({ fix: 133.79, spot: 0, add: 0, fee: 300, disc: 0 }, 9, 13000 / 12), 1.360977, 1e-5);
  near(elOffer({ fix: 66.895, spot: 132.005, add: 5.66, fee: 300, disc: 0 }, 2.6401, 13000 / 12, true), 2.068677, 1e-5);
  const j = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../web/elavtal.json'), 'utf8'));
  for (const z of ['SE1', 'SE2', 'SE3', 'SE4']) for (const k of ['f1', 'f2', 'f3', 'mix', 'month', 'quarter', 'plain']) { const l = j.areas[z][k]; assert.ok(l.length >= 3, z + k); for (const o of l) { const p = elOffer(o, 1, 1000, k === 'mix'); assert.ok(p > 0.1 && p < 10, z + k + o.s); assert.strictEqual(o.spot > 0, k[0] !== 'f'); if (k === 'plain') assert.strictEqual(o.disc, 0); } }
}
// elstöd SFS 2026:2236: 90 %, cap 5 000 kWh, December above 150 öre only
near(esPay(ES_RATE.SE4.nov, 1000), 1026, 1e-9); near(esPay(ES_RATE.SE4.okt, 1000), 63, 1e-9); near(esPay(ES_RATE.SE3.nov, 6000), 1575, 1e-9);
near(esDec(2), 0.5, 1e-9); assert.strictEqual(esDec(1.5), 0); assert.strictEqual(esDec(0.6), 0); assert.strictEqual(ES_RATE.SE3.okt, undefined);
{ // own months: spaces, tabs or semicolons; the last line of a month wins; anything unreadable is reported, not dropped
  const h = elHist('2026-11 1500 5100,50\n2026-10;800\n\n2026-11\t1501\t5101\n2026-13 5\nabc\n2026-09 -3 4');
  assert.deepStrictEqual(h.rows, [{ ym: '2026-10', kwh: 800, kr: null }, { ym: '2026-11', kwh: 1501, kr: 5101 }]); assert.strictEqual(h.bad.length, 3);
}
console.log('test_elpris_page: ok');
