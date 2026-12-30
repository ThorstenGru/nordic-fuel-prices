// Tests for the Germany 2027 notice (web/de2027.js), the 21-day price preview (PEV-PURE block in web/app.js) and its data file.  node tools/test_de2027.js
// The states and dates must not depend on the time zone of the device: the file runs itself again under two far-away zones.
const fs = require('fs'), assert = require('assert'), eq = assert.strictEqual, cp = require('child_process');
const { state, text, capAt, capLine, TXT } = require('../web/de2027.js');
const src = fs.readFileSync(__dirname + '/../web/app.js', 'utf8').replace(/\r\n/g, '\n');
const pure = n => { const m = src.match(new RegExp(`// ${n}-PURE-BEGIN[^\\n]*\\n([\\s\\S]*?)// ${n}-PURE-END`)); assert(m, n + ' block not found'); return m[1]; };
const { pevFor } = new Function(pure('PEV') + '; return { pevFor };')();
const { rtNoonNote, rtNoonClock } = new Function(pure('RT') + '; return { rtNoonNote, rtNoonClock };')();
const at = Date.parse;

// one second before and at each change
eq(state(at('2026-12-31T23:59:59+01:00')), 'rebate_ending'); eq(state(at('2027-01-01T00:00:00+01:00')), 'gap');
eq(state(at('2027-01-06T11:59:59+01:00')), 'gap'); eq(state(at('2027-01-06T12:00:00+01:00')), 'cap_pending');
eq(state(at('2027-04-30T23:59:59+02:00')), 'cap_pending'); eq(state(at('2027-05-01T00:00:00+02:00')), '');
eq(text('de', at('2027-05-02T00:00:00Z')), '');
// official maximum prices: only while valid, only when switched on, never an old one
const cap = (from, e5) => ({ published_on: from.slice(0, 10), valid_from: from, regular: { e5, e10: 2000, diesel: 2250 }, motorway: { e5: e5 + 350, e10: 2350, diesel: 2600 } });
const D = { enabled: true, end: '2027-04-30T22:00:00Z', caps: [cap('2027-01-06T11:00:00Z', 2050), cap('2027-01-07T11:00:00Z', 2060)] };
eq(state(at('2027-01-06T10:59:59Z'), D), 'gap'); eq(state(at('2027-01-06T11:00:00Z'), D), 'cap_active');
eq(capAt(D, at('2027-01-07T10:59:59Z')).regular.e5, 2050); eq(capAt(D, at('2027-01-07T11:00:00Z')).regular.e5, 2060);
eq(state(at('2027-01-14T11:00:00Z'), D), 'cap_pending'); eq(state(at('2027-01-06T12:00:00Z'), { ...D, enabled: false }), 'cap_pending'); eq(state(at('2027-01-06T12:00:00Z'), { ...D, caps: [] }), 'cap_pending');
eq(capAt({ ...D, caps: [cap('2027-04-30T10:00:00Z', 2050)] }, at('2027-04-30T22:00:00Z')), null);
assert(/E5 2,05 € · E10 2,00 € · Diesel 2,25 €\. Autobahn: E5 2,40 €/.test(text('de', at('2027-01-06T12:00:00Z'), D)), text('de', at('2027-01-06T12:00:00Z'), D));
// distance to the maximum: same fuel, the value valid when the price was read, never an "above" mark
const pr = (fuel_type, price, checked_at = '2027-01-06T12:30:00Z') => ({ fuel_type, price, checked_at });
eq(capLine({}, pr('E5', 1.93), 'de', D), '12 ct unter dem Höchstpreis'); eq(capLine({ motorway: true }, pr('E5', 2.33), 'de', D), '7 ct unter dem Höchstpreis · Autobahn: höherer Höchstpreis');
for (const p of [pr('E5', 2.06), pr('98', 1.9), pr('E5', 1.93, null), pr('E5', 1.93, '2027-01-06T10:00:00Z')]) eq(capLine({}, p, 'de', D), '');
for (const [l, x] of Object.entries(TXT)) assert.deepStrictEqual(Object.keys(x), Object.keys(TXT.en), l);

// the noon rule ends for Germany at midnight in Berlin (not 01:00) and goes on in Austria
eq(rtNoonNote('DE', null, at('2026-12-31T23:59:59+01:00')), 'hint'); eq(rtNoonNote('DE', null, at('2027-01-01T00:00:00+01:00')), null);
eq(rtNoonClock('DE', at('2027-01-01T00:00:00+01:00')), null); assert(rtNoonClock('AT', at('2027-01-01T00:00:00+01:00')));

// the data file
const { events } = JSON.parse(fs.readFileSync(__dirname + '/../web/price_events.json', 'utf8'));
eq(new Set(events.map(e => e.id)).size, events.length);
for (const e of events) {
  assert(/^[A-Z]{2}$/.test(e.country) && /^\d{4}-\d\d-\d\d$/.test(e.date) && /^[A-Z]{3}$/.test(e.currency), e.id);
  assert(['confirmed', 'auto_unless_extended', 'pending'].includes(e.status) && ['single', 'multi'].includes(e.verification), e.id);
  for (const d of [e.petrol_delta, e.diesel_delta]) assert(d === null || Number.isFinite(d), e.id);
}
const now = at('2026-12-28T12:00:00Z'), keys = (cc, f, n = now) => pevFor(events, cc, f, n).map(e => e.key).join();
eq(keys('DE', 'p95'), 'pevUp,pevCapStart'); eq(pevFor(events, 'DE', 'p95', now)[0].delta, 0.1671);
eq(keys('DE', 'p95', at('2026-12-31T23:59:59+01:00')), 'pevUp,pevCapStart'); eq(keys('DE', 'p95', at('2027-01-01T00:00:00+01:00')), 'pevCapStart');   // no forecast once the day is there
eq(keys('NO', 'diesel'), 'pevDown'); eq(keys('NO', 'p95'), 'pevUp');
eq(keys('CZ', 'p95'), 'pevCapEnd');                        // a zero change is not shown, the end of the caps is
eq(keys('CH', 'p95'), ''); eq(keys('LT', 'diesel'), '');   // one source only / undecided
eq(pevFor(events, 'PL', 'p95', now)[0].ext, false);
eq(keys('GR', 'p95', at('2027-01-08T00:00:00+02:00')), '');   // midnight in Athens, still 7 January in Berlin
const ev = { country: 'CH', date: '2027-01-01', type: 'tax', petrol_delta: null, diesel_delta: 0, currency: 'CHF', status: 'confirmed', verification: 'multi' };
eq(pevFor([ev], 'CH', 'p95', now)[0].key, 'pevUnk'); eq(pevFor([ev], 'CH', 'diesel', now).length, 0);
eq(pevFor([{ ...ev, date: '2027-01-18' }], 'CH', 'p95', now).length, 1); eq(pevFor([{ ...ev, date: '2027-01-19' }], 'CH', 'p95', now).length, 0);

if (process.env.DE27_TZ) process.exit(0);
for (const TZ of ['Pacific/Auckland', 'America/Los_Angeles']) cp.execFileSync(process.execPath, [__filename], { env: { ...process.env, TZ, DE27_TZ: '1' }, stdio: 'inherit' });
console.log('test_de2027: ok');

// the app must survive a cached older de2027.js (broke tapping German stations on 2026-12-28)
const appSrc = require('fs').readFileSync(require('path').join(__dirname, '..', 'web', 'app.js'), 'utf8');
if (/DE27\.(capLine|text|render)\(/.test(appSrc)) throw new Error('call window.DE27 functions with ?.(');
