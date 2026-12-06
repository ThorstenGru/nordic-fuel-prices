// Tests for dcDecide in web/app.js (DC-PURE block).  node tools/test_drive_card.js
const fs = require('fs'), assert = require('assert'), eq = assert.strictEqual;
const m = fs.readFileSync(__dirname + '/../web/app.js', 'utf8').match(/\/\/ DC-PURE-BEGIN[^\n]*\n([\s\S]*?)\/\/ DC-PURE-END/); assert(m, 'pure block not found');
const { dcDecide } = new Function(m[1] + '; return { dcDecide };')();
// PHEV: 7.5 L/100 km on fuel, 20 kWh/100 km. Fuel 16 -> break-even 6 per kWh
let r = dcDecide({ fuel: 16, cons: 7.5, kwh: 20, home: 2.99, road: 5.8 });
eq(r.lim.home, 6); eq(r.home, 'g'); eq(r.road, 'y'); eq(r.fuel, 'r');          // fuel limit = 2.99 * 20 / 7.5 = 7.97: 16 is far above; 5.8 is within 10 % of 6
r = dcDecide({ fuel: 16, cons: 7.5, kwh: 20, home: 2.99, road: 7 }); eq(r.road, 'r');
r = dcDecide({ fuel: 6, cons: 7.5, kwh: 20, home: 2.99, road: 5.8 }); eq(r.lim.home, 2.25); eq(r.home, 'r');   // cheap fuel: charging not worth it
r = dcDecide({ fuel: 16, cons: 7.5, kwh: 20, home: null, road: null }); eq(r.home, null); eq(r.fuel, null);
r = dcDecide({ fuel: 16, cons: 7.5, kwh: 20, home: 2.99, road: 5.8, lim: { home: 1, fuel: 20 } }); eq(r.lim.home, 1); eq(r.home, 'r'); eq(r.fuel, 'g');   // own limits win
// electric car: home and road are each other's limit
r = dcDecide({ fuel: null, cons: 0, kwh: 18, home: 2.5, road: 6 }); eq(r.fuel, null); eq(r.home, 'g'); eq(r.road, 'r');
console.log('drive card tests ok');
