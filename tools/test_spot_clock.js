// The exchange day starts at midnight CET: hours are shown on the clock of the country.  node tools/test_spot_clock.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'web', 'app.js'), 'utf8').replace(/\r/g, '');
const a = src.indexOf('const SP_TZ ='), b = src.indexOf('function spRender()'); assert(a > 0 && b > a);
const { spHour, spStart } = new Function(src.slice(a, b) + 'return { spHour, spStart };')();
for (const d of ['2026-12-28', '2026-07-15']) {
  const t0 = spStart({ date: d });
  assert.deepStrictEqual(['DE', 'SE', 'PT', 'RO', 'FI'].map(cc => spHour(t0, 13, cc)), ['13:00', '13:00', '12:00', '14:00', '14:00'], d);
  assert.strictEqual(spHour(t0, 0, 'PT'), '23:00');
}
assert.strictEqual(spStart({ date: '2026-12-28', start: '2026-12-27T23:00Z' }), spStart({ date: '2026-12-28' }));
console.log('test_spot_clock: ok');
