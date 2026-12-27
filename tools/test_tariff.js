// Tests for the home-tariff and price-outlook functions in web/index.html (between TF-PURE-BEGIN and TF-PURE-END).  node tools/test_tariff.js
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/../web/app.js', 'utf8');
const m = src.match(/\/\/ TF-PURE-BEGIN[^\n]*\n([\s\S]*?)\/\/ TF-PURE-END/); assert(m, 'pure block not found');
const { TF_DEFAULT, tfClean, tfFixedKwh, tfMarginal, tfSpotFor, tfMonthlyFee, tfAllIn, elHourly, elCheap, elOutlook, elLastMonth, elPart, elLevel, elProb, elBand, elBandFit, tfModel, whRows, whOrder, whLevel } =
  new Function(m[1] + '; return { TF_DEFAULT, tfClean, tfFixedKwh, tfMarginal, tfSpotFor, tfMonthlyFee, tfAllIn, elHourly, elCheap, elOutlook, elLastMonth, elPart, elLevel, elProb, elBand, elBandFit, tfModel, whRows, whOrder, whLevel };')();
const near = (a, b, e = 1e-9) => assert(Math.abs(a - b) <= e, `${a} != ${b}`);

// Owner formula: marginal inc VAT = (spot + variable) * 1.25 + 0.773 (markup and discount cancel, transfer 0.2584 + tax 0.36 = 0.6184 ex VAT)
near(tfFixedKwh(TF_DEFAULT), 0.773, 1e-9);
near(tfMarginal(TF_DEFAULT, 1.20202), (1.20202 + TF_DEFAULT.varCost) * 1.25 + 0.773);
near(tfMarginal({ ...TF_DEFAULT, varCost: 0.07 }, 1.20202), 2.3628, 0.0005);   // Sep 2026 invoice month (variable costs were 0.07 then)
near(tfMarginal(TF_DEFAULT, 2.64006), 4.1913, 0.0005);                        // Nov 2026 invoice month: spot 2.64006 + variable 0.09458, inc VAT, no fixed fees
near(tfMarginal(TF_DEFAULT, -0.05), (TF_DEFAULT.varCost - 0.05) * 1.25 + 0.773);   // negative spot still works
// inverse
near(tfSpotFor(TF_DEFAULT, tfMarginal(TF_DEFAULT, 0.77)), 0.77);
// monthly fees: (0 + 510) * 1.25 = 637.5 (grid fee from 28 Nov 2026); all-in average at 500 kWh adds 1.275 per kWh
near(tfMonthlyFee(TF_DEFAULT), 637.5); near(tfAllIn(TF_DEFAULT, 1, 500), tfMarginal(TF_DEFAULT, 1) + 1.275);
assert.strictEqual(tfAllIn(TF_DEFAULT, 1, 0), null);
// discount and markup are separate fields: dropping the discount (after 2027-05-31) raises the price by 0.06 * 1.25
near(tfMarginal({ ...TF_DEFAULT, discount: 0 }, 1) - tfMarginal(TF_DEFAULT, 1), 0.075);
// cleaning: junk falls back to the default, VAT above 100 and zero kWh are refused, area must look like SE4
let c = tfClean({ varCost: 'x', markup: -1, vat: 300, kwh: 0, area: 'se4', transfer: '0.30', tax: 0 });
near(c.varCost, TF_DEFAULT.varCost); near(c.markup, 0.06); near(c.vat, 25); near(c.kwh, 1625); assert.strictEqual(c.area, 'SE4'); near(c.transfer, 0.3); near(c.tax, 0);
assert.deepStrictEqual(tfClean(null), TF_DEFAULT); assert.strictEqual(tfClean({ area: 'SE2' }).area, 'SE2');

// day arrays: 96 quarter hours -> 24 hours; 24 stay; junk -> null
const q = []; for (let h = 0; h < 24; h++) for (let k = 0; k < 4; k++) q.push(h + k * 0.1);
const hr = elHourly(q); assert.strictEqual(hr.length, 24); near(hr[5], 5.15); assert.strictEqual(elHourly([1, 2, NaN]), null); assert.strictEqual(elHourly([]), null);
assert.strictEqual(elHourly(Array(23).fill(1)).length, 23);                   // DST day left as it is
// cheapest window: not before 'from', never beyond the day
const d = [5, 4, 1, 1, 9, 9, 0.5, 8]; let w = elCheap(d, 2); assert.strictEqual(w.start, 2); near(w.mean, 1);
w = elCheap(d, 2, 5); assert.strictEqual(w.start, 6); assert.strictEqual(elCheap(d, 2, 7), null); assert.strictEqual(elCheap(d, 9), null);

// level: mean of the last 12 complete months, needs 12 consecutive ones; the partial month is skipped
near(elLevel({ '2025': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }, null), 6.5);
near(elLevel({ '2025': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], '2026': [13, null] }, null), 7.5);                 // last 12 = Feb 2025 .. Jan 2026
assert.strictEqual(elLevel({ '2025': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], '2026': [13, 14] }, { month: '2026-02' }) !== null, true);
assert.strictEqual(elLevel({ '2025': [1, null, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], '2026': [13] }, null), null);     // a hole inside the 12 months: no level
assert.strictEqual(elLevel({}, null), null); assert.strictEqual(elLevel(undefined, null), null); assert.strictEqual(elLevel({ '2026': [1, 2, 3] }, null), null);

// outlook: flat level, n months from the current one, with year rollover; the band widens with the horizon
let o = elOutlook(2, '2026-11', 12);
assert.strictEqual(o.length, 12); assert.strictEqual(o[0].ym, '2026-11'); assert.strictEqual(o[1].ym, '2026-12'); assert.strictEqual(o[2].ym, '2027-01'); assert.strictEqual(o[11].ym, '2027-10');
assert.strictEqual(o[0].n, 12); near(o[0].mean, 2); near(o[11].mean, 2);
// band is seasonal and skewed upward: Nov-Feb x0.55 .. x2.6, other months x0.4 .. x1.7 of the centre (tools/calibrate_outlook.py)
near(o[0].low, 2 * 0.55); near(o[0].high, 2 * 2.6); near(o[3].high, 2 * 2.6); near(o[4].low, 2 * 0.4); near(o[4].high, 2 * 1.7); near(o[11].low, 2 * 0.4);
assert(o[0].high - o[0].mean > o[0].mean - o[0].low);                           // more room upward than downward
assert.deepStrictEqual(o.map(x => x.far), [false, false, false, false, true, true, true, true, true, true, true, true]);   // 4+ months ahead: a range, not a point
assert.strictEqual(elBand(10), elBand(0)); assert.strictEqual(elBand(1), elBand(11)); assert.notStrictEqual(elBand(4), elBand(0)); assert.strictEqual(elBand(9)[1], 1.7);
assert.strictEqual(elOutlook(null, '2026-12', 2)[1].ym, '2027-01'); assert.strictEqual(elOutlook(null, '2026-12', 1)[0].mean, null); assert.strictEqual(elOutlook(null, '2026-12', 1)[0].n, 0);
// the band goes through the tariff in the same order: low < mean < high
assert(tfMarginal(TF_DEFAULT, o[0].low) < tfMarginal(TF_DEFAULT, o[0].mean) && tfMarginal(TF_DEFAULT, o[0].mean) < tfMarginal(TF_DEFAULT, o[0].high));

// latest complete month: skips null and the partial month, walks back over years
const mo = { '2025': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], '2026': [1, 2, 3, 4, 5, 6, 7, 8, 9, 1.5, 3, null] };
assert.deepStrictEqual(elLastMonth(mo, { month: '2026-11', days: 6 }), { ym: '2026-10', v: 1.5 });
assert.deepStrictEqual(elLastMonth(mo, null), { ym: '2026-11', v: 3 });
assert.deepStrictEqual(elLastMonth({ '2025': [null, 5, null] , '2026': [null, null] }, null), { ym: '2025-02', v: 5 });
assert.strictEqual(elLastMonth({}, null), null); assert.strictEqual(elLastMonth(undefined, null), null);
// expiry 2027-05-31: month granularity, May 2027 still discounted, June 2027 not; retail fee 39.20 comes back with VAT
near(tfMarginal(TF_DEFAULT, 1, '2027-05') , tfMarginal(TF_DEFAULT, 1)); near(tfMarginal(TF_DEFAULT, 1, '2027-06') - tfMarginal(TF_DEFAULT, 1, '2027-05'), 0.075);
near(tfMonthlyFee(TF_DEFAULT, '2027-05'), 637.5); near(tfMonthlyFee(TF_DEFAULT, '2027-06'), (39.2 + 510) * 1.25);
near(tfSpotFor(TF_DEFAULT, tfMarginal(TF_DEFAULT, 0.77, '2027-07'), '2027-07'), 0.77);
near(tfMarginal({ ...TF_DEFAULT, discUntil: '' }, 1, '2030-01'), tfMarginal(TF_DEFAULT, 1));   // empty end date = never ends
assert.strictEqual(tfClean({ discUntil: 'junk' }).discUntil, '2027-05-31'); assert.strictEqual(tfClean({ discUntil: '' }).discUntil, ''); assert.strictEqual(tfClean({ feeUntil: '2028-02-29' }).feeUntil, '2028-02-29');
// current month partly known: 6 of 30 days at 3.0 blended with level 1.0 -> weight 0.2 (band 0.6-1.4 shifts with it)
o = elOutlook(1, '2026-11', 2, { ym: '2026-11', mean: 3, days: 6 });
near(o[0].mean, 0.2 * 3 + 0.8 * 1); near(o[0].low, 0.6 + 0.8 * 0.55); near(o[0].high, 0.6 + 0.8 * 2.6); assert.strictEqual(o[0].known, 6); assert.strictEqual(o[0].dim, 30); near(o[1].mean, 1); assert.strictEqual(o[1].known, undefined);
near(elOutlook(1, '2026-11', 1, { ym: '2026-10', mean: 9, days: 5 })[0].mean, 1);   // partial for another month: ignored
// recency: the latest month known pulls the centre with weight 0.7 one month ahead, x 0.7 per month after; the current month is not touched (its known days do that)
o = elOutlook(1, '2026-12', 4, null, { mean: 3 });
near(o[0].mean, 1); near(o[1].mean, 1 + 0.7 * 2); near(o[2].mean, 1 + 0.49 * 2); near(o[3].mean, 1 + 0.343 * 2);
near(o[1].low, o[1].mean * 0.7); near(o[1].high, o[1].mean * 1.95); near(o[3].high, o[3].mean * 1.6);   // near band by lead time: Jan winter, Mar not
assert(o[1].low < o[1].typ[0] && o[1].typ[0] < o[1].mean && o[1].mean < o[1].typ[1] && o[1].typ[1] < o[1].high); assert.strictEqual(elOutlook(1, '2026-12', 5, null, { mean: 3 })[4].typ, undefined);
near(elOutlook(1, '2026-12', 2, null, { mean: 3, lag: 1 })[1].mean, 1 + 0.49 * 2);   // the latest month known is last month: one month further away
near(elOutlook(1, '2026-12', 2, null, { mean: NaN })[1].mean, 1); near(elOutlook(1, '2026-12', 2, null, null)[1].mean, 1);
// probability that spot ends above x: median = centre, band edges are the 5 % and 95 % points
const pr = { mean: 1, low: 0.5, high: 2 };
near(elProb(pr, 1), 0.5, 1e-6); near(elProb(pr, 2), 0.05, 0.002); near(elProb(pr, 0.5), 0.95, 0.002); assert(elProb(pr, 1.2) < elProb(pr, 1.1)); near(elProb(pr, -1), 1);
assert.strictEqual(elProb({ mean: 1, low: 0.5, high: 1 }, 1), null); assert.strictEqual(elProb(null, 1), null); assert.strictEqual(elProb(pr, NaN), null); assert.strictEqual(elProb({ mean: null, low: null, high: null }, 1), null);
// where to charge (Santa Fe at the Nov 2026 petrol price: break-even 6.06 per kWh, external 5.50, home 4.19 at spot 2.64)
const rows = elOutlook(1.2, '2026-12', 12), wr = whRows(TF_DEFAULT, rows, 6.06, 5.5);
assert.strictEqual(wr.length, 12); near(wr[0].home, tfMarginal(TF_DEFAULT, rows[0].mean, '2026-12'));
assert(wr.every(x => x.pPetrol > x.pExt));                                         // petrol is the dearer alternative: home beats it more often than it beats external charging
near(tfSpotFor(TF_DEFAULT, 5.5, '2026-12'), (5.5 - tfFixedKwh(TF_DEFAULT, '2026-12')) / 1.25 - TF_DEFAULT.varCost);
assert(wr[0].pPetrol > 0.5 && wr[0].pPetrol < 1 && wr[0].pExt > 0.5);
assert.strictEqual(whRows(TF_DEFAULT, rows, null, null)[0].pPetrol, null); assert.strictEqual(whRows(TF_DEFAULT, elOutlook(null, '2026-12', 2), 6, 5)[0].pPetrol, null);
assert.deepStrictEqual(whOrder(4.19, 5.5, 6.06).map(x => x.k), ['home', 'ext', 'petrol']); assert.deepStrictEqual(whOrder(7, null, 6).map(x => x.k), ['petrol', 'home']); assert.deepStrictEqual(whOrder(null, 5.5, 6.06).map(x => x.k), ['ext', 'petrol']);
assert.deepStrictEqual([0.9, 0.8, 0.79, 0.5, 0.49, null].map(whLevel), ['g', 'g', 'y', 'y', 'r', null]);
// current month: the days known pull by days/dim, the unknown rest leans on the last complete month (prev) like next month does
o = elOutlook(1, '2026-12', 2, { ym: '2026-12', mean: 3, days: 8 }, { mean: 3, prev: 2 });
near(o[0].mean, (8 / 31) * 3 + (23 / 31) * 1.7); near(o[0].high, (8 / 31) * 3 + (23 / 31) * 1.7 * 1.95); near(o[1].mean, 1 + 0.7 * 2);
near(elOutlook(1, '2026-12', 2, null, { mean: 3 }, { w: [0.55, 5.2], s: [0.4, 1.7] })[1].high, 2.4 * 1.95 * 2);   // a zone with a twice as wide winter top keeps that factor in the near band
// running month: tomorrow counts as known, the rest leans on the last 7 known days
const dy = {}; for (let i = 1; i <= 27; i++) dy[`2026-12-${String(i).padStart(2, '0')}`] = [i > 20 ? 0.4 : 2, 96];
let pt = elPart({ monthly: { 2026: [...Array(11).fill(1), 2] }, partial: { month: '2026-12', days: 27 }, days: dy, tomorrow: { date: '2026-12-28', sek: Array(24).fill(0.4) } }, '2026-12');
assert.strictEqual(pt.days, 28); near(pt.mean, (27 * 2 + 0.4) / 28); near(pt.week, 0.4);
o = elOutlook(1, '2026-12', 1, pt, { mean: 2, prev: 1 }); near(o[0].mean, (28 / 31) * pt.mean + (3 / 31) * 0.7); assert(o[0].low < o[0].typ[0] && o[0].typ[0] < o[0].mean && o[0].typ[1] < o[0].high);
assert.strictEqual(elPart({ monthly: { 2026: [1] }, partial: null }, '2026-01'), null); assert.strictEqual(elPart({ monthly: { 2026: [1] }, partial: { month: '2026-01', days: 3 } }, '2026-01').week, null);
// per-zone band: widened from EL_BAND, never narrower; too little history = EL_BAND; a volatile zone gets a wider winter top
const mkM = f => { const m = {}; for (let y = 2022; y <= 2026; y++) m[y] = Array.from({ length: 12 }, (_, i) => y === 2026 && i > 10 ? null : f(y, i)); return m; };
const calm = elBandFit(mkM(() => 1), null), wild = elBandFit(mkM((y, i) => ([10, 11, 0, 1].includes(i) ? 20 : 1)), null);
assert.deepStrictEqual(calm, { w: [0.55, 2.6], s: [0.4, 1.7] }); assert(wild.w[1] > 2.6); assert(wild.s[1] >= 1.7 && wild.s[0] <= 0.4); near(elBandFit({ 2026: [1, 2, 3] }, null).w[1], 2.6);
assert.deepStrictEqual(elBandFit(null, null), elBandFit({}, null));
o = elOutlook(1, '2026-12', 2, null, null, wild); near(o[0].high, wild.w[1]); near(o[1].high, wild.w[1]); o = elOutlook(1, '2026-12', 8, null, null, wild); near(o[5].high, wild.s[1]);   // Dec/Jan winter, May summer
// home price models: tfModel = the tariff; a fixed price gives all or nothing; one that follows the spot gives chances in between
const fl = whRows({ marg: () => 4.5, flat: true }, rows, 6, 4), fm = { marg: s => s * 1.25 + 1.2, spotFor: x => (x - 1.2) / 1.25 };
assert.deepStrictEqual([fl[0].pPetrol, fl[0].pExt], [1, 0]); near(fl[0].home, 4.5);
const fw = whRows(fm, rows, 6, 4); assert(fw[0].pPetrol > fw[0].pExt && fw[0].pExt > 0 && fw[0].pPetrol < 1); near(fw[0].home, rows[0].mean * 1.25 + 1.2);
near(whRows(TF_DEFAULT, rows, 6.06, 5.5)[0].pPetrol, whRows(tfModel(TF_DEFAULT), rows, 6.06, 5.5)[0].pPetrol);
assert.strictEqual(whRows({ marg: () => 4.5, flat: true }, elOutlook(null, '2026-12', 1), 6, 4)[0].pPetrol, null);
console.log('tariff: all tests passed');
