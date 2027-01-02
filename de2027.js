// Germany 2027 notice (tax cut ends, price cap starts), shared by the app (index.html) and the generated pages with German prices.
// The state comes from the clock alone, so it switches on time without a deploy. Tested by tools/test_de2027.js.
// The official maximum prices come from de_price_cap.json (src/cap_import.py); without a valid one the notice says so.
(function (root) {
  const UNTIL = [['rebate_ending', Date.parse('2026-12-31T23:00:00Z')],   // 1 Jan 00:00 in Berlin
    ['gap', Date.parse('2027-01-06T11:00:00Z')],                          // 6 Jan 12:00 in Berlin
    ['cap_pending', Date.parse('2027-04-30T22:00:00Z')]];                 // 1 May 00:00 in Berlin
  const TXT = {
    en: { h: 'Germany', since: 'Maximum price since', mw: 'Motorway', under: '{x} ct below the maximum price', mwst: 'Motorway: higher maximum price', x: 'Close', rebate_ending: "Germany's fuel tax cut ends on 31 Dec 2026. Tax then rises by about 17 ct/l. Prices may start rising earlier.",
      gap: 'The tax cut has ended. The price cap starts on 6 January at 12:00. Until then, prices can rise at any time.', cap_pending: 'The current maximum price is not available yet.' },
    de: { h: 'Deutschland', since: 'Höchstpreis seit', mw: 'Autobahn', under: '{x} ct unter dem Höchstpreis', mwst: 'Autobahn: höherer Höchstpreis', x: 'Schließen', rebate_ending: 'Der Tankrabatt endet am 31.12.2026. Die Steuer steigt dann um rund 17 ct/l. Ein Teil kann schon vorher im Preis ankommen.',
      gap: 'Der Tankrabatt ist beendet. Der Spritpreisdeckel gilt ab 6. Januar, 12 Uhr. Bis dahin können Preise jederzeit steigen.', cap_pending: 'Der aktuelle Höchstpreis liegt uns noch nicht vor.' },
    sv: { h: 'Tyskland', since: 'Högsta pris sedan', mw: 'Motorväg', under: '{x} cent under högsta priset', mwst: 'Motorväg: högre pristak', x: 'Stäng', rebate_ending: 'Tysklands skattesänkning på drivmedel upphör den 31 december 2026. Skatten höjs då med cirka 17 cent per liter. Priserna kan börja stiga tidigare.',
      gap: 'Skattesänkningen har upphört. Pristaket börjar gälla den 6 januari klockan 12.00. Fram till dess kan priserna höjas när som helst.', cap_pending: 'Det aktuella högsta priset är inte tillgängligt ännu.' },
    fr: { h: 'Allemagne', since: 'Prix maximal depuis le', mw: 'Autoroute', under: '{x} ct sous le prix maximal', mwst: 'Autoroute : prix maximal plus élevé', x: 'Fermer', rebate_ending: 'La baisse de taxe sur les carburants en Allemagne prend fin le 31 décembre 2026. La taxe augmentera alors d’environ 17 ct/l. Les prix peuvent commencer à monter avant.',
      gap: 'La baisse de taxe a pris fin. Le plafonnement des prix commence le 6 janvier à 12 h 00. D’ici là, les prix peuvent augmenter à tout moment.', cap_pending: 'Le prix maximal actuel n’est pas encore disponible.' },
    es: { h: 'Alemania', since: 'Precio máximo desde el', mw: 'Autopista', under: '{x} ct por debajo del precio máximo', mwst: 'Autopista: precio máximo más alto', x: 'Cerrar', rebate_ending: 'La rebaja fiscal de los carburantes en Alemania termina el 31 de diciembre de 2026. El impuesto subirá entonces unos 17 ct/l. Los precios pueden empezar a subir antes.',
      gap: 'La rebaja fiscal ha terminado. El tope de precios empieza el 6 de enero a las 12:00. Hasta entonces, los precios pueden subir en cualquier momento.', cap_pending: 'El precio máximo actual aún no está disponible.' },
    it: { h: 'Germania', since: 'Prezzo massimo dal', mw: 'Autostrada', under: '{x} ct sotto il prezzo massimo', mwst: 'Autostrada: prezzo massimo più alto', x: 'Chiudi', rebate_ending: 'Il taglio delle tasse sui carburanti in Germania termina il 31 dicembre 2026. La tassa aumenterà poi di circa 17 ct/l. I prezzi possono iniziare a salire prima.',
      gap: 'Il taglio delle tasse è terminato. Il tetto ai prezzi parte il 6 gennaio alle 12:00. Fino ad allora i prezzi possono salire in qualsiasi momento.', cap_pending: 'Il prezzo massimo attuale non è ancora disponibile.' },
    nl: { h: 'Duitsland', since: 'Maximumprijs sinds', mw: 'Snelweg', under: '{x} ct onder de maximumprijs', mwst: 'Snelweg: hogere maximumprijs', x: 'Sluiten', rebate_ending: 'De Duitse belastingverlaging op brandstof eindigt op 31 december 2026. De belasting stijgt dan met ongeveer 17 ct/l. Prijzen kunnen al eerder gaan stijgen.',
      gap: 'De belastingverlaging is afgelopen. Het prijsplafond gaat in op 6 januari om 12:00 uur. Tot die tijd kunnen prijzen op elk moment stijgen.', cap_pending: 'De huidige maximumprijs is nog niet beschikbaar.' },
  };
  const KEY = 'efp_de27';   // the state the visitor closed: the next state shows once again
  let data = null;
  const STALE = 7 * 864e5;   // no new value for a week (Easter needs 5 days): better none than an old one
  function capAt(d, now) {   // the version valid now, or null
    if (!d || !d.enabled || !(now < Date.parse(d.end))) return null;
    const c = d.caps.filter(c => Date.parse(c.valid_from) <= now).sort((a, b) => (a.valid_from + a.published_on < b.valid_from + b.published_on ? 1 : -1))[0];
    return c && now - Date.parse(c.valid_from) < STALE ? c : null;
  }
  const state = (now, d = data) => { const s = (UNTIL.find(([, end]) => now < end) || [''])[0]; return s === 'gap' || s === 'rebate_ending' ? s : capAt(d, now) ? 'cap_active' : s; };
  function text(lang, now, d = data) {
    const s = state(now, d), x = TXT[lang] || TXT.en;
    if (s !== 'cap_active') return s ? x[s] : '';
    const c = capAt(d, now), eur = m => (m / 1000).toLocaleString(lang, { minimumFractionDigits: 2, maximumFractionDigits: 3 }) + ' €';
    const line = p => `E5 ${eur(p.e5)} · E10 ${eur(p.e10)} · Diesel ${eur(p.diesel)}`;
    const day = new Date(c.valid_from).toLocaleString(lang, { timeZone: 'Europe/Berlin', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    return `${x.since} ${day}: ${line(c.regular)}. ${x.mw}: ${line(c.motorway)}. (MTS-K)`;
  }
  // distance of one station price to the maximum valid when it was read; "above" is deliberately never shown (needs a legal check and repeated readings)
  function capLine(station, price, lang, d = data) {
    const fuel = { E5: 'e5', E10: 'e10', DIESEL: 'diesel' }[price.fuel_type], read = Date.parse(price.checked_at || price.updated_at);
    const c = fuel && read ? capAt(d, read) : null; if (!c) return '';
    const left = (station.motorway ? c.motorway : c.regular)[fuel] - Math.round(price.price * 1000); if (left < 0) return '';
    const x = TXT[lang] || TXT.en;
    return x.under.replace('{x}', Math.round(left / 10)) + (station.motorway ? ' · ' + x.mwst : '');
  }
  const closed = () => { try { return localStorage.getItem(KEY); } catch (_) { return null; } };
  function render(el, lang, show) {
    if (!el) return;
    const s = state(Date.now()), x = TXT[lang] || TXT.en;
    el.hidden = !show || !s || closed() === s;
    const msg = text(lang, Date.now());
    if (el.hidden || el.dataset.k === lang + msg) return;
    el.dataset.k = lang + msg;
    const p = document.createElement('span'), h = document.createElement('b'), b = document.createElement('button');
    h.textContent = x.h + ': '; p.append(h, msg);
    b.type = 'button'; b.textContent = '×'; b.setAttribute('aria-label', x.x);
    b.addEventListener('click', () => { try { localStorage.setItem(KEY, s); } catch (_) {} el.hidden = true; });
    el.replaceChildren(p, b);
  }
  const api = { state, text, render, capAt, capLine, TXT };
  if (typeof module !== 'undefined') { module.exports = api; return; }
  root.DE27 = api;
  const load = () => fetch('/de_price_cap.json').then(r => r.ok ? r.json() : null).then(d => { if (d && Array.isArray(d.caps)) data = d; }).catch(() => {});
  load(); setInterval(load, 15 * 60000);   // an open page gets the next value; the notice is redrawn every minute
  const page = document.querySelector('[data-de27]');   // generated pages: the element is in the page; the app calls render itself
  if (page) { const go = () => render(page, document.documentElement.lang, true); go(); load().then(go); setInterval(go, 60000); }
})(typeof window !== 'undefined' ? window : globalThis);
