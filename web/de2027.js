// Germany 2027 notice (tax cut ends, price cap starts), shared by the app (index.html) and the generated pages with German prices.
// The state comes from the clock alone, so it switches on time without a deploy. Tested by tools/test_de2027.js.
// shortcut: no cap_active state, add it with the official maximum prices (phase 2, docs/de-2027-inventory.md).
(function (root) {
  const UNTIL = [['rebate_ending', Date.parse('2026-12-31T23:00:00Z')],   // 1 Jan 00:00 in Berlin
    ['gap', Date.parse('2027-01-06T11:00:00Z')],                          // 6 Jan 12:00 in Berlin
    ['cap_pending', Date.parse('2027-04-30T22:00:00Z')]];                 // 1 May 00:00 in Berlin
  const TXT = {
    en: { h: 'Germany', x: 'Close', rebate_ending: "Germany's fuel tax cut ends on 31 Dec 2026. Tax then rises by about 17 ct/l. Prices may start rising earlier.",
      gap: 'The tax cut has ended. The price cap starts on 6 January at 12:00. Until then, prices can rise at any time.', cap_pending: 'The current maximum price is not available yet.' },
    de: { h: 'Deutschland', x: 'Schließen', rebate_ending: 'Der Tankrabatt endet am 31.12.2026. Die Steuer steigt dann um rund 17 ct/l. Ein Teil kann schon vorher im Preis ankommen.',
      gap: 'Der Tankrabatt ist beendet. Der Spritpreisdeckel gilt ab 6. Januar, 12 Uhr. Bis dahin können Preise jederzeit steigen.', cap_pending: 'Der aktuelle Höchstpreis liegt uns noch nicht vor.' },
    sv: { h: 'Tyskland', x: 'Stäng', rebate_ending: 'Tysklands skattesänkning på drivmedel upphör den 31 december 2026. Skatten höjs då med cirka 17 cent per liter. Priserna kan börja stiga tidigare.',
      gap: 'Skattesänkningen har upphört. Pristaket börjar gälla den 6 januari klockan 12.00. Fram till dess kan priserna höjas när som helst.', cap_pending: 'Det aktuella högsta priset är inte tillgängligt ännu.' },
    fr: { h: 'Allemagne', x: 'Fermer', rebate_ending: 'La baisse de taxe sur les carburants en Allemagne prend fin le 31 décembre 2026. La taxe augmentera alors d’environ 17 ct/l. Les prix peuvent commencer à monter avant.',
      gap: 'La baisse de taxe a pris fin. Le plafonnement des prix commence le 6 janvier à 12 h 00. D’ici là, les prix peuvent augmenter à tout moment.', cap_pending: 'Le prix maximal actuel n’est pas encore disponible.' },
    es: { h: 'Alemania', x: 'Cerrar', rebate_ending: 'La rebaja fiscal de los carburantes en Alemania termina el 31 de diciembre de 2026. El impuesto subirá entonces unos 17 ct/l. Los precios pueden empezar a subir antes.',
      gap: 'La rebaja fiscal ha terminado. El tope de precios empieza el 6 de enero a las 12:00. Hasta entonces, los precios pueden subir en cualquier momento.', cap_pending: 'El precio máximo actual aún no está disponible.' },
    it: { h: 'Germania', x: 'Chiudi', rebate_ending: 'Il taglio delle tasse sui carburanti in Germania termina il 31 dicembre 2026. La tassa aumenterà poi di circa 17 ct/l. I prezzi possono iniziare a salire prima.',
      gap: 'Il taglio delle tasse è terminato. Il tetto ai prezzi parte il 6 gennaio alle 12:00. Fino ad allora i prezzi possono salire in qualsiasi momento.', cap_pending: 'Il prezzo massimo attuale non è ancora disponibile.' },
    nl: { h: 'Duitsland', x: 'Sluiten', rebate_ending: 'De Duitse belastingverlaging op brandstof eindigt op 31 december 2026. De belasting stijgt dan met ongeveer 17 ct/l. Prijzen kunnen al eerder gaan stijgen.',
      gap: 'De belastingverlaging is afgelopen. Het prijsplafond gaat in op 6 januari om 12:00 uur. Tot die tijd kunnen prijzen op elk moment stijgen.', cap_pending: 'De huidige maximumprijs is nog niet beschikbaar.' },
  };
  const KEY = 'efp_de27';   // the state the visitor closed: the next state shows once again
  const state = now => (UNTIL.find(([, end]) => now < end) || [''])[0];
  const text = (lang, now) => { const s = state(now), x = TXT[lang] || TXT.en; return s ? x[s] : ''; };
  const closed = () => { try { return localStorage.getItem(KEY); } catch (_) { return null; } };
  function render(el, lang, show) {
    if (!el) return;
    const s = state(Date.now()), x = TXT[lang] || TXT.en;
    el.hidden = !show || !s || closed() === s;
    if (el.hidden || el.dataset.k === lang + s) return;
    el.dataset.k = lang + s;
    const p = document.createElement('span'), h = document.createElement('b'), b = document.createElement('button');
    h.textContent = x.h + ': '; p.append(h, x[s]);
    b.type = 'button'; b.textContent = '×'; b.setAttribute('aria-label', x.x);
    b.addEventListener('click', () => { try { localStorage.setItem(KEY, s); } catch (_) {} el.hidden = true; });
    el.replaceChildren(p, b);
  }
  const api = { state, text, render, TXT };
  if (typeof module !== 'undefined') { module.exports = api; return; }
  root.DE27 = api;
  const page = document.querySelector('[data-de27]');   // generated pages: the element is in the page; the app calls render itself
  if (page) { const go = () => render(page, document.documentElement.lang, true); go(); setInterval(go, 60000); }
})(typeof window !== 'undefined' ? window : globalThis);
