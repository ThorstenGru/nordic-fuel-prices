// Telegram price-alert bot for Belgium: webhook (POST /api/tg, called by Telegram) and the job API (GET /api/tg/subs, POST /api/tg/done, called by tools/tg_alerts.py in GitHub Actions).
// Privacy: per chat we keep the chat id, the location rounded to 0.02 degrees (~2 km), fuel, radius, language and two dates. /stop deletes the row at once, rows expire after 90 days
// unless renewed. Nothing is logged, no message text is stored. Setup and operations: docs/OPERATIONS.md (Telegram alerts), design: docs/ALERTS_BE_PLAN_2026-12-21.md.
export const BE = { la: [49.4, 51.6], lo: [2.5, 6.5] };           // rough box around Belgium; anything outside is refused for now
export const EXPIRE_DAYS = 90;
export const FUELS = ['diesel', 'p95'];

const json = (o, status) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const inBox = (v, [lo, hi]) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;
export const inBelgium = (la, lo) => inBox(la, BE.la) && inBox(lo, BE.lo);
export const roundLoc = v => Math.round(v * 50) / 50;             // 0.02 degree
export const day = now => new Date(now).toISOString().slice(0, 10);
export const expires = since => new Date(Date.parse(since) + EXPIRE_DAYS * 864e5).toISOString().slice(0, 10);
export const langOf = lc => /^fr/i.test(lc || '') ? 'fr' : /^en/i.test(lc || '') ? 'en' : 'nl';

export async function safeEq(a, b) {   // compare SHA-256 digests: constant length, so no early return on a length mismatch
  const h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([h(a), h(b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return d === 0;
}

// Pure: a Telegram update -> what the user wants, or null (groups, channels, edits, anything we do not handle).
export function parse(u) {
  const cb = u && u.callback_query;
  if (cb) return cb.message && cb.message.chat && cb.message.chat.type === 'private' ? { type: 'cb', chat: cb.message.chat.id, data: String(cb.data || ''), cbid: cb.id, lc: cb.from && cb.from.language_code } : null;
  const m = u && u.message;
  if (!m || !m.chat || m.chat.type !== 'private') return null;
  const base = { chat: m.chat.id, lc: m.from && m.from.language_code };
  if (m.location) return { ...base, type: 'loc', lat: m.location.latitude, lon: m.location.longitude };
  const [c, a] = String(m.text || '').trim().split(/\s+/);
  const cmd = (c || '').toLowerCase().replace(/@\w+$/, '');
  if (cmd === '/start' || cmd === '/help') return { ...base, type: 'start' };
  if (cmd === '/stop' || cmd === '/delete') return { ...base, type: 'stop' };
  if (cmd === '/status') return { ...base, type: 'status' };
  if (cmd === '/renew') return { ...base, type: 'renew' };
  if (cmd === '/fuel') return { ...base, type: 'fuel' };
  if (cmd === '/radius') return { ...base, type: 'radius', n: /^\d{1,2}$/.test(a || '') ? +a : NaN };
  return { ...base, type: 'help' };
}

const FUEL_NAME = { nl: { diesel: 'Diesel', p95: 'Benzine 95' }, fr: { diesel: 'Diesel', p95: 'Essence 95' }, en: { diesel: 'Diesel', p95: 'Petrol 95' } };
const T = {
  nl: {
    start: 'Hallo! Ik meld je wanneer de goedkoopste pomp in jouw buurt (België) minstens 3 cent goedkoper wordt.\n\n1. Stuur je locatie (paperclip, dan Locatie).\n2. Kies je brandstof.\n\nIk bewaar alleen je chat-id, je locatie afgerond op ongeveer 2 km, je brandstof en je straal. Prijzen zijn indicatief (bron ANWB, geen tijdstempel per prijs). /stop wist alles meteen. Meer: eurofuelprices.com/privacy.html',
    fuelQ: 'Welke brandstof?', outside: 'Voorlopig alleen België. Stuur een locatie in België.', needLoc: 'Stuur eerst je locatie (paperclip, dan Locatie).',
    saved: (f, r) => `Klaar: ${f}, straal ${r} km. Binnen enkele uren stuur ik de huidige laagste prijs, daarna alleen bij een daling van 3 cent of meer. /radius 2 tot 20, /fuel, /status, /stop.`,
    status: (f, r, la, lo, d, e) => `${f}, straal ${r} km, rond ${la}, ${lo}. Laatste bericht: ${d || 'nog geen'}. Loopt af op ${e}; /renew verlengt.`,
    stopped: 'Alles gewist. Je krijgt geen berichten meer.', renewed: e => `Verlengd tot ${e}.`, radiusBad: 'Gebruik /radius gevolgd door een getal van 2 tot 20.', none: 'Je hebt nog geen alert. Stuur je locatie.',
  },
  fr: {
    start: 'Bonjour ! Je vous préviens quand la pompe la moins chère près de chez vous (Belgique) baisse d\'au moins 3 centimes.\n\n1. Envoyez votre position (trombone, puis Position).\n2. Choisissez le carburant.\n\nJe ne garde que votre identifiant de chat, votre position arrondie à environ 2 km, le carburant et le rayon. Prix indicatifs (source ANWB, sans horodatage par prix). /stop efface tout immédiatement. Plus : eurofuelprices.com/privacy.html',
    fuelQ: 'Quel carburant ?', outside: 'Pour l\'instant uniquement la Belgique. Envoyez une position en Belgique.', needLoc: 'Envoyez d\'abord votre position (trombone, puis Position).',
    saved: (f, r) => `C'est fait : ${f}, rayon ${r} km. Dans quelques heures je vous envoie le prix le plus bas actuel, ensuite seulement en cas de baisse de 3 centimes ou plus. /radius 2 à 20, /fuel, /status, /stop.`,
    status: (f, r, la, lo, d, e) => `${f}, rayon ${r} km, autour de ${la}, ${lo}. Dernier message : ${d || 'aucun'}. Expire le ${e} ; /renew prolonge.`,
    stopped: 'Tout est effacé. Vous ne recevrez plus de messages.', renewed: e => `Prolongé jusqu'au ${e}.`, radiusBad: 'Utilisez /radius suivi d\'un nombre de 2 à 20.', none: 'Vous n\'avez pas encore d\'alerte. Envoyez votre position.',
  },
  en: {
    start: 'Hello! I tell you when the cheapest pump near you (Belgium) gets at least 3 cents cheaper.\n\n1. Send your location (paperclip, then Location).\n2. Choose your fuel.\n\nI keep only your chat id, your location rounded to about 2 km, your fuel and your radius. Prices are indicative (source ANWB, no timestamp per price). /stop deletes everything at once. More: eurofuelprices.com/privacy.html',
    fuelQ: 'Which fuel?', outside: 'Belgium only for now. Send a location in Belgium.', needLoc: 'Send your location first (paperclip, then Location).',
    saved: (f, r) => `Done: ${f}, radius ${r} km. Within a few hours I send the current lowest price, after that only when it drops by 3 cents or more. /radius 2 to 20, /fuel, /status, /stop.`,
    status: (f, r, la, lo, d, e) => `${f}, radius ${r} km, around ${la}, ${lo}. Last message: ${d || 'none yet'}. Expires ${e}; /renew extends it.`,
    stopped: 'Everything deleted. You will get no more messages.', renewed: e => `Extended until ${e}.`, radiusBad: 'Use /radius followed by a number from 2 to 20.', none: 'You have no alert yet. Send your location.',
  },
};
export const text = (lang, key, ...a) => { const v = (T[lang] || T.nl)[key]; return typeof v === 'function' ? v(...a) : v; };
const kbd = lang => ({ inline_keyboard: [FUELS.map(f => ({ text: FUEL_NAME[lang][f], callback_data: 'f:' + f }))] });

async function call(env, method, body) {
  try { await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) }); } catch (_) {}
}
const say = (env, chat, t, extra) => call(env, 'sendMessage', { chat_id: chat, text: t, ...extra });

// One update. DB writes use bound parameters only.
export async function handle(u, env, now = Date.now()) {
  const q = parse(u); if (!q) return;
  const row = await env.DB.prepare('SELECT * FROM subs WHERE chat_id = ?').bind(q.chat).first();
  const lang = (row && row.lang) || langOf(q.lc), today = day(now);
  const saved = r => say(env, q.chat, text(lang, 'saved', FUEL_NAME[lang][r.fuel], r.radius));
  if (q.type === 'start' || q.type === 'help') return say(env, q.chat, text(lang, 'start'));
  if (q.type === 'stop') { await env.DB.prepare('DELETE FROM subs WHERE chat_id = ?').bind(q.chat).run(); return say(env, q.chat, text(lang, 'stopped')); }
  if (q.type === 'loc') {
    if (!inBelgium(q.lat, q.lon)) return say(env, q.chat, text(lang, 'outside'));
    const la = roundLoc(q.lat), lo = roundLoc(q.lon);   // rounded before anything is stored
    await env.DB.prepare('INSERT INTO subs (chat_id, lat, lon, radius, lang, since) VALUES (?, ?, ?, 5, ?, ?) ON CONFLICT (chat_id) DO UPDATE SET lat = ?, lon = ?, base = NULL, sent_day = NULL, since = ?, warned = 0')
      .bind(q.chat, la, lo, lang, today, la, lo, today).run();
    const r = await env.DB.prepare('SELECT * FROM subs WHERE chat_id = ?').bind(q.chat).first();
    return r.fuel ? saved(r) : say(env, q.chat, text(lang, 'fuelQ'), { reply_markup: kbd(lang) });
  }
  if (q.type === 'cb') {
    await call(env, 'answerCallbackQuery', { callback_query_id: q.cbid });
    const f = q.data.startsWith('f:') ? q.data.slice(2) : '';
    if (!FUELS.includes(f)) return;
    if (!row) return say(env, q.chat, text(lang, 'needLoc'));
    await env.DB.prepare('UPDATE subs SET fuel = ?, base = NULL, sent_day = NULL WHERE chat_id = ?').bind(f, q.chat).run();
    return saved({ ...row, fuel: f });
  }
  if (!row) return say(env, q.chat, text(lang, 'none'));
  if (q.type === 'fuel') return say(env, q.chat, text(lang, 'fuelQ'), { reply_markup: kbd(lang) });
  if (q.type === 'radius') {
    if (!(q.n >= 2 && q.n <= 20)) return say(env, q.chat, text(lang, 'radiusBad'));
    await env.DB.prepare('UPDATE subs SET radius = ?, base = NULL, sent_day = NULL WHERE chat_id = ?').bind(q.n, q.chat).run();
    return saved({ ...row, radius: q.n });
  }
  if (q.type === 'renew') { await env.DB.prepare('UPDATE subs SET since = ?, warned = 0 WHERE chat_id = ?').bind(today, q.chat).run(); return say(env, q.chat, text(lang, 'renewed', expires(today))); }
  if (q.type === 'status') return say(env, q.chat, text(lang, 'status', row.fuel ? FUEL_NAME[lang][row.fuel] : '-', row.radius, row.lat.toFixed(2), row.lon.toFixed(2), row.sent_day, expires(row.since)));
}

// POST /api/tg: Telegram proves itself with the secret token it was given when the webhook was set. Always answers 200 once authenticated (Telegram retries on errors).
export async function webhook(req, env, now = Date.now()) {
  const sec = env.TG_WEBHOOK_SECRET || '';
  if (req.method !== 'POST' || !sec || !(await safeEq(req.headers.get('X-Telegram-Bot-Api-Secret-Token') || '', sec))) return json({ error: 'auth' }, 401);
  try { await handle(await req.json(), env, now); } catch (_) {}
  return json({ ok: true }, 200);
}

// Job API for GitHub Actions (Authorization: Bearer <TG_JOB_SECRET>): the rows to check, and the results to write back.
export async function jobApi(req, env, path) {
  const sec = env.TG_JOB_SECRET || '';
  if (!sec || !(await safeEq(req.headers.get('Authorization') || '', 'Bearer ' + sec))) return json({ error: 'auth' }, 401);
  if (path === '/api/tg/subs' && req.method === 'GET') {
    const r = await env.DB.prepare('SELECT chat_id, lat, lon, fuel, radius, lang, base, sent_day, since, warned FROM subs WHERE fuel IS NOT NULL AND lat IS NOT NULL').all();
    return json({ rows: r.results || [] }, 200);
  }
  if (path === '/api/tg/done' && req.method === 'POST') {
    let b; try { b = await req.json(); } catch (_) { return json({ error: 'request' }, 400); }
    const rows = Array.isArray(b.rows) ? b.rows.slice(0, 5000) : [], drop = Array.isArray(b.drop) ? b.drop.slice(0, 5000) : [];
    const st = [];
    for (const r of rows) {
      if (!Number.isInteger(r.chat_id) || !(r.base === null || typeof r.base === 'number') || !(r.sent_day === null || /^\d{4}-\d\d-\d\d$/.test(r.sent_day)) || ![0, 1].includes(r.warned)) return json({ error: 'request' }, 400);
      st.push(env.DB.prepare('UPDATE subs SET base = ?, sent_day = ?, warned = ? WHERE chat_id = ?').bind(r.base, r.sent_day, r.warned, r.chat_id));
    }
    for (const id of drop) { if (!Number.isInteger(id)) return json({ error: 'request' }, 400); st.push(env.DB.prepare('DELETE FROM subs WHERE chat_id = ?').bind(id)); }
    if (st.length) await env.DB.batch(st);
    return json({ ok: true, updated: rows.length, dropped: drop.length }, 200);
  }
  return json({ error: 'method' }, 405);
}
