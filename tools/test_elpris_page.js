// web/elpris.html: its copied tariff functions must equal app.js, and the month must match a real invoice.  node tools/test_elpris_page.js
const fs = require('fs'), assert = require('assert');
const read = f => fs.readFileSync(__dirname + '/../web/' + f, 'utf8').split('\r\n').join('\n');
const page = read('elpris.html'), app = new Set(read('app.js').match(/\/\/ TF-PURE-BEGIN[^\n]*\n([\s\S]*?)\/\/ TF-PURE-END/)[1].split('\n'));
const cut = n => page.match(new RegExp(`// ${n}-BEGIN[^\\n]*\\n([\\s\\S]*?)// ${n}-END`))[1];
for (const l of cut('EL-COPY').split('\n')) assert(app.has(l), 'elpris.html differs from app.js: ' + l);
const { TF_DEFAULT, elMonth, elBasis } = new Function(cut('EL-COPY') + cut('EL-PAGE') + '; return { TF_DEFAULT, elMonth, elBasis };')();
const near = (a, b, e) => assert(Math.abs(a - b) <= e, `${a} != ${b}`);
// Nov 2026 rates (docs/INVOICE_CHECK_2026-11.md) at 1000 kWh: marginal 4.1913 per kWh + 637.50 fees
const m = elMonth({ ...TF_DEFAULT, kwh: 1000 }, 2.64006, '2026-11');
near(m.total, 4191.3 + 637.5, 0.5);
for (const ym of ['2026-11', '2027-06']) { const x = elMonth(TF_DEFAULT, 1, ym); near(x.rows.reduce((s, r) => s + r[1], 0) + x.vat, x.total, 1e-6); }   // rows add up, also after the discount ends
const mo = { 2026: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 3] };
assert.deepStrictEqual(elBasis({ monthly: mo, partial: { month: '2026-12' } }, '2026-12'), { v: 3, ym: '2026-12', part: true });
assert.deepStrictEqual(elBasis({ monthly: mo, partial: null }, '2027-01'), { ym: '2026-12', v: 3 });
console.log('test_elpris_page: ok');
