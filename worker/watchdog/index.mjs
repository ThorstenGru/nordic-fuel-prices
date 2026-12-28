// Stale-data alarm for eurofuelprices.com. Cron every 30 min: reads meta.json, pushes a phone notification via ntfy.sh when the
// price data stops updating (the scrape chain can die silently). Free: Workers cron + KV + ntfy.sh. Secret: NTFY_TOPIC (random, acts as the password).
const META = 'https://eurofuelprices.com/meta.json';
const STALE_MIN = 60;                  // the pipeline runs every ~15-30 min; an hour without a new fetch means the chain died (also the site-down alarm: meta.json unreachable)
const DROP_RATIO = 0.7, DROP_MIN = 50; // a country that had >= 50 stations and now has under 70 % of them: a source broke or changed (Hintatutka and ANWB did that before)
const REMIND_MIN = 360;                // while still stale, repeat the alert every 6 h
const CTY_REMIND_MIN = 1440;           // a country that stays stale: repeat once a day

// Pure: { ok, ageMin, why } from the meta.json text (or null when it could not be fetched). Exported for tests.
export function judge(meta, nowMs) {
  if (!meta) return { ok: false, ageMin: null, why: 'meta.json could not be fetched' };
  const t = Date.parse(meta.fetched_at);
  if (!isFinite(t)) return { ok: false, ageMin: null, why: 'meta.json has no valid fetched_at' };
  const ageMin = Math.round((nowMs - t) / 60000);
  if (ageMin < -5) return { ok: false, ageMin, why: 'meta.json fetched_at lies in the future (clock or file error)' };   // 5 min of clock skew is fine
  return ageMin > STALE_MIN ? { ok: false, ageMin, why: `no new price data for ${(ageMin / 60).toFixed(1)} h` } : { ok: true, ageMin, why: 'fresh' };
}

// Pure: sorted codes of the countries meta.json marks stale (one country's feed dying while the rest is fresh never moves the global fetched_at).
export function staleCountries(meta) {
  return ((meta && meta.countries) || []).filter(c => c && c.status === 'stale' && c.country).map(c => c.country).sort();
}

// Pure: "CC old>new" for countries whose station count fell under DROP_RATIO of the remembered baseline. Exported for tests.
export function droppedCountries(meta, base) {
  return ((meta && meta.countries) || []).filter(c => c && c.country && typeof c.station_count === 'number' && base[c.country] >= DROP_MIN && c.station_count < base[c.country] * DROP_RATIO)
    .map(c => `${c.country} ${base[c.country]}>${c.station_count}`).sort();
}
// Pure: the baseline moves with normal changes and stays put while a country is in the dropped state (so the alarm clears only when it recovers).
export function nextBase(meta, base) {
  const out = { ...base };
  for (const c of (meta && meta.countries) || []) {
    if (!c || !c.country || typeof c.station_count !== 'number') continue;
    if (!(c.country in out) || c.station_count >= out[c.country] * DROP_RATIO) out[c.country] = c.station_count;
  }
  return out;
}

const CHARGER_CC = ['DK', 'DE'];       // the ChargeFinder countries that were live first; a rotated key or a block stops them all
const CHARGER_MAX_DAYS = 14;           // the files refresh weekly
// Pure: codes of the charger files whose `generated` date is older than CHARGER_MAX_DAYS (a file that could not be read is not reported: the site itself being down is the other alarm). Exported for tests.
export function staleChargers(files, nowMs) {
  return Object.entries(files).filter(([, g]) => { const t = Date.parse(g); return isFinite(t) && (nowMs - t) / 864e5 > CHARGER_MAX_DAYS; }).map(([cc]) => cc).sort();
}

async function watchSet(env, key, list, nowMs, title, okTitle, note) {
  // compared by country only: the counts in "FI 400>100" change at every check and would look like a new set each time
  const now = list.join(','), id = list.map(x => x.split(' ')[0]).join(','), c = JSON.parse((await env.STATE.get(key)) || '{"seen":"","alerted":"","t":0}');
  if (id && id === c.seen && (id !== c.alerted || nowMs - c.t > CTY_REMIND_MIN * 60000)) {
    await push(env, 'EuroFuelPrices: ' + title, 'Affected: ' + now + '. ' + note, 'warning');
    c.alerted = id; c.t = nowMs;
  } else if (!id && c.alerted) {
    await push(env, 'EuroFuelPrices: ' + okTitle, 'Was affected: ' + c.alerted + '.', 'white_check_mark');
    c.alerted = ''; c.t = nowMs;
  }
  c.seen = id;
  await env.STATE.put(key, JSON.stringify(c));
}

async function push(env, title, body, tags) {
  if (!env.NTFY_TOPIC) throw new Error('NTFY_TOPIC secret is not set');   // never post to the public ntfy.sh/undefined
  const r = await fetch('https://ntfy.sh/' + env.NTFY_TOPIC, { method: 'POST', body, headers: { Title: title, Tags: tags, Priority: tags === 'rotating_light' ? 'high' : 'default' } });
  if (!r.ok) throw new Error('ntfy push failed: HTTP ' + r.status);
}

export async function check(env, nowMs = Date.now()) {
  let meta = null;
  try { const r = await fetch(META + '?w=' + Math.floor(nowMs / 60000), { signal: AbortSignal.timeout(15000) }); if (r.ok) meta = await r.json(); } catch (_) {}
  const v = judge(meta, nowMs);
  const prev = JSON.parse((await env.STATE.get('s')) || '{"s":"ok","t":0}');
  if (!v.ok && (prev.s !== 'stale' || nowMs - prev.t > REMIND_MIN * 60000)) {
    await push(env, 'EuroFuelPrices: data is stale', v.why + '. Check the scrape workflow on GitHub Actions.', 'rotating_light');
    await env.STATE.put('s', JSON.stringify({ s: 'stale', t: nowMs }));
  } else if (v.ok && prev.s === 'stale') {
    await push(env, 'EuroFuelPrices: data is fresh again', `Last fetch ${v.ageMin} min ago.`, 'white_check_mark');
    await env.STATE.put('s', JSON.stringify({ s: 'ok', t: nowMs }));
  }
  // sets that must stay empty: stale countries and charger files that stopped refreshing. Alert when the same set is seen in two checks in a row (30 min, no flapping),
  // again only when the set changes or after a day; one message when it is empty again.
  if (meta) {
    await watchSet(env, 'c', staleCountries(meta), nowMs, 'country feed stale', 'country feeds fresh again', 'The rest of the data is still updating.');
    const base = JSON.parse((await env.STATE.get('n')) || '{}');
    await watchSet(env, 'd', droppedCountries(meta, base), nowMs, 'country lost stations', 'station counts recovered', 'A source may have changed; check the scrape log of that country.');
    await env.STATE.put('n', JSON.stringify(nextBase(meta, base)));
    const files = {};
    for (const cc of CHARGER_CC) {
      try { const r = await fetch(`https://eurofuelprices.com/ev_${cc.toLowerCase()}.json?w=${Math.floor(nowMs / 60000)}`, { signal: AbortSignal.timeout(15000) }); if (r.ok) files[cc] = (await r.json()).generated; } catch (_) {}
    }
    await watchSet(env, 'e', staleChargers(files, nowMs), nowMs, 'charger data stale', 'charger data fresh again', 'ChargeFinder may have changed its key; see the scrape workflow log.');
  }
  return v;
}

export default { scheduled: (_e, env, ctx) => ctx.waitUntil(check(env)) };
