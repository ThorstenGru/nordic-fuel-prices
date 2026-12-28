// A full device cache (cache.put throws) must not cost the person a file that was downloaded fine.  node tools/test_sw_quota.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert';
const src = fs.readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8');
for (const [fn, path] of [['versionedData', '/se.json'], ['versionedScript', '/app.js']]) for (const full of [0, 1, 9]) {
  let left = full; const store = new Map([[`https://x${path}?v=1`, new Response('old')]]);
  const cache = { match: async r => store.get(r.url ?? r)?.clone(), keys: async () => [...store.keys()].map(url => ({ url })), delete: async k => store.delete(k.url), put: async (r, res) => { if (left-- > 0) throw new Error('QuotaExceededError'); store.set(r.url, res); } };
  const ctx = vm.createContext({ self: { addEventListener() {}, location: { origin: 'https://x' } }, caches: { open: async () => cache }, fetch: async () => new Response('new'), URL, Response, setTimeout, Promise });
  vm.runInContext(src, ctx);
  const url = new URL(`https://x${path}?v=2`), res = await vm.runInContext(fn, ctx)({ url: url.href }, url);
  assert.strictEqual(await res.text(), 'new', `${fn}, ${full} failed writes`);
  assert.deepStrictEqual([...store.keys()], full > 1 ? [] : [url.href]);      // the older version is always gone, the new one is kept when there is room
}
console.log('test_sw_quota: ok');
