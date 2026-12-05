// Tests for the markup-handler interpreter (ACT-PURE block in web/app.js) and for the page wiring: no inline on*= handler is left,
// every function a data-on-* handler calls is on the ACT allowlist and is declared at the top level of app.js.  node tools/test_actions.js
const fs = require('fs'), assert = require('assert');
const js = fs.readFileSync(__dirname + '/../web/app.js', 'utf8'), html = fs.readFileSync(__dirname + '/../web/index.html', 'utf8');
const m = js.match(/\/\/ ACT-PURE-BEGIN[^\n]*\n([\s\S]*?)\/\/ ACT-PURE-END/); assert(m, 'ACT block not found');
const { actCompile, actRun } = new Function(m[1] + '; return { actCompile, actRun };')();

const calls = [], ACT = new Proxy({}, { has: () => true, get: (_, k) => (...a) => (calls.push([k, ...a]), k === 'two' ? 2 : undefined), getOwnPropertyDescriptor: () => ({ value: 1, enumerable: true, configurable: true }) });
const real = { goTab: (...a) => calls.push(['goTab', ...a]), pick: (...a) => calls.push(['pick', ...a]), find: id => 'S:' + id };
const ev = (o = {}) => ({ target: 'T', key: 'Enter', stopPropagation() { this.stopped = 1; }, preventDefault() { this.prevented = 1; }, ...o });
function run(src, el = { value: 'v', open: true, checked: true, select() { calls.push(['select']); } }, e = ev(), map = { zoomIn: () => calls.push(['zoomIn']) }) {
  calls.length = 0; const stopped = actRun(new Map(), src, el, e, real, map); return { stopped, e, calls: calls.slice() };
}
// plain calls, literals, this / this.value, sequences
assert.deepStrictEqual(run("goTab('car')").calls, [['goTab', 'car']]);
assert.deepStrictEqual(run("pick(this.value, 3, -1.5, true, null)").calls, [['pick', 'v', 3, -1.5, true, null]]);
assert.deepStrictEqual(run("goTab('a');goTab('b')").calls, [['goTab', 'a'], ['goTab', 'b']]);
assert.deepStrictEqual(run("pick('it\\'s \\\\ ok')").calls, [['pick', "it's \\ ok"]]);
assert.deepStrictEqual(run("pick(find('x1'), this.checked)").calls, [['pick', 'S:x1', true]]);
assert.deepStrictEqual(run("map.zoomIn()").calls, [['zoomIn']]);
assert.deepStrictEqual(run("this.select()").calls, [['select']]);
// conditions and blocks
assert.deepStrictEqual(run("if(event.key==='Enter')goTab('x')").calls, [['goTab', 'x']]);
assert.deepStrictEqual(run("if(event.key==='Escape')goTab('x')").calls, []);
const self = { id: 1 };
assert.deepStrictEqual(run("if(event.target===this)goTab('x')", self, ev({ target: self })).calls, [['goTab', 'x']]);
assert.deepStrictEqual(run("if(event.target===this)goTab('x')", self, ev({ target: {} })).calls, []);
assert.deepStrictEqual(run("if(event.target===this&&(event.key==='Enter'||event.key===' ')){event.preventDefault();pick('s')}", self, ev({ target: self, key: ' ' })).calls, [['pick', 's']]);
assert.strictEqual(run("if(event.target===this&&(event.key==='Enter'||event.key===' ')){event.preventDefault();pick('s')}", self, ev({ target: self, key: ' ' })).e.prevented, 1);
assert.deepStrictEqual(run("if(!this.checked)goTab('n')").calls, []);
// stopPropagation reports back, preventDefault on `return false`
assert.strictEqual(run("event.stopPropagation()").stopped, true);
assert.strictEqual(run("event.stopPropagation();goTab('t')").stopped, true);
assert.strictEqual(run("goTab('t')").stopped, false);
assert.strictEqual(run("goTab('t');return false;").e.prevented, 1);
assert.strictEqual(run("goTab('t')").e.prevented, undefined);
// nothing outside the allowlist or the three roots runs
for (const bad of ['alert(1)', 'eval("1")', 'window.x()', 'this.remove()', 'event.target.remove()', 'this.value=1', 'goTab.constructor("x")()', 'constructor("x")', 'toString()', 'a=1', 'x[0]', 'fetch("/")'])
  assert.throws(() => run(bad, undefined, undefined, undefined), undefined, bad);
const RealACT = { goTab() {} };
assert.throws(() => actRun(new Map(), 'toString()', {}, ev(), RealACT, {}), /not allowed/);
assert.throws(() => actRun(new Map(), 'hasOwnProperty("x")', {}, ev(), RealACT, {}), /not allowed/);

// wiring: no inline handler attributes remain; every called name is allowlisted and declared at the top level
const stray = [...js.matchAll(/\son(click|input|change|keydown|keyup|submit|toggle|focus|blur|load|error|mouse\w+)=["']/g), ...html.matchAll(/\son(click|input|change|keydown|keyup|submit|toggle|focus|blur|load|error|mouse\w+)=["']/g)].length;
assert.strictEqual(stray, 0, stray + ' inline on*= handler(s) left');
const allow = new Set((js.match(/const ACT = \{([\s\S]*?)\};/) || [])[1].split(',').map(s => s.trim()).filter(Boolean));
assert(allow.size > 50, 'ACT list missing');
const used = new Set();
for (const s of [js, html]) for (const x of s.matchAll(/\sdata-on-\w+=("([^"]*)"|'([^']*)')/g)) {
  const t = (x[2] ?? x[3]).replace(/\$\{[^}]*\}/g, '0');
  actCompile(t);                                                   // every handler text parses
  for (const c of t.matchAll(/(?<![\w$.'])()([A-Za-z_$][\w$]*)\s*\(/g)) if (!['if', 'return'].includes(c[2])) used.add(c[2]);
}
for (const n of used) assert(allow.has(n), 'handler calls ' + n + ', which is not on the ACT allowlist');
const WB = String.fromCharCode(92) + 'b';
for (const n of allow) assert(new RegExp('^(async )?function ' + n + WB + '|^(const|let|var) ' + n + WB, 'm').test(js), 'ACT lists ' + n + ', not declared at the top level of app.js');
console.log('test_actions: all passed (' + used.size + ' handler functions)');
// CSP: script-src has no 'unsafe-inline', and every inline script left in index.html is allowed by hash
const csp = (html.match(/Content-Security-Policy" content="([^"]*)"/) || [])[1]; assert(csp, 'meta CSP missing');
const ss = (csp.match(/script-src([^;]*);/) || [])[1]; assert(ss && !/unsafe-inline|unsafe-eval/.test(ss), "script-src must not allow 'unsafe-inline' or 'unsafe-eval'");
const crypto = require('crypto');
for (const x of html.replace(/<!--[^]*?-->/g, '').matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([^]*?)<\/script>/g)) {
  if (/ld\+json/.test(x[1])) continue;
  assert(ss.includes("'sha256-" + crypto.createHash('sha256').update(x[2]).digest('base64') + "'"), 'an inline script is not allowed by hash in script-src: ' + x[2].slice(0, 50));
}
console.log('test_actions: CSP ok');
