// Tests for the answer-card state logic in web/index.html (between MC-PURE-BEGIN and MC-PURE-END).  node tools/test_mycar_summary.js
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/../web/index.html', 'utf8');
const m = src.match(/\/\/ MC-PURE-BEGIN[^\n]*\n([\s\S]*?)\/\/ MC-PURE-END/); assert(m, 'pure block not found');
const { mcState, mcNext, mcWorth, mcFree, mcNationalRef, mcYear, mcSeason, mcLogStats, mcSpeed, mcDc, mcKommun, mcTomorrow, mcTrip, mcWtc } = new Function(m[1] + '; return { mcState, mcNext, mcWorth, mcFree, mcNationalRef, mcYear, mcSeason, mcLogStats, mcSpeed, mcDc, mcKommun, mcTomorrow, mcTrip, mcWtc };')();
const eq = assert.strictEqual;
eq(mcState({}), 'nocar'); eq(mcNext({}), 1);
eq(mcState({ type: 'petrol' }), 'notphev'); eq(mcState({ type: 'diesel', cheaper: null }), 'notphev'); eq(mcNext({ type: 'petrol' }), 0);
eq(mcState({ type: 'phev', missCar: ['Batt'], missElec: true }), 'needcar'); eq(mcNext({ type: 'phev', missCar: ['Batt'], missElec: true }), 1);
eq(mcState({ type: 'phev', missCar: [], missElec: true }), 'needelec'); eq(mcNext({ type: 'phev', missCar: [], missElec: true }), 2);
eq(mcState({ type: 'phev', missCar: [], missElec: false }), 'needpet'); eq(mcNext({ type: 'phev', missCar: [], missElec: false }), 3);
for (const c of ['electric', 'petrol', 'same']) { eq(mcState({ type: 'phev', missCar: [], missElec: false, cheaper: c }), c); eq(mcNext({ type: 'phev', cheaper: c }), 0); }
// electric cars are compared like plug-in hybrids
eq(mcState({ type: 'ev', missCar: ['Cons'], missElec: false }), 'needcar'); eq(mcNext({ type: 'ev', missCar: ['Cons'], missElec: false }), 1);
eq(mcState({ type: 'ev', missCar: [], missElec: false, cheaper: 'electric' }), 'electric');
// close call: minimum gain 0.30 with a band of 0.45 around it (SEK per kWh)
eq(mcState({ type: 'phev', missCar: [], missElec: false, cheaper: 'close' }), 'close'); eq(mcNext({ type: 'phev', cheaper: 'close' }), 0);
eq(mcWorth(3, 0.3, 0.45), 'worth'); eq(mcWorth(0.76, 0.3, 0.45), 'worth'); eq(mcWorth(0.74, 0.3, 0.45), 'close'); eq(mcWorth(0.3, 0.3, 0.45), 'close');
eq(mcWorth(-0.14, 0.3, 0.45), 'close'); eq(mcWorth(-0.16, 0.3, 0.45), 'not'); eq(mcWorth(-3, 0.3, 0.45), 'not'); eq(mcWorth(NaN, 0.3, 0.45), null); eq(mcWorth(1, -1, 0.45), null);
// battery span still free: soc / hold
eq(mcFree(0, 10), 1); eq(mcFree(10, 10), 1); eq(mcFree(55, 10), 0.5); eq(mcFree(100, 10), 0); eq(mcFree(null, 15), 1); eq(mcFree(50, 15), (100 - 50) / (100 - 15));
eq(mcFree(50, 'x'), 0.5555555555555556); eq(mcFree(-5, 10), 1); eq(mcFree(120, 10), 1);
eq(mcState({ type: 'phev', missCar: [], missElec: false, cheaper: 'full' }), 'full');
// national reference: Monday 2026-11-23 = 1.359 EUR/l at 11.2 SEK/EUR, tax step +3.00 from 2026-12-01, a later Monday already contains it
const steps = [{ from: '2026-12-01', add: 3 }, { from: '2027-01-01', add: 0.125 }], wd = ['2026-11-09', '2026-11-16', '2026-11-23'];
let nr = mcNationalRef([1.5, 1.4, 1.359], wd, 11.2, '2026-12-01', steps); assert(Math.abs(nr.price - (1.359 * 11.2 + 3)) < 1e-9); eq(nr.date, '2026-11-23'); eq(nr.add, 3);
nr = mcNationalRef([1.359], wd, 11.2, '2026-11-30', steps); eq(nr.add, 0);                       // before the step: nothing added
nr = mcNationalRef([1.5, 1.6], ['2026-12-01', '2026-12-08'], 11.2, '2026-12-09', steps); eq(nr.add, 0);   // the Monday after the step already contains it
nr = mcNationalRef([1.5], ['2026-12-08'], 11.2, '2027-01-05', steps); eq(nr.add, 0.125);          // only the January step is new
eq(mcNationalRef([], wd, 11.2, '2026-12-01', steps), null); eq(mcNationalRef([1.3], wd, 0, '2026-12-01', steps), null); eq(mcNationalRef([0], wd, 11.2, '2026-12-01', steps), null);
// yearly estimate: 5 charges a week, half the year each at 30 and 20 SEK saved
eq(mcYear(30, 20, 5).charges, 260); assert(Math.abs(mcYear(30, 20, 5).sek - 6500) < 1e-9); eq(mcYear(30, 20, 0), null); eq(mcYear(NaN, 20, 5), null);
// season of a log entry: temperature first, then the month
eq(mcSeason(5, 7), 'winter'); eq(mcSeason(15, 1), 'summer'); eq(mcSeason(null, 12), 'winter'); eq(mcSeason(null, 6), 'summer'); eq(mcSeason(null, 3), 'winter'); eq(mcSeason(null, 4), 'summer');
// log: per season totals, 20 km needed
let ls = mcLogStats([{ s: 'summer', kwh: 4, km: 20 }, { s: 'summer', kwh: 6, km: 30 }, { s: 'winter', kwh: 5, km: 15 }, { s: 'winter', kwh: -1, km: 50 }, null]);
eq(ls.summer.n, 2); assert(Math.abs(ls.summer.per100 - 20) < 1e-9); eq(ls.winter.n, 1); eq(ls.winter.per100, null);
// charging speed: limited by the car's AC power; unknown limit shows the source power
let sp = mcSpeed(7.4, 3.6, 8.94, 40.5); eq(sp.kw, 3.6); assert(Math.abs(sp.hours - 8.94 / 3.6) < 1e-9); assert(Math.abs(sp.kmPerHour - 3.6 * 40.5 / 8.94) < 1e-9);
eq(mcSpeed(2.3, null, 8.94, 40.5).kw, 2.3); eq(mcSpeed(2.3, 3.6, 0, 40.5), null);
// fast charging 10-80 %: 0.66 of the lower of peak and station power
let dc = mcDc(135, 150, 58); assert(Math.abs(dc.kw - 135 * 0.66) < 1e-9); assert(Math.abs(dc.minutes - 58 * 0.7 / (135 * 0.66) * 60) < 1e-9); eq(mcDc(0, 50, 58), null); eq(mcDc(100, 50, 0), null);
// municipality: a square and a hole (even-odd rule)
const sq = [0, 0, 0, 10, 10, 10, 10, 0], hole = [4, 4, 4, 6, 6, 6, 6, 4], doc = { k: [{ c: '1', n: 'Box', p: [sq, hole] }] };
eq(mcKommun(doc, 2, 2).n, 'Box'); eq(mcKommun(doc, 5, 5), null); eq(mcKommun(doc, 20, 20), null); eq(mcKommun(null, 1, 1), null);
eq(mcKommun(doc, 10.01, 10.01).n, 'Box'); eq(mcKommun(doc, 10.5, 10.5), null);   // a point just off a border point snaps to it, a point far out does not
// the shipped municipality data (web/kommun.json, from Where-to-charge): 290 municipalities, each with rings, areas and a tax flag
const kd = JSON.parse(fs.readFileSync(__dirname + '/../web/kommun.json', 'utf8'));
eq(kd.k.length, 290); assert(kd.k.every(k => k.n && Array.isArray(k.a) && k.a.length && Array.isArray(k.p) && k.p.length));
let lk = mcKommun(kd, 55.87, 12.83); eq(lk.n, 'Landskrona'); eq(lk.a[0], 'SE4'); eq(mcKommun(kd, 59.33, 18.07).n, 'Stockholm');   // Landskrona town lies on the coast and needs the snap
// tomorrow: enough / charge part of it / more than one battery
let tm = mcTomorrow(0.3, 0.5); eq(tm.enough, true); eq(tm.short, 0); eq(tm.tooLong, false);
tm = mcTomorrow(0.8, 0.3); eq(tm.enough, false); assert(Math.abs(tm.short - 0.5) < 1e-9);
tm = mcTomorrow(0.9, 0); assert(Math.abs(tm.short - 0.9) < 1e-9); tm = mcTomorrow(1.4, 0.2); eq(tm.tooLong, true); assert(Math.abs(tm.short - 0.8) < 1e-9);   // never more than the free span
eq(mcTomorrow(0, 0.2), null); eq(mcTomorrow(0.5, -1), null);
// round trip with one stop
let tp = mcTrip(100, 40, 5, 6); eq(tp.kmAll, 70); eq(tp.ok, false); eq(tp.shortKm, 30); eq(tp.shortKwh, 5);
tp = mcTrip(60, 40, 5, 6); eq(tp.ok, true); eq(tp.shortKm, 0); eq(mcTrip(0, 1, 1, 1), null); eq(mcTrip(50, 10, 1, 0), null);
// import from Where-to-charge: the owner's Santa Fe, a preset, odd values and the wrong version
let w = mcWtc({ v: 1, car: 'santafe', model: 'hyundai_santa_fe_phev_mx5', cv: { usable: 10.4, kw: 3.6, hold: 15, elS: 19, lS: 7.6 }, soc: 40, home: 2.5, area: 'SE4', komm: '1282', taxRed: false, grid: 17.2, tomorrow: 60, trip: 150, perWeek: 5,
  log: [{ s: 'summer', kwh: 5, km: 28 }, { s: 'x', kwh: 5, km: 28 }, { s: 'winter', kwh: -2, km: 20 }] });
eq(w.vehId, 'hyundai-santa-fe-1-6-t-gdi-plug-in-hybrid-253-hp-4wd'); eq(w.type, 'phev'); eq(w.car.batt, 10.4); eq(w.car.kwh100, 19); eq(w.car.range, 55); eq(w.car.chg, 3.6); eq(w.car.cons, 7.6);
eq(w.ev.hold, 15); eq(w.ev.soc, 40); eq(w.ev.tom, 60); eq(w.ev.trip, 150); eq(w.ev.wk, 5); eq(w.home, 2.5); eq(w.area, 'SE4'); eq(w.komm, '1282'); eq(w.grid, 17.2); eq(w.log.length, 1);
w = mcWtc({ v: 1, car: 'bev', model: 'kia_ev6_lr_rwd' }); eq(w.vehId, 'kia-ev6-lr-rwd'); eq(w.type, 'ev');
w = mcWtc({ v: 1, car: 'phev_l' }); eq(w.vehId, 'profile-phev-l'); eq(w.type, 'phev'); eq(w.car.batt, null);
w = mcWtc({ v: 1, car: 'nonsense', model: '../etc/passwd', cv: { usable: 9999, elS: 'x' }, soc: 250, home: -1, area: 'SE9', komm: 'abc', log: 'x' });
eq(w.vehId, null); eq(w.car.batt, null); eq(w.ev.soc, null); eq(w.home, null); eq(w.area, null); eq(w.komm, null); eq(w.log.length, 0);
eq(mcWtc({ v: 2 }), null); eq(mcWtc(null), null); eq(mcWtc('x'), null);
// every preset maps to a catalogue id that exists
const cat = JSON.parse(fs.readFileSync(__dirname + '/../web/vehicles.json', 'utf8')), ids = new Set([...Object.values(cat.categories).flat(), ...cat.hyundai].map(v => v.id));
for (const pr of ['santafe', 'phev_s', 'phev', 'phev_l', 'bev_s', 'bev', 'bev_l']) assert(ids.has(mcWtc({ v: 1, car: pr }).vehId), pr);
console.log('mycar summary: all tests passed');
