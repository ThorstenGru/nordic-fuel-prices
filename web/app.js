// ════════════════════════════════════════════════════
// Constants
// ════════════════════════════════════════════════════
const FLAGE = Object.fromEntries('AT BE HR CZ DK EE FI FR DE GR HU IS IT LV LT LU NL NO PL PT RO SK SI ES SE CH BG RS ME MK AL BA XK AD MD MT CY LI GB IE MC SM TR IL GL EU'.split(' ').map(c => [c, '']));   // keys only: flags are PNG images (FLAGS), never emoji
// Flag as an <img> (Windows renders flag emoji as plain letters). FLAGE = emoji, only for <option> text.
const FLAGS = Object.fromEntries(Object.keys(FLAGE).map(cc => [cc, `<img class="flg" src="flags/${cc.toLowerCase()}.png" alt="" decoding="async">`]));
// ONE line-icon family: inline SVG symbols (sprite at the top of <body>), drawn by .ic (stroke 1.9, round caps). ico('star','sm','fill')
const ico = (id, ...cls) => `<svg class="ic${cls.length ? ' ' + cls.join(' ') : ''}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const CNAMES = {
  AT:'Austria',BE:'Belgium',HR:'Croatia',CZ:'Czechia',DK:'Denmark',EE:'Estonia',
  FI:'Finland',FR:'France',DE:'Germany',GR:'Greece',HU:'Hungary',IS:'Iceland',
  IT:'Italy',LV:'Latvia',LT:'Lithuania',LU:'Luxembourg',NL:'Netherlands',NO:'Norway',
  PL:'Poland',PT:'Portugal',RO:'Romania',SK:'Slovakia',SI:'Slovenia',ES:'Spain',
  SE:'Sweden',CH:'Switzerland',BG:'Bulgaria',RS:'Serbia',ME:'Montenegro',
  MK:'N.Macedonia',AL:'Albania',BA:'Bosnia',XK:'Kosovo',AD:'Andorra',
  MD:'Moldova',MT:'Malta',CY:'Cyprus',LI:'Liechtenstein',
  GB:'United Kingdom',IE:'Ireland',MC:'Monaco',SM:'San Marino',TR:'Türkiye',IL:'Israel',GL:'Greenland',
};
const SYM = {
  EUR:'€',SEK:'kr',NOK:'kr',DKK:'kr',ISK:'kr',
  PLN:'zł',HUF:'Ft',CZK:'Kč',RON:'lei',CHF:'Fr',
  BGN:'лв',RSD:'din',MKD:'ден',ALL:'lek',BAM:'BAM',MDL:'lei',GBP:'£',TRY:'₺',ILS:'₪',
};
const UNIT = { L:'/L', kWh:'/kWh', kg:'/kg' };
const NOM_CC = Object.keys(CNAMES).map(c => c.toLowerCase()).join(',');   // place search only inside the countries we have data for
const PRICE_ZOOM = 13, CLUSTER_ZOOM = 11, PAGE = 40, BUBBLE_ZOOM = 6;   // below BUBBLE_ZOOM, countries that are not loaded yet show as bubbles
// Where a country's bubble sits on a zoomed-out map (roughly where its stations are, not the geometric centre)
const CPT = { AT:[47.6,14.1], BE:[50.6,4.6], HR:[45.4,15.9], CZ:[49.8,15.5], DK:[56.0,9.6], EE:[58.7,25.5], FI:[62.5,26.0], FR:[46.7,2.5],
  DE:[51.0,10.3], GR:[39.1,22.5], HU:[47.1,19.4], IS:[64.9,-18.5], IT:[42.8,12.6], LV:[56.9,24.9], LT:[55.3,23.9], LU:[49.8,6.1],
  NL:[52.2,5.5], NO:[60.8,9.0], PL:[52.0,19.4], PT:[39.6,-8.0], RO:[45.9,25.0], SK:[48.7,19.6], SI:[46.1,14.8], ES:[40.0,-3.7],
  SE:[59.8,15.5], CH:[46.8,8.2], BG:[42.7,25.3], RS:[44.0,20.9], ME:[42.7,19.3], MK:[41.6,21.7], AL:[41.1,20.0], BA:[44.2,17.9],
  XK:[42.6,20.9], AD:[42.55,1.58], MD:[47.2,28.5], MT:[35.9,14.4], CY:[35.0,33.2], LI:[47.15,9.55], GB:[53.0,-1.8], IE:[53.2,-7.7],
  MC:[43.74,7.42], SM:[43.94,12.46], TR:[39.0,34.0], IL:[31.8,35.0], GL:[64.2,-51.7] };

const BBOX = {
  AT:[[46.37,9.52],[49.02,17.16]],  BE:[[49.50,2.50],[51.50,6.40]],   // FI/IT/RO below were too tight (Åland, Lampedusa, east Finland: stations vanished)
  HR:[[42.39,13.49],[46.55,19.45]], CZ:[[48.55,12.10],[51.06,18.87]],
  DK:[[54.56,8.07],[57.77,15.19]],  EE:[[57.52,21.83],[59.68,28.21]],
  FI:[[59.70,19.30],[70.20,31.30]], FR:[[41.33,-5.14],[51.09,9.56]],
  DE:[[47.27,5.87],[55.06,15.04]],  GR:[[34.70,19.30],[41.80,29.70]],
  HU:[[45.70,16.10],[48.60,22.90]], IS:[[63.29,-24.54],[66.56,-13.49]],
  IT:[[35.40,6.60],[47.10,18.60]],  LV:[[55.68,20.97],[57.84,28.24]],
  LT:[[53.90,20.95],[56.45,26.83]], LU:[[49.44,5.73],[50.18,6.53]],
  NL:[[50.75,3.36],[53.55,7.22]],   NO:[[57.97,4.64],[71.19,31.15]],
  PL:[[49.00,14.10],[54.90,24.10]], PT:[[36.84,-9.52],[42.15,-6.19]],
  RO:[[43.60,20.20],[48.30,29.80]], SK:[[47.73,16.84],[49.62,22.57]],
  SI:[[45.42,13.38],[46.88,16.61]], ES:[[27.60,-18.40],[43.79,4.32]],
  SE:[[55.34,11.11],[69.06,24.17]], CH:[[45.80,5.90],[47.80,10.50]],
  BG:[[41.23,22.36],[44.22,28.69]], RS:[[42.23,18.84],[46.19,23.01]],
  ME:[[41.87,18.43],[43.57,20.36]], MK:[[40.85,20.44],[42.37,23.04]],
  AL:[[39.63,19.27],[42.68,21.06]], BA:[[42.55,15.72],[45.28,19.62]],
  XK:[[41.85,20.01],[43.27,21.79]], AD:[[42.43,1.41],[42.66,1.79]],
  MD:[[45.47,26.62],[48.49,30.14]], MT:[[35.78,14.18],[36.08,14.58]],
  CY:[[34.63,32.26],[35.71,34.59]], LI:[[47.05,9.47],[47.27,9.64]],
  GB:[[49.80,-8.70],[60.90,1.90]],  IE:[[51.30,-10.70],[55.50,-5.30]],
  MC:[[43.72,7.40],[43.76,7.45]],   SM:[[43.88,12.40],[43.99,12.52]],
  TR:[[35.80,25.60],[42.20,44.90]], IL:[[29.45,34.20],[33.40,35.90]], GL:[[59.70,-73.50],[83.70,-11.30]],
};
const CB = Object.fromEntries(Object.entries(BBOX).map(([cc,b]) =>
  [cc, L.latLngBounds(b[0], b[1])]
));

// ════════════════════════════════════════════════════
// i18n — English default, switchable to Swedish/German/French/Spanish.
// This is a CLIENT-SIDE preference (localStorage), not separate crawlable URLs per language —
// real per-language SEO would need that too (see docs/ROADMAP.md), this just serves the visitor.
// ════════════════════════════════════════════════════
const I18N = {
en: { fuelAll:'All fuels', tabMap:'Map', tabSearch:'Search', tabList:'List', tabListCount:'List ({n})', tabFilter:'Filter',
  nearbyTitle:'Cheapest Near You', bestPriceNearby:'Best price nearby', 
  noStationsNearby:'No stations within {r} km in {c} yet.', panMore:'Pan the map, or try again once more data has loaded.',
  bestWithinDetail:'Best within {d} · {n} stations within {r} km in {c}', yourCountry:'your country',
  searchPhAddr:'City, address, or station…', searchPhName:'Station name or brand…',
  tabAddress:'Address', tabStationName:'Station name', enterSearchQuery:'Enter a search query above', enterLocationOrStation:'Enter a location or station name',
  searching:'Searching…', locating:'Locating…', nothingFoundFor:'Nothing found for "{q}"', searchErrorPrefix:'Search error: ',
  stationsHeader:'Stations', sortDefault:'Default', sortPrice:'By price ↑', sortDistance:'By distance',
  loadingEllipsis:'Loading…', loadingData:'Loading data…', noMatch:'No stations match. Try adjusting the filters.',
  loadMore:'Load {n} more  ({rem} remaining)',
  labelCountry:'Country', labelFuelType:'Fuel Type', labelLanguage:'Language', resetFilters:'Reset all filters', allCountries:'All countries',
  fuelOpt95:'95 Octane', fuelOpt98:'98+ Octane', fuelOptDiesel:'Diesel', fuelOptLPG:'LPG', fuelOptCNG:'CNG',
  grade_A:'Official feed · stations must report price changes', grade_B:'Official feed · periodic / regulated prices',
  grade_C:'Third-party data · price time unknown', grade_D:'Community-reported prices', grade_L:'Location only',
  justNow:'just now', minAgo:'{m} min ago', hAgo:'{h} h ago', daysAgo:'{d} days ago',
  priceTimeUnknown:'price time unknown', checkedAt:' · pulled {t}', pulledNoTime:'no timestamp from source · pulled by us {t}', priceSetAt:'source timestamp: updated {t}',
  staleNote:'Source temporarily unavailable — showing data from {t}',
  noPricesShort:'No prices', noGpsTitle:'No GPS', go:'Go', youAreHere:'You are here',
  e10ok:'E10-compatible', geoNotSupported:'Geolocation not supported.', locErrorPrefix:'Location error: ', permDenied:'Permission denied.',
  posUnavailable:'Position unavailable.', timedOut:'Timed out.',
  statsStations:'{n} stations', 
  installApp:'Install app',
  trustTitle:'How we grade sources', trustIntro:'Every price shows where it came from and how old it is. We grade each country’s data source so you know how much to trust it:',
  trustLinkLabel:'How we grade sources', trustDismiss:'Got it',
  reportedAgo:'reported {t}', ageUnknown:'age unknown', srcLabel:'Source: {s}', otherSources:'other sources ({n})', sourcesDiffer:'sources differ', regulatedMax:'regulated maximum — not a station price', convertedEur:'converted from EUR' },
sv: { fuelAll:'Alla bränslen', tabMap:'Karta', tabSearch:'Sök', tabList:'Lista', tabListCount:'Lista ({n})', tabFilter:'Filter',
  nearbyTitle:'Billigast nära dig', bestPriceNearby:'Bästa pris i närheten', 
  noStationsNearby:'Inga stationer inom {r} km i {c} än.', panMore:'Panorera kartan, eller försök igen när mer data har laddats.',
  bestWithinDetail:'Bäst inom {d} · {n} stationer inom {r} km i {c}', yourCountry:'ditt land',
  searchPhAddr:'Stad, adress eller station…', searchPhName:'Stationsnamn eller märke…',
  tabAddress:'Adress', tabStationName:'Stationsnamn', enterSearchQuery:'Ange en sökfråga ovan', enterLocationOrStation:'Ange en plats eller stationsnamn',
  searching:'Söker…', locating:'Lokaliserar…', nothingFoundFor:'Inget hittades för "{q}"', searchErrorPrefix:'Sökfel: ',
  stationsHeader:'Stationer', sortDefault:'Standard', sortPrice:'Efter pris ↑', sortDistance:'Efter avstånd',
  loadingEllipsis:'Laddar…', loadingData:'Laddar data…', noMatch:'Inga stationer matchar. Prova att justera filtren.',
  loadMore:'Visa {n} till  ({rem} kvar)',
  labelCountry:'Land', labelFuelType:'Bränsletyp', labelLanguage:'Språk', resetFilters:'Återställ alla filter', allCountries:'Alla länder',
  fuelOpt95:'95 Oktan', fuelOpt98:'98+ Oktan', fuelOptDiesel:'Diesel', fuelOptLPG:'Gasol (LPG)', fuelOptCNG:'Fordonsgas (CNG)',
  grade_A:'Officiellt flöde · stationer måste rapportera prisändringar', grade_B:'Officiellt flöde · periodiska/reglerade priser',
  grade_C:'Tredjepartsdata · okänd pristid', grade_D:'Priser rapporterade av communityn', grade_L:'Endast plats',
  justNow:'just nu', minAgo:'för {m} min sedan', hAgo:'för {h} tim sedan', daysAgo:'för {d} dagar sedan',
  priceTimeUnknown:'okänd pristid', checkedAt:' · hämtad {t}', pulledNoTime:'ingen tidsstämpel från källan · hämtad av oss {t}', priceSetAt:'källans tidsstämpel: uppdaterad {t}',
  staleNote:'Källan är tillfälligt otillgänglig — visar data som hämtades {t}',
  noPricesShort:'Inga priser', noGpsTitle:'Ingen GPS', go:'Kör', youAreHere:'Du är här',
  e10ok:'E10-kompatibel', geoNotSupported:'Geolokalisering stöds inte.', locErrorPrefix:'Platsfel: ', permDenied:'Behörighet nekad.',
  posUnavailable:'Position ej tillgänglig.', timedOut:'Tidsgräns överskriden.',
  statsStations:'{n} stationer', 
  installApp:'Installera app',
  trustTitle:'Så betygsätter vi källor', trustIntro:'Varje pris visar varifrån den kommer och hur gammal den är. Vi betygsätter varje lands datakälla så att du vet hur mycket du kan lita på den:',
  trustLinkLabel:'Så betygsätter vi källor', trustDismiss:'Jag förstår',
  reportedAgo:'rapporterat {t}', ageUnknown:'ålder okänd', srcLabel:'Källa: {s}', otherSources:'andra källor ({n})', sourcesDiffer:'källorna skiljer sig', regulatedMax:'reglerat maxpris — inte ett stationspris', convertedEur:'omräknat från EUR' },
de: { fuelAll:'Alle Kraftstoffe', tabMap:'Karte', tabSearch:'Suche', tabList:'Liste', tabListCount:'Liste ({n})', tabFilter:'Filter',
  nearbyTitle:'Günstigste in der Nähe', bestPriceNearby:'Bester Preis in der Nähe', 
  noStationsNearby:'Noch keine Tankstellen innerhalb von {r} km in {c}.', panMore:'Verschiebe die Karte oder versuche es erneut, sobald mehr Daten geladen sind.',
  bestWithinDetail:'Bester Preis innerhalb {d} · {n} Tankstellen innerhalb von {r} km in {c}', yourCountry:'deinem Land',
  searchPhAddr:'Stadt, Adresse oder Tankstelle…', searchPhName:'Tankstellenname oder Marke…',
  tabAddress:'Adresse', tabStationName:'Tankstellenname', enterSearchQuery:'Gib oben einen Suchbegriff ein', enterLocationOrStation:'Gib einen Ort oder Tankstellennamen ein',
  searching:'Suche läuft…', locating:'Standort wird ermittelt…', nothingFoundFor:'Nichts gefunden für „{q}“', searchErrorPrefix:'Suchfehler: ',
  stationsHeader:'Tankstellen', sortDefault:'Standard', sortPrice:'Nach Preis ↑', sortDistance:'Nach Entfernung',
  loadingEllipsis:'Lädt…', loadingData:'Daten werden geladen…', noMatch:'Keine Tankstellen gefunden. Passe die Filter an.',
  loadMore:'{n} weitere laden  ({rem} übrig)',
  labelCountry:'Land', labelFuelType:'Kraftstoffart', labelLanguage:'Sprache', resetFilters:'Alle Filter zurücksetzen', allCountries:'Alle Länder',
  fuelOpt95:'95 Oktan', fuelOpt98:'98+ Oktan', fuelOptDiesel:'Diesel', fuelOptLPG:'Autogas (LPG)', fuelOptCNG:'Erdgas (CNG)',
  grade_A:'Offizieller Feed · Tankstellen müssen Preisänderungen melden', grade_B:'Offizieller Feed · periodische/regulierte Preise',
  grade_C:'Daten von Drittanbietern · Preiszeitpunkt unbekannt', grade_D:'Von der Community gemeldete Preise', grade_L:'Nur Standort',
  justNow:'gerade eben', minAgo:'vor {m} Min.', hAgo:'vor {h} Std.', daysAgo:'vor {d} Tagen',
  priceTimeUnknown:'Preiszeitpunkt unbekannt', checkedAt:' · abgerufen {t}', pulledNoTime:'kein Zeitstempel der Quelle · von uns abgerufen {t}', priceSetAt:'Zeitstempel der Quelle: aktualisiert {t}',
  staleNote:'Quelle vorübergehend nicht verfügbar — zeige Daten von {t}',
  noPricesShort:'Keine Preise', noGpsTitle:'Kein GPS', go:'Los', youAreHere:'Du bist hier',
  e10ok:'E10-verträglich', geoNotSupported:'Standortbestimmung wird nicht unterstützt.', locErrorPrefix:'Standortfehler: ', permDenied:'Zugriff verweigert.',
  posUnavailable:'Standort nicht verfügbar.', timedOut:'Zeitüberschreitung.',
  statsStations:'{n} Tankstellen', 
  installApp:'App installieren',
  trustTitle:'So bewerten wir Quellen', trustIntro:'Jeder Preis zeigt, woher er stammt und wie alt er ist. Wir bewerten die Datenquelle jedes Landes, damit du weißt, wie sehr du ihr vertrauen kannst:',
  trustLinkLabel:'So bewerten wir Quellen', trustDismiss:'Verstanden',
  reportedAgo:'gemeldet {t}', ageUnknown:'Alter unbekannt', srcLabel:'Quelle: {s}', otherSources:'andere Quellen ({n})', sourcesDiffer:'Quellen weichen ab', regulatedMax:'regulierter Höchstpreis — kein Stationspreis', convertedEur:'aus EUR umgerechnet' },
fr: { fuelAll:'Tous les carburants', tabMap:'Carte', tabSearch:'Recherche', tabList:'Liste', tabListCount:'Liste ({n})', tabFilter:'Filtre',
  nearbyTitle:'Le moins cher près de vous', bestPriceNearby:'Meilleur prix à proximité', 
  noStationsNearby:'Aucune station à moins de {r} km en {c} pour le moment.', panMore:'Déplacez la carte, ou réessayez une fois que plus de données seront chargées.',
  bestWithinDetail:'Meilleur prix à {d} · {n} stations à moins de {r} km en {c}', yourCountry:'votre pays',
  searchPhAddr:'Ville, adresse ou station…', searchPhName:'Nom de station ou marque…',
  tabAddress:'Adresse', tabStationName:'Nom de station', enterSearchQuery:'Saisissez une recherche ci-dessus', enterLocationOrStation:'Saisissez un lieu ou un nom de station',
  searching:'Recherche…', locating:'Localisation…', nothingFoundFor:'Aucun résultat pour « {q} »', searchErrorPrefix:'Erreur de recherche : ',
  stationsHeader:'Stations', sortDefault:'Par défaut', sortPrice:'Par prix ↑', sortDistance:'Par distance',
  loadingEllipsis:'Chargement…', loadingData:'Chargement des données…', noMatch:'Aucune station ne correspond. Essayez d’ajuster les filtres.',
  loadMore:'Afficher {n} de plus  ({rem} restantes)',
  labelCountry:'Pays', labelFuelType:'Type de carburant', labelLanguage:'Langue', resetFilters:'Réinitialiser les filtres', allCountries:'Tous les pays',
  fuelOpt95:'95 Octane', fuelOpt98:'98+ Octane', fuelOptDiesel:'Diesel', fuelOptLPG:'GPL', fuelOptCNG:'GNV',
  grade_A:'Flux officiel · les stations doivent déclarer tout changement de prix', grade_B:'Flux officiel · prix périodiques / réglementés',
  grade_C:'Données tierces · horodatage du prix inconnu', grade_D:'Prix signalés par la communauté', grade_L:'Emplacement uniquement',
  justNow:'à l’instant', minAgo:'il y a {m} min', hAgo:'il y a {h} h', daysAgo:'il y a {d} jours',
  priceTimeUnknown:'horodatage du prix inconnu', checkedAt:' · récupéré {t}', pulledNoTime:'pas d’horodatage de la source · récupéré par nous {t}', priceSetAt:'horodatage de la source : mis à jour {t}',
  staleNote:'Source temporairement indisponible — affichage des données de {t}',
  noPricesShort:'Aucun prix', noGpsTitle:'Pas de GPS', go:'Y aller', youAreHere:'Vous êtes ici',
  e10ok:'compatible E10', geoNotSupported:'La géolocalisation n’est pas prise en charge.', locErrorPrefix:'Erreur de localisation : ', permDenied:'Autorisation refusée.',
  posUnavailable:'Position indisponible.', timedOut:'Délai dépassé.',
  statsStations:'{n} stations', 
  installApp:'Installer l’application',
  trustTitle:'Comment nous évaluons les sources', trustIntro:'Chaque prix indique d’où il vient et son âge. Nous évaluons la source de données de chaque pays pour que vous sachiez à quel point lui faire confiance :',
  trustLinkLabel:'Comment nous évaluons les sources', trustDismiss:'Compris',
  reportedAgo:'signalé {t}', ageUnknown:'ancienneté inconnue', srcLabel:'Source : {s}', otherSources:'autres sources ({n})', sourcesDiffer:'les sources diffèrent', regulatedMax:'prix maximum réglementé — pas un prix de station', convertedEur:'converti depuis EUR' },
es: { fuelAll:'Todos los combustibles', tabMap:'Mapa', tabSearch:'Buscar', tabList:'Lista', tabListCount:'Lista ({n})', tabFilter:'Filtro',
  nearbyTitle:'Más barato cerca de ti', bestPriceNearby:'Mejor precio cerca', 
  noStationsNearby:'Aún no hay estaciones a {r} km en {c}.', panMore:'Mueve el mapa o inténtalo de nuevo cuando se hayan cargado más datos.',
  bestWithinDetail:'Mejor precio a {d} · {n} estaciones a {r} km en {c}', yourCountry:'tu país',
  searchPhAddr:'Ciudad, dirección o estación…', searchPhName:'Nombre de estación o marca…',
  tabAddress:'Dirección', tabStationName:'Nombre de estación', enterSearchQuery:'Introduce una búsqueda arriba', enterLocationOrStation:'Introduce una ubicación o el nombre de una estación',
  searching:'Buscando…', locating:'Localizando…', nothingFoundFor:'No se encontró nada para "{q}"', searchErrorPrefix:'Error de búsqueda: ',
  stationsHeader:'Estaciones', sortDefault:'Predeterminado', sortPrice:'Por precio ↑', sortDistance:'Por distancia',
  loadingEllipsis:'Cargando…', loadingData:'Cargando datos…', noMatch:'Ninguna estación coincide. Prueba a ajustar los filtros.',
  loadMore:'Cargar {n} más  ({rem} restantes)',
  labelCountry:'País', labelFuelType:'Tipo de combustible', labelLanguage:'Idioma', resetFilters:'Restablecer todos los filtros', allCountries:'Todos los países',
  fuelOpt95:'95 Octanos', fuelOpt98:'98+ Octanos', fuelOptDiesel:'Diésel', fuelOptLPG:'GLP', fuelOptCNG:'GNC',
  grade_A:'Fuente oficial · las estaciones deben declarar los cambios de precio', grade_B:'Fuente oficial · precios periódicos / regulados',
  grade_C:'Datos de terceros · hora del precio desconocida', grade_D:'Precios reportados por la comunidad', grade_L:'Solo ubicación',
  justNow:'justo ahora', minAgo:'hace {m} min', hAgo:'hace {h} h', daysAgo:'hace {d} días',
  priceTimeUnknown:'hora del precio desconocida', checkedAt:' · obtenido {t}', pulledNoTime:'sin marca de tiempo de la fuente · obtenido por nosotros {t}', priceSetAt:'marca de tiempo de la fuente: actualizado {t}',
  staleNote:'Fuente temporalmente no disponible — mostrando datos de {t}',
  noPricesShort:'Sin precios', noGpsTitle:'Sin GPS', go:'Ir', youAreHere:'Estás aquí',
  e10ok:'compatible con E10', geoNotSupported:'La geolocalización no es compatible.', locErrorPrefix:'Error de ubicación: ', permDenied:'Permiso denegado.',
  posUnavailable:'Posición no disponible.', timedOut:'Tiempo agotado.',
  statsStations:'{n} estaciones', 
  installApp:'Instalar app',
  trustTitle:'Cómo calificamos las fuentes', trustIntro:'Cada precio muestra de dónde viene y qué antigüedad tiene. Calificamos la fuente de datos de cada país para que sepas cuánto confiar en ella:',
  trustLinkLabel:'Cómo calificamos las fuentes', trustDismiss:'Entendido',
  reportedAgo:'notificado {t}', ageUnknown:'antigüedad desconocida', srcLabel:'Fuente: {s}', otherSources:'otras fuentes ({n})', sourcesDiffer:'las fuentes difieren', regulatedMax:'precio máximo regulado — no es un precio de estación', convertedEur:'convertido desde EUR' },
it: {},
nl: {}
};

// Extra strings (price colouring, country comparison). Missing keys fall back to English.
Object.assign(I18N.en, { routeTab:'Route', rtPreview:'Preview', rtFrom:'From', rtTo:'To', rtPh:'Address or place', rtMyLoc:'My location', rtPickMap:'Pick on map', rtTapMap:'Tap the map to set the {w}', rtStart:'start', rtEnd:'destination', rtWidth:'Corridor width', rtHideUnknown:'Hide prices of unknown age', rtSearching:'Searching places…', rtRouting:'Calculating route…', rtLoading:'Loading prices: {c}…', rtNoPlace:'Couldn’t find “{q}”', rtFail:'Couldn’t calculate a route — the free routing server may be busy. Try again in a moment.', rtNone:'No priced pumps within {w} km of the route.', rtSummary:'{d} km · about {h} · {n} priced pumps within {w} km', rtMedian:'Route median {p} per litre', rtAlong:'km {k} of {n}', rtDetour:'+{k} km detour (est.)', rtVia:'Route via here', rtClear:'Clear route', worthYes:'Worth the drive — saves {s}', worthNo:'Not worth the drive — costs {s} more', worthSame:'≈ About the same (within {s})', worthClosest:'This is the closest pump with a price.', worthVs:'{d} from {w} · vs {n} ({a}) at {p}', worthBreak:'worth it up to {k} km away', worthYou:'you', worthMap:'the map centre', worthMapNote:'Distances from the map centre — tap the locate button to use your position.', updAgo:'Updated {t}', updOld:'Updated {t} — tap to refresh', updDone:'Updated — {n} countries refreshed', updNone:'Already up to date', updFail:'Couldn’t reach the server — showing saved data', tripBorder:'Border run: is it worth the drive?', tripFrom:'Fill up here', tripTo:'…or drive to', tripExtra:'Extra driving, round trip: {k} km', tripCons:'Consumption', tripLper:'L / 100 km', tripWorth:'Worth it — you save {s}', tripNot:'Not worth it — it costs {s} more', tripBreak:'Break-even at about {k} km extra (round trip). Fill-up: {l} L, driving cost included.', tripRoad:'Road trip: where to fill up?', tripDist:'Distance (km)', tripVia:'Countries on the way', tripNeed:'{l} L needed · {n} fill-up(s) with a {t} L tank', tripBest:'Cheapest: {c} — {s} less than {w}', tripAll:'Fuel for the whole trip, if bought in…', tripPick:'Pick at least two countries', tripNote:'Uses each country’s median station price (EUR). Real stations vary — use the “Cheapest in view” card for the cheapest near you.', sortView:'In view', navTitle:'Navigate with', navRemember:'Use this app next time', cancel:'Cancel', navCopy:'Copy address', navCopied:'Address copied', navOther:'Other app…', navPrefLabel:'Navigation app', navAsk:'Ask every time', installApp2:'Add to Home Screen', iosInstall:'Tap the Share button, then “Add to Home Screen”.', cheapNone:'No priced stations in view — zoom in or pan the map.', cheapFar:'Zoom in to a country first.', cheapResult:'{p} at {n} — cheapest of {c} stations in view', saved:'Saved', allSt:'All', noFavs:'Tap the star on a station to save it here.', share:'Share', copied:'Link copied', fillLine:'{l} L ≈ {c}', nearGo:'Navigate to the cheapest', nearSave:'{d}/L below the nearby average ({a}) — saves {s} on {l} L', bbAbout:'About', bbSources:'Sources', brandTag:'Live fuel prices at every station across Europe.', cmpCheapest:'Cheapest', cmpPriciest:'Priciest', cmpSpread:'{p}% above the cheapest',
  cmpMedian:'median', cmpRange:'middle 80% of stations', cmpNoData:'Country statistics appear after the next data refresh.',
  cmpNote:'Cheapest 95-octane / diesel price per station, converted to EUR at the ECB rate. Faded rows have few priced stations. Data quality differs by country — see source grades.',
  cmpStations:'{n} priced stations', lgPrice:'Price vs. country', lgSource:'Source grade', lgCheap:'cheaper', lgDear:'pricier' });
Object.assign(I18N.sv, { routeTab:'Rutt', rtPreview:'Förhandsvisning', rtFrom:'Från', rtTo:'Till', rtPh:'Adress eller plats', rtMyLoc:'Min plats', rtPickMap:'Välj på kartan', rtTapMap:'Tryck på kartan för att sätta {w}', rtStart:'start', rtEnd:'mål', rtWidth:'Korridorbredd', rtHideUnknown:'Dölj priser med okänd ålder', rtSearching:'Söker platser…', rtRouting:'Beräknar rutt…', rtLoading:'Laddar priser: {c}…', rtNoPlace:'Hittade inte ”{q}”', rtFail:'Kunde inte beräkna rutten — den gratis ruttservern kan vara upptagen. Försök igen strax.', rtNone:'Inga pumpar med pris inom {w} km från rutten.', rtSummary:'{d} km · cirka {h} · {n} pumpar med pris inom {w} km', rtMedian:'Medianpris längs rutten {p} per liter', rtAlong:'km {k} av {n}', rtDetour:'+{k} km omväg (uppsk.)', rtVia:'Rutt via hit', rtClear:'Rensa rutt', worthYes:'Värt att köra dit — du sparar {s}', worthNo:'Inte värt att köra dit — det kostar {s} mer', worthSame:'≈ Ungefär lika (inom {s})', worthClosest:'Det här är närmaste pump med pris.', worthVs:'{d} från {w} · jämfört med {n} ({a}) à {p}', worthBreak:'lönar sig upp till {k} km bort', worthYou:'dig', worthMap:'kartans mitt', worthMapNote:'Avstånd från kartans mitt — tryck på platsknappen för att använda din position.', updAgo:'Uppdaterad {t}', updOld:'Uppdaterad {t} — tryck för att uppdatera', updDone:'Uppdaterat — {n} länder', updNone:'Redan uppdaterat', updFail:'Ingen kontakt med servern — visar sparad data', tripBorder:'Gränshandel: lönar det sig?', tripFrom:'Tanka här', tripTo:'…eller kör till', tripExtra:'Extra körning, tur och retur: {k} km', tripCons:'Förbrukning', tripLper:'L / 100 km', tripWorth:'Lönar sig — du sparar {s}', tripNot:'Lönar sig inte — det kostar {s} mer', tripBreak:'Break-even vid ca {k} km extra (tur och retur). Tankning: {l} L, körkostnad inräknad.', tripRoad:'Roadtrip: var ska jag tanka?', tripDist:'Sträcka (km)', tripVia:'Länder på vägen', tripNeed:'{l} L behövs · {n} tankning(ar) med {t} L tank', tripBest:'Billigast: {c} — {s} mindre än {w}', tripAll:'Bränsle för hela resan om du köper i…', tripPick:'Välj minst två länder', tripNote:'Använder varje lands medianpris (EUR). Enskilda stationer varierar — använd kortet ”Billigast i vyn” för billigast nära dig.', sortView:'I vyn', navTitle:'Navigera med', navRemember:'Använd den här appen nästa gång', cancel:'Avbryt', navCopy:'Kopiera adress', navCopied:'Adress kopierad', navOther:'Annan app…', navPrefLabel:'Navigeringsapp', navAsk:'Fråga varje gång', installApp2:'Lägg till på hemskärmen', iosInstall:'Tryck på Dela-knappen och sedan ”Lägg till på hemskärmen”.', cheapNone:'Inga stationer med pris i vyn — zooma in eller panorera.', cheapFar:'Zooma in till ett land först.', cheapResult:'{p} hos {n} — billigast av {c} stationer i vyn', saved:'Sparade', allSt:'Alla', noFavs:'Tryck på stjärnan vid en station för att spara den här.', share:'Dela', copied:'Länk kopierad', fillLine:'{l} L ≈ {c}', nearGo:'Navigera till billigaste', nearSave:'{d}/L under snittet i närheten ({a}) — du sparar {s} på {l} L', bbAbout:'Om', bbSources:'Källor', brandTag:'Livepriser på drivmedel vid varje station i Europa.', cmpCheapest:'Billigast', cmpPriciest:'Dyrast', cmpSpread:'{p}% över det billigaste',
  cmpMedian:'median', cmpRange:'mittersta 80 % av stationerna', cmpNoData:'Landsstatistik visas efter nästa datauppdatering.',
  cmpNote:'Lägsta 95-oktan-/dieselpris per station, omräknat till EUR med ECB-kurs. Bleka rader har få stationer med pris. Datakvaliteten skiljer mellan länder — se källbetyg.',
  cmpStations:'{n} stationer med pris', lgPrice:'Pris jämfört med landet', lgSource:'Källbetyg', lgCheap:'billigare', lgDear:'dyrare' });
Object.assign(I18N.de, { routeTab:'Route', rtPreview:'Vorschau', rtFrom:'Von', rtTo:'Nach', rtPh:'Adresse oder Ort', rtMyLoc:'Mein Standort', rtPickMap:'Auf Karte wählen', rtTapMap:'Tippe auf die Karte, um {w} zu setzen', rtStart:'den Start', rtEnd:'das Ziel', rtWidth:'Korridorbreite', rtHideUnknown:'Preise unbekannten Alters ausblenden', rtGo:'Günstigste Tankstellen finden', rtSearching:'Suche Orte…', rtRouting:'Route wird berechnet…', rtLoading:'Lade Preise: {c}…', rtNoPlace:'„{q}“ nicht gefunden', rtFail:'Route konnte nicht berechnet werden — der kostenlose Routing-Server ist evtl. ausgelastet. Bitte gleich nochmal versuchen.', rtNone:'Keine Tankstellen mit Preis im Umkreis von {w} km der Route.', rtSummary:'{d} km · ca. {h} · {n} Tankstellen mit Preis im Umkreis von {w} km', rtMedian:'Medianpreis entlang der Route {p} pro Liter', rtAlong:'km {k} von {n}', rtDetour:'+{k} km Umweg (geschätzt)', rtVia:'Route über diese Tankstelle', rtClear:'Route löschen', worthYes:'Die Fahrt lohnt sich — du sparst {s}', worthNo:'Die Fahrt lohnt sich nicht — {s} mehr', worthSame:'≈ Etwa gleich (innerhalb {s})', worthClosest:'Das ist die nächste Tankstelle mit Preis.', worthVs:'{d} von {w} · vs. {n} ({a}) zu {p}', worthBreak:'lohnt sich bis {k} km Entfernung', worthYou:'dir', worthMap:'der Kartenmitte', worthMapNote:'Entfernungen von der Kartenmitte — tippe auf die Standort-Schaltfläche, um deinen Standort zu nutzen.', updAgo:'Aktualisiert {t}', updOld:'Aktualisiert {t} — zum Aktualisieren tippen', updDone:'Aktualisiert — {n} Länder', updNone:'Bereits aktuell', updFail:'Server nicht erreichbar — zeige gespeicherte Daten', tripBorder:'Grenztanken: lohnt sich die Fahrt?', tripFrom:'Hier tanken', tripTo:'…oder fahren nach', tripExtra:'Extra-Strecke, hin und zurück: {k} km', tripCons:'Verbrauch', tripLper:'L / 100 km', tripWorth:'Lohnt sich — du sparst {s}', tripNot:'Lohnt sich nicht — es kostet {s} mehr', tripBreak:'Break-even bei ca. {k} km extra (hin und zurück). Tankfüllung: {l} L, Fahrkosten eingerechnet.', tripRoad:'Reise: wo tanken?', tripDist:'Strecke (km)', tripVia:'Länder auf dem Weg', tripNeed:'{l} L nötig · {n} Tankstopp(s) mit {t}-L-Tank', tripBest:'Am günstigsten: {c} — {s} weniger als {w}', tripAll:'Kraftstoff für die ganze Reise, gekauft in…', tripPick:'Wähle mindestens zwei Länder', tripNote:'Basiert auf dem Medianpreis je Land (EUR). Einzelne Tankstellen weichen ab — nutze die Karte „Günstigste im Ausschnitt“ für die günstigste in deiner Nähe.', sortView:'Im Ausschnitt', navTitle:'Navigieren mit', navRemember:'Diese App nächstes Mal verwenden', cancel:'Abbrechen', navCopy:'Adresse kopieren', navCopied:'Adresse kopiert', navOther:'Andere App…', navPrefLabel:'Navigations-App', navAsk:'Jedes Mal fragen', installApp2:'Zum Home-Bildschirm', iosInstall:'Tippe auf „Teilen“ und dann auf „Zum Home-Bildschirm“.', cheapNone:'Keine Tankstellen mit Preis im Ausschnitt — zoome hinein oder verschiebe die Karte.', cheapFar:'Zoome zuerst in ein Land.', cheapResult:'{p} bei {n} — günstigste von {c} Tankstellen im Ausschnitt', saved:'Gemerkt', allSt:'Alle', noFavs:'Tippe bei einer Tankstelle auf den Stern, um sie hier zu speichern.', share:'Teilen', copied:'Link kopiert', fillLine:'{l} L ≈ {c}', nearGo:'Zur günstigsten navigieren', nearSave:'{d}/L unter dem Durchschnitt in der Nähe ({a}) — du sparst {s} bei {l} L', bbAbout:'Info', bbSources:'Quellen', brandTag:'Aktuelle Kraftstoffpreise an jeder Tankstelle in Europa.', cmpCheapest:'Günstigster', cmpPriciest:'Teuerster', cmpSpread:'{p} % über dem günstigsten',
  cmpMedian:'Median', cmpRange:'mittlere 80 % der Tankstellen', cmpNoData:'Länderstatistiken erscheinen nach der nächsten Datenaktualisierung.',
  cmpNote:'Günstigster 95-Oktan-/Dieselpreis je Tankstelle, mit EZB-Kurs in EUR umgerechnet. Blasse Zeilen haben wenige Tankstellen mit Preis. Die Datenqualität variiert je Land — siehe Quellenbewertung.',
  cmpStations:'{n} Tankstellen mit Preis', lgPrice:'Preis im Landesvergleich', lgSource:'Quellenbewertung', lgCheap:'günstiger', lgDear:'teurer' });
Object.assign(I18N.fr, { worthYes:'Ça vaut le déplacement — vous économisez {s}', worthNo:'Pas rentable — {s} de plus', worthSame:'≈ À peu près pareil (à {s} près)', worthClosest:'C’est la station avec prix la plus proche.', worthVs:'{d} de {w} · contre {n} ({a}) à {p}', worthBreak:'rentable jusqu’à {k} km', worthYou:'vous', worthMap:'le centre de la carte', worthMapNote:'Distances depuis le centre de la carte — touchez le bouton de localisation pour utiliser votre position.', updAgo:'Mis à jour {t}', updOld:'Mis à jour {t} — touchez pour actualiser', updDone:'Actualisé — {n} pays', updNone:'Déjà à jour', updFail:'Serveur injoignable — données enregistrées affichées', tripBorder:'Plein de l’autre côté : ça vaut le coup ?', tripFrom:'Faire le plein ici', tripTo:'…ou aller en', tripExtra:'Détour aller-retour : {k} km', tripCons:'Consommation', tripLper:'L / 100 km', tripWorth:'Ça vaut le coup — vous économisez {s}', tripNot:'Pas rentable — {s} de plus', tripBreak:'Seuil de rentabilité vers {k} km de détour (aller-retour). Plein : {l} L, coût du trajet inclus.', tripRoad:'Road trip : où faire le plein ?', tripDist:'Distance (km)', tripVia:'Pays traversés', tripNeed:'{l} L nécessaires · {n} plein(s) avec un réservoir de {t} L', tripBest:'Moins cher : {c} — {s} de moins que {w}', tripAll:'Carburant pour tout le trajet, acheté en…', tripPick:'Choisissez au moins deux pays', tripNote:'Basé sur le prix médian par pays (EUR). Les stations varient — utilisez la carte « Moins chère en vue » pour la moins chère près de vous.', sortView:'Dans la vue', navTitle:'Naviguer avec', navRemember:'Utiliser cette app la prochaine fois', cancel:'Annuler', navCopy:'Copier l’adresse', navCopied:'Adresse copiée', navOther:'Autre app…', navPrefLabel:'Application de navigation', navAsk:'Toujours demander', installApp2:'Ajouter à l’écran d’accueil', iosInstall:'Touchez Partager, puis « Sur l’écran d’accueil ».', cheapNone:'Aucune station avec prix dans la vue — zoomez ou déplacez la carte.', cheapFar:'Zoomez d’abord sur un pays.', cheapResult:'{p} chez {n} — la moins chère parmi {c} stations en vue', saved:'Favoris', allSt:'Toutes', noFavs:'Touchez l’étoile sur une station pour la garder ici.', share:'Partager', copied:'Lien copié', fillLine:'{l} L ≈ {c}', nearGo:'Naviguer vers la moins chère', nearSave:'{d}/L sous la moyenne à proximité ({a}) — vous économisez {s} sur {l} L', bbAbout:'À propos', bbSources:'Sources', brandTag:'Les prix des carburants de chaque station en Europe, en direct.', cmpCheapest:'Le moins cher', cmpPriciest:'Le plus cher', cmpSpread:'{p} % de plus que le moins cher',
  cmpMedian:'médiane', cmpRange:'80 % centraux des stations', cmpNoData:'Les statistiques par pays apparaîtront après la prochaine mise à jour.',
  cmpNote:'Prix le plus bas en 95 / diesel par station, converti en EUR au taux de la BCE. Les lignes pâles ont peu de stations avec prix. La qualité des données varie selon le pays — voir les notes des sources.',
  cmpStations:'{n} stations avec prix', lgPrice:'Prix vs pays', lgSource:'Note de source', lgCheap:'moins cher', lgDear:'plus cher' });
Object.assign(I18N.es, { worthYes:'Compensa ir — ahorras {s}', worthNo:'No compensa — cuesta {s} más', worthSame:'≈ Más o menos igual (dentro de {s})', worthClosest:'Es la estación con precio más cercana.', worthVs:'{d} desde {w} · frente a {n} ({a}) a {p}', worthBreak:'compensa hasta {k} km de distancia', worthYou:'ti', worthMap:'el centro del mapa', worthMapNote:'Distancias desde el centro del mapa — toca el botón de ubicación para usar tu posición.', updAgo:'Actualizado {t}', updOld:'Actualizado {t} — toca para actualizar', updDone:'Actualizado — {n} países', updNone:'Ya está al día', updFail:'Sin conexión con el servidor — mostrando datos guardados', tripBorder:'Repostar al otro lado: ¿compensa?', tripFrom:'Repostar aquí', tripTo:'…o conducir a', tripExtra:'Desvío ida y vuelta: {k} km', tripCons:'Consumo', tripLper:'L / 100 km', tripWorth:'Compensa — ahorras {s}', tripNot:'No compensa — cuesta {s} más', tripBreak:'Punto de equilibrio en unos {k} km de desvío (ida y vuelta). Repostaje: {l} L, coste de conducción incluido.', tripRoad:'Viaje: ¿dónde repostar?', tripDist:'Distancia (km)', tripVia:'Países en el camino', tripNeed:'{l} L necesarios · {n} repostaje(s) con depósito de {t} L', tripBest:'Más barato: {c} — {s} menos que {w}', tripAll:'Combustible de todo el viaje, comprado en…', tripPick:'Elige al menos dos países', tripNote:'Usa el precio mediano de cada país (EUR). Las estaciones varían — usa la tarjeta «Más barata a la vista» para la más barata cerca de ti.', sortView:'En vista', navTitle:'Navegar con', navRemember:'Usar esta app la próxima vez', cancel:'Cancelar', navCopy:'Copiar dirección', navCopied:'Dirección copiada', navOther:'Otra app…', navPrefLabel:'App de navegación', navAsk:'Preguntar siempre', installApp2:'Añadir a la pantalla de inicio', iosInstall:'Toca Compartir y luego «Añadir a pantalla de inicio».', cheapNone:'Ninguna estación con precio a la vista — acerca o mueve el mapa.', cheapFar:'Acércate primero a un país.', cheapResult:'{p} en {n} — la más barata de {c} estaciones a la vista', saved:'Guardadas', allSt:'Todas', noFavs:'Toca la estrella en una estación para guardarla aquí.', share:'Compartir', copied:'Enlace copiado', fillLine:'{l} L ≈ {c}', nearGo:'Navegar a la más barata', nearSave:'{d}/L por debajo de la media cercana ({a}) — ahorras {s} en {l} L', bbAbout:'Acerca de', bbSources:'Fuentes', brandTag:'Precios de combustible en directo de cada estación de Europa.', cmpCheapest:'Más barato', cmpPriciest:'Más caro', cmpSpread:'{p} % más que el más barato',
  cmpMedian:'mediana', cmpRange:'80 % central de las estaciones', cmpNoData:'Las estadísticas por país aparecerán tras la próxima actualización.',
  cmpNote:'Precio más bajo de 95 / diésel por estación, convertido a EUR al tipo del BCE. Las filas tenues tienen pocas estaciones con precio. La calidad de los datos varía por país — consulta las calificaciones de fuente.',
  cmpStations:'{n} estaciones con precio', lgPrice:'Precio vs. país', lgSource:'Calificación de fuente', lgCheap:'más barato', lgDear:'más caro' });

Object.assign(I18N.en, { retry:'Retry', loadFail:"Couldn't load {c}", offlineNote:"You're offline — showing saved data where available", mapBackup:'Switched to a backup map', mapDown:'The map is unavailable right now — prices still work in the list.', lgToggle:'Switch colours: price / source grade', gradeInfo:'How we grade sources' });
Object.assign(I18N.sv, { retry:'Försök igen', loadFail:'Kunde inte ladda {c}', offlineNote:'Du är offline — visar sparad data där det finns', mapBackup:'Bytte till reservkarta', mapDown:'Kartan är inte tillgänglig just nu — priserna fungerar i listan.', lgToggle:'Byt färg: pris / källbetyg', gradeInfo:'Så betygsätter vi källor' });
Object.assign(I18N.de, { retry:'Erneut versuchen', loadFail:'{c} konnte nicht geladen werden', offlineNote:'Du bist offline — gespeicherte Daten werden angezeigt', mapBackup:'Auf Ersatzkarte umgeschaltet', mapDown:'Die Karte ist gerade nicht verfügbar — Preise gibt es weiterhin in der Liste.', lgToggle:'Farben wechseln: Preis / Quellenbewertung', gradeInfo:'So bewerten wir Quellen' });
Object.assign(I18N.fr, { retry:'Réessayer', loadFail:'Impossible de charger {c}', offlineNote:'Vous êtes hors ligne — données enregistrées affichées', mapBackup:'Carte de secours activée', mapDown:'La carte est indisponible — les prix restent dans la liste.', lgToggle:'Changer les couleurs : prix / note de source', gradeInfo:'Comment nous notons les sources' });
Object.assign(I18N.es, { retry:'Reintentar', loadFail:'No se pudo cargar {c}', offlineNote:'Sin conexión — se muestran los datos guardados', mapBackup:'Mapa de respaldo activado', mapDown:'El mapa no está disponible ahora — los precios siguen en la lista.', lgToggle:'Cambiar colores: precio / calificación de fuente', gradeInfo:'Cómo calificamos las fuentes' });

Object.assign(I18N.en, { poll_use:'What do you mainly use this app for?', poll_use_cheapest:'Cheapest fuel nearby', poll_use_route:'Route planning', poll_use_ev:'Charging an electric car', poll_use_compare:'Comparing countries', poll_use_other:'Something else', poll_next:'What should we build next?', poll_next_alerts:'Price alerts', poll_next_countries:'More countries', poll_next_ev:'Better charging info', poll_next_route:'Better route planner', poll_next_speed:'Faster app', poll_later:'Not now', poll_thanks:'Thank you, that helps.' });
Object.assign(I18N.en, { fb_h:'Daily prices on Facebook', fb_sub:'Follow us, comment your town and we reply with the cheapest pumps near you.', fb_btn:'Follow on Facebook', fb_later:'Not now' });
Object.assign(I18N.en, { suspicious:'Suspicious', np_suspicious_mild:'unusual for this area', np_suspicious_strong:'far from the pumps around it', notPlausible:'Not plausible', npExcluded:'Not used for rankings, colours or averages.', np_far_from_country:'far from typical prices in this country', np_octane_order:'this 98 price is below the 95 price at the same station or for the same source', np_outside_eur_band:'outside any realistic price range', np_inconsistent_fuels:"doesn't fit this station's other fuel prices", np_stale_low:'low price that is also old: not used' });
Object.assign(I18N.sv, { poll_use:'Vad använder du främst appen till?', poll_use_cheapest:'Billigaste bränsle i närheten', poll_use_route:'Ruttplanering', poll_use_ev:'Ladda elbil', poll_use_compare:'Jämföra länder', poll_use_other:'Något annat', poll_next:'Vad ska vi bygga härnäst?', poll_next_alerts:'Prisbevakning', poll_next_countries:'Fler länder', poll_next_ev:'Bättre laddinfo', poll_next_route:'Bättre ruttplanerare', poll_next_speed:'Snabbare app', poll_later:'Inte nu', poll_thanks:'Tack, det hjälper.' });
Object.assign(I18N.sv, { fb_h:'Dagliga priser på Facebook', fb_sub:'Följ oss, kommentera din ort så svarar vi med de billigaste pumparna nära dig.', fb_btn:'Följ på Facebook', fb_later:'Inte nu' });
Object.assign(I18N.sv, { suspicious:'Misstänkt', np_suspicious_mild:'ovanligt för området', np_suspicious_strong:'långt från pumparna runt omkring', notPlausible:'Inte rimligt', npExcluded:'Används inte i rankning, färger eller medelvärden.', np_far_from_country:'långt från typiska priser i landet', np_octane_order:'detta 98-pris är lägre än 95-priset på samma station eller hos samma källa', np_outside_eur_band:'utanför ett realistiskt prisintervall', np_inconsistent_fuels:'passar inte stationens övriga bränslepriser', np_stale_low:'lågt pris som dessutom är gammalt: används inte' });
Object.assign(I18N.de, { "poll_use": "Wofür nutzt du die App hauptsächlich?", "poll_use_cheapest": "Günstigster Kraftstoff in der Nähe", "poll_use_route": "Routenplanung", "poll_use_ev": "Elektroauto laden", "poll_use_compare": "Länder vergleichen", "poll_use_other": "Etwas anderes", "poll_next": "Was sollen wir als Nächstes bauen?", "poll_next_alerts": "Preisalarm", "poll_next_countries": "Mehr Länder", "poll_next_ev": "Bessere Ladeinfos", "poll_next_route": "Besserer Routenplaner", "poll_next_speed": "Schnellere App", "poll_later": "Jetzt nicht", "poll_thanks": "Danke, das hilft." });
Object.assign(I18N.de, { "fb_h": "Tagespreise auf Facebook", "fb_sub": "Folge uns, kommentiere deinen Ort und wir antworten mit den günstigsten Zapfsäulen in deiner Nähe.", "fb_btn": "Auf Facebook folgen", "fb_later": "Jetzt nicht" });
Object.assign(I18N.de, { suspicious:'Verdächtig', np_suspicious_mild:'ungewöhnlich für diese Gegend', np_suspicious_strong:'weit weg von den Tankstellen ringsum', notPlausible:'Nicht plausibel', npExcluded:'Wird nicht für Ranglisten, Farben oder Durchschnitte verwendet.', np_far_from_country:'weit entfernt von den üblichen Preisen im Land', np_octane_order:'dieser 98er-Preis liegt unter dem 95er-Preis derselben Station oder Quelle', np_outside_eur_band:'außerhalb jeder realistischen Preisspanne', np_inconsistent_fuels:'passt nicht zu den anderen Kraftstoffpreisen dieser Tankstelle', np_stale_low:'niedriger Preis, der außerdem alt ist: wird nicht verwendet' });
Object.assign(I18N.fr, { "poll_use": "À quoi sert surtout cette appli pour vous ?", "poll_use_cheapest": "Carburant le moins cher près de moi", "poll_use_route": "Planifier un trajet", "poll_use_ev": "Recharger une voiture électrique", "poll_use_compare": "Comparer les pays", "poll_use_other": "Autre chose", "poll_next": "Que devrions-nous construire ensuite ?", "poll_next_alerts": "Alertes de prix", "poll_next_countries": "Plus de pays", "poll_next_ev": "Meilleures infos de recharge", "poll_next_route": "Meilleur planificateur de trajet", "poll_next_speed": "Appli plus rapide", "poll_later": "Pas maintenant", "poll_thanks": "Merci, cela nous aide." });
Object.assign(I18N.fr, { "fb_h": "Les prix du jour sur Facebook", "fb_sub": "Suivez-nous, commentez votre ville et nous répondons avec les pompes les moins chères près de chez vous.", "fb_btn": "Suivre sur Facebook", "fb_later": "Pas maintenant" });
Object.assign(I18N.fr, { suspicious:'Suspect', np_suspicious_mild:'inhabituel pour cette zone', np_suspicious_strong:'très éloigné des stations voisines', notPlausible:'Non plausible', npExcluded:'Non utilisé pour les classements, couleurs ou moyennes.', np_far_from_country:'très éloigné des prix habituels du pays', np_octane_order:'ce prix 98 est inférieur au prix 95 de la même station ou de la même source', np_outside_eur_band:'hors de toute fourchette de prix réaliste', np_inconsistent_fuels:"ne correspond pas aux autres carburants de cette station", np_stale_low:'prix bas et ancien : non utilisé' });
Object.assign(I18N.es, { "poll_use": "¿Para qué usas sobre todo esta app?", "poll_use_cheapest": "Combustible más barato cerca", "poll_use_route": "Planificar rutas", "poll_use_ev": "Cargar un coche eléctrico", "poll_use_compare": "Comparar países", "poll_use_other": "Otra cosa", "poll_next": "¿Qué debemos construir ahora?", "poll_next_alerts": "Alertas de precio", "poll_next_countries": "Más países", "poll_next_ev": "Mejor información de carga", "poll_next_route": "Mejor planificador de rutas", "poll_next_speed": "App más rápida", "poll_later": "Ahora no", "poll_thanks": "Gracias, nos ayuda." });
Object.assign(I18N.es, { "fb_h": "Precios diarios en Facebook", "fb_sub": "Síguenos, comenta tu localidad y te respondemos con los surtidores más baratos cerca de ti.", "fb_btn": "Seguir en Facebook", "fb_later": "Ahora no" });
Object.assign(I18N.es, { suspicious:'Sospechoso', np_suspicious_mild:'inusual para la zona', np_suspicious_strong:'muy lejos de las gasolineras cercanas', notPlausible:'No plausible', npExcluded:'No se usa en clasificaciones, colores ni medias.', np_far_from_country:'muy lejos de los precios habituales del país', np_octane_order:'este precio 98 es inferior al precio 95 de la misma estación o fuente', np_outside_eur_band:'fuera de cualquier rango de precios realista', np_inconsistent_fuels:'no encaja con los demás combustibles de esta estación', np_stale_low:'precio bajo y además antiguo: no se usa' });

// "Suspicious" prices (pipeline: implausible_reason suspicious_mild/strong, suspicious_pct) share the not-plausible path; only the wording differs.
const npHead = p => String(p.implausible_reason || '').startsWith('suspicious') ? t('suspicious') : t('notPlausible');
const npWhy = p => t('np_' + (p.implausible_reason || 'far_from_country')) + (p.suspicious_pct != null ? ` (${p.suspicious_pct > 0 ? '+' : ''}${p.suspicious_pct}%)` : '');

Object.assign(I18N.en, { labelTheme:'Appearance', themeAuto:'Auto', themeLight:'Light', themeDark:'Dark' });
Object.assign(I18N.sv, { labelTheme:'Utseende', themeAuto:'Auto', themeLight:'Ljust', themeDark:'Mörkt' });
Object.assign(I18N.de, { labelTheme:'Darstellung', themeAuto:'Auto', themeLight:'Hell', themeDark:'Dunkel' });
Object.assign(I18N.fr, { labelTheme:'Apparence', themeAuto:'Auto', themeLight:'Clair', themeDark:'Sombre' });
Object.assign(I18N.es, { labelTheme:'Apariencia', themeAuto:'Auto', themeLight:'Claro', themeDark:'Oscuro' });

// v1.16 — station sheet, Near Me states, notes on headline claims
Object.assign(I18N.en, { lgUnverified:'unverified price', suspectNote:'Unverified — well below the verified prices in this country', close:'Close', locHelp:'Allow location for this site in your browser settings, or search for a place instead.', 
  cheapZooming:'Looking for the cheapest in {c}…', cheapSkipped:'unverified lower prices ignored: {n}', loadFailShort:"Couldn't load — tap to retry", statsLoaded:'{n} of {tot} stations' });
Object.assign(I18N.sv, { lgUnverified:'overifierat pris', suspectNote:'Overifierat — långt under landets verifierade priser', close:'Stäng', locHelp:'Tillåt plats för den här webbplatsen i webbläsarens inställningar, eller sök efter en plats i stället.', 
  cheapZooming:'Letar efter billigaste i {c}…', cheapSkipped:'overifierade lägre priser ignorerade: {n}', loadFailShort:'Kunde inte ladda — tryck för att försöka igen', statsLoaded:'{n} av {tot} stationer' });
Object.assign(I18N.de, { lgUnverified:'nicht verifizierter Preis', suspectNote:'Nicht verifiziert — deutlich unter den verifizierten Preisen im Land', close:'Schließen', locHelp:'Erlaube den Standort für diese Seite in den Browsereinstellungen, oder suche stattdessen nach einem Ort.', 
  cheapZooming:'Suche den günstigsten Preis in {c}…', cheapSkipped:'nicht verifizierte niedrigere Preise ignoriert: {n}', loadFailShort:'Laden fehlgeschlagen — tippen zum Wiederholen', statsLoaded:'{n} von {tot} Tankstellen' });
Object.assign(I18N.fr, { lgUnverified:'prix non vérifié', suspectNote:'Non vérifié — bien en dessous des prix vérifiés du pays', close:'Fermer', locHelp:'Autorisez la localisation pour ce site dans les réglages du navigateur, ou cherchez plutôt un lieu.', 
  cheapZooming:'Recherche du moins cher en {c}…', cheapSkipped:'prix plus bas non vérifiés ignorés : {n}', loadFailShort:'Échec du chargement — touchez pour réessayer', statsLoaded:'{n} stations sur {tot}' });
Object.assign(I18N.es, { lgUnverified:'precio sin verificar', suspectNote:'Sin verificar — muy por debajo de los precios verificados del país', close:'Cerrar', locHelp:'Permite la ubicación para este sitio en los ajustes del navegador, o busca un lugar.', 
  cheapZooming:'Buscando el más barato en {c}…', cheapSkipped:'precios más bajos sin verificar ignorados: {n}', loadFailShort:'No se pudo cargar — toca para reintentar', statsLoaded:'{n} de {tot} estaciones' });

Object.assign(I18N.en, { 
  
  
  
  evLoss:'Charging loss factor (1.15 = 15% lost)', 
  
  
  
  });
Object.assign(I18N.en, { carPetrol:'Petrol', 
  
  
  
  
  no95:'No petrol 95 price reported for this station', no95Near:'Nearest station with a petrol 95 price: {n}, {d} away, {p}',
  gapLine:'For {f} ({n} stations), sources {o} and {p} differ by a median of {x}', gapP95:'petrol 95', gapDiesel:'diesel',
  deVerified:'Germany: unofficial source, checked against the official feed: {p} % of {n} checks within 1 cent (last {d} days). Source grade stays C.',
  staleCty:'Prices for {c} were last updated {d} (source temporarily unavailable)', covLow:'Only {p} % of the {n} stations here have a price listed; the others show no price.' });
Object.assign(I18N.sv, { 
  
  
  
  evLoss:'Laddförlust (1,15 = 15 % förlorat)', 
  
  
  
  });
Object.assign(I18N.sv, { carPetrol:'Bensin', 
  
  
  
  
  no95:'Inget pris för bensin 95 rapporterat för denna station', no95Near:'Närmaste station med pris för bensin 95: {n}, {d} bort, {p}',
  gapLine:'För {f} ({n} stationer) skiljer sig källorna {o} och {p} med en median på {x}', gapP95:'bensin 95', gapDiesel:'diesel',
  deVerified:'Tyskland: inofficiell källa, kontrollerad mot det officiella flödet: {p} % av {n} kontroller inom 1 cent (senaste {d} dagarna). Källbetyget förblir C.',
  staleCty:'Priserna för {c} uppdaterades senast {d} (källan är tillfälligt otillgänglig)', covLow:'Bara {p} % av de {n} stationerna här har ett pris; övriga visar inget pris.' });

// Route planner — French and Spanish (these 29 keys were missing, so the whole Route view showed in English)
Object.assign(I18N.fr, { routeTab:'Itinéraire', rtPreview:'Aperçu', rtFrom:'Départ', rtTo:'Arrivée', rtPh:'Adresse ou lieu', rtMyLoc:'Ma position', rtPickMap:'Choisir sur la carte',
  rtTapMap:'Touchez la carte pour définir le {w}', rtStart:'point de départ', rtEnd:'point d’arrivée', rtWidth:'Largeur du couloir', rtHideUnknown:'Masquer les prix d’âge inconnu',
  rtGo:'Trouver les pompes les moins chères', rtSearching:'Recherche des lieux…', rtRouting:'Calcul de l’itinéraire…', rtLoading:'Chargement des prix : {c}…',
  rtNoPlace:'Impossible de trouver « {q} »', rtFail:'Impossible de calculer un itinéraire — le serveur gratuit est peut-être occupé. Réessayez dans un instant.',
  rtNone:'Aucune pompe avec prix à moins de {w} km de l’itinéraire.', rtSummary:'{d} km · environ {h} · {n} pompes avec prix à moins de {w} km',
  rtMedian:'Médiane sur l’itinéraire {p} par litre', 
  rtAlong:'km {k} sur {n}', rtDetour:'+{k} km de détour (est.)', rtVia:'Itinéraire via ici', rtClear:'Effacer l’itinéraire' });
Object.assign(I18N.es, { routeTab:'Ruta', rtPreview:'Vista previa', rtFrom:'Desde', rtTo:'Hasta', rtPh:'Dirección o lugar', rtMyLoc:'Mi ubicación', rtPickMap:'Elegir en el mapa',
  rtTapMap:'Toca el mapa para fijar el {w}', rtStart:'origen', rtEnd:'destino', rtWidth:'Ancho del corredor', rtHideUnknown:'Ocultar precios de edad desconocida',
  rtGo:'Buscar los surtidores más baratos', rtSearching:'Buscando lugares…', rtRouting:'Calculando la ruta…', rtLoading:'Cargando precios: {c}…',
  rtNoPlace:'No se encontró «{q}»', rtFail:'No se pudo calcular una ruta: el servidor gratuito puede estar ocupado. Inténtalo de nuevo en un momento.',
  rtNone:'Ningún surtidor con precio a menos de {w} km de la ruta.', rtSummary:'{d} km · unas {h} · {n} surtidores con precio a menos de {w} km',
  rtMedian:'Mediana de la ruta {p} por litro', 
  rtAlong:'km {k} de {n}', rtDetour:'+{k} km de desvío (est.)', rtVia:'Ruta por aquí', rtClear:'Borrar ruta' });
Object.assign(I18N.en, { rtStopN:'Stop on the way {n}', rtStopAdd:'Add a stop on the way', rtStopDel:'Remove this stop' });
Object.assign(I18N.sv, { rtStopN:'Stopp på vägen {n}', rtStopAdd:'Lägg till ett stopp på vägen', rtStopDel:'Ta bort det här stoppet' });
Object.assign(I18N.de, { rtStopN:'Zwischenstopp {n}', rtStopAdd:'Zwischenstopp hinzufügen', rtStopDel:'Diesen Zwischenstopp entfernen' });
Object.assign(I18N.fr, { rtStopN:'Étape {n}', rtStopAdd:'Ajouter une étape', rtStopDel:'Supprimer cette étape' });
Object.assign(I18N.es, { rtStopN:'Parada {n}', rtStopAdd:'Añadir una parada', rtStopDel:'Quitar esta parada' });
Object.assign(I18N.en, { rtSwap:'Swap start and end', rtRecent:'Recent routes', rtViaUp:'Move this stop up', rtGpx:'GPX file' });
Object.assign(I18N.sv, { rtSwap:'Byt start och mål', rtRecent:'Senaste rutter', rtViaUp:'Flytta stoppet uppåt', rtGpx:'GPX-fil' });
Object.assign(I18N.de, { rtSwap:'Start und Ziel tauschen', rtRecent:'Letzte Routen', rtViaUp:'Diesen Zwischenstopp nach oben', rtGpx:'GPX-Datei' });
Object.assign(I18N.fr, { rtSwap:'Inverser départ et arrivée', rtRecent:'Itinéraires récents', rtViaUp:'Monter cette étape', rtGpx:'Fichier GPX' });
Object.assign(I18N.es, { rtSwap:'Invertir origen y destino', rtRecent:'Rutas recientes', rtViaUp:'Subir esta parada', rtGpx:'Archivo GPX' });
Object.assign(I18N.en, {rtSum0:'No fuel stop needed', rtSumStops1:'1 stop', rtSumStopsN:'{n} stops', rtSumSave:'save about {s}', rtLitresLbl:'Litres at this stop', rtAdjNote:'You changed this plan, so it is no longer the optimised one.', rtAdjLow:'Arrival or a stop is below your reserve.', rtAdjReset:'Back to the optimised plan', rtChange:'Change stop', rtChangeH:'Other pumps near this stop', rtChangeNone:'No other priced pump within 40 km on this stretch.', rtCtyH:'Fuel price by country', rtCtyCheap:'Cheapest here: {c}.', rtDayH:'Which day to fill up?', rtDayLine:'Filling up on {a} instead of {b} is typically about {e} cheaper for this plan (average daytime pattern).', rtDayFlat:'The weekday hardly changes the price on this route (under {e}).', rtDayNote:'Based on past price patterns in {c}; no data for the other stops.', rtDayHrs:'Longest driving day', rtDayOff:'No limit', rtNightH:'Day by day', rtNightDay:'Day {n}: {a} → {b} · {k} km · {t}', rtNightFuel:'fuel {c}', rtNightNear:'near {c}', rtNightKmAt:'at km {k}', rtNightNote:'Driving time plus about {m} min per fuel stop. Overnight places are only a guide; no hotel prices.', rtPrev:'Last time you planned this route ({a}) the fuel cost about {o}; now {n} ({d}).', rtPrevSame:'Last time you planned this route ({a}) the fuel cost about the same as now ({n}).',});
Object.assign(I18N.sv, {rtSum0:'Inget bränslestopp behövs', rtSumStops1:'1 stopp', rtSumStopsN:'{n} stopp', rtSumSave:'spara ca {s}', rtLitresLbl:'Liter vid det här stoppet', rtAdjNote:'Du har ändrat planen, så den är inte längre den optimerade.', rtAdjLow:'Ankomst eller ett stopp ligger under din reserv.', rtAdjReset:'Tillbaka till optimerad plan', rtChange:'Byt stopp', rtChangeH:'Andra mackar nära det här stoppet', rtChangeNone:'Ingen annan prissatt mack inom 40 km på sträckan.', rtCtyH:'Bränslepris per land', rtCtyCheap:'Billigast här: {c}.', rtDayH:'Vilken dag ska du tanka?', rtDayLine:'Att tanka på {a} i stället för {b} är normalt ca {e} billigare för den här planen (genomsnittligt dagsmönster).', rtDayFlat:'Veckodagen påverkar knappt priset på den här rutten (under {e}).', rtDayNote:'Baserat på tidigare prismönster i {c}; ingen data för övriga stopp.', rtDayHrs:'Längsta körning per dag', rtDayOff:'Ingen gräns', rtNightH:'Dag för dag', rtNightDay:'Dag {n}: {a} → {b} · {k} km · {t}', rtNightFuel:'bränsle {c}', rtNightNear:'nära {c}', rtNightKmAt:'vid km {k}', rtNightNote:'Körtid plus ca {m} min per bränslestopp. Övernattningsplatserna är bara en vägledning; inga hotellpriser.', rtPrev:'Förra gången du planerade rutten ({a}) kostade bränslet ca {o}; nu {n} ({d}).', rtPrevSame:'Förra gången du planerade rutten ({a}) kostade bränslet ungefär lika mycket som nu ({n}).',});
Object.assign(I18N.de, {rtSum0:'Kein Tankstopp nötig', rtSumStops1:'1 Stopp', rtSumStopsN:'{n} Stopps', rtSumSave:'ca. {s} sparen', rtLitresLbl:'Liter an diesem Stopp', rtAdjNote:'Du hast den Plan geändert, er ist nicht mehr der optimierte.', rtAdjLow:'Ankunft oder ein Stopp liegt unter deiner Reserve.', rtAdjReset:'Zurück zum optimierten Plan', rtChange:'Stopp ändern', rtChangeH:'Andere Tankstellen nahe diesem Stopp', rtChangeNone:'Keine andere Tankstelle mit Preis im Umkreis von 40 km auf dieser Strecke.', rtCtyH:'Spritpreis nach Land', rtCtyCheap:'Am günstigsten hier: {c}.', rtDayH:'An welchem Tag tanken?', rtDayLine:'Tanken am {a} statt am {b} ist für diesen Plan typischerweise etwa {e} günstiger (durchschnittliches Tagesmuster).', rtDayFlat:'Der Wochentag ändert den Preis auf dieser Route kaum (unter {e}).', rtDayNote:'Auf Basis früherer Preismuster in {c}; keine Daten für die übrigen Stopps.', rtDayHrs:'Längste Fahrt pro Tag', rtDayOff:'Keine Grenze', rtNightH:'Tag für Tag', rtNightDay:'Tag {n}: {a} → {b} · {k} km · {t}', rtNightFuel:'Sprit {c}', rtNightNear:'bei {c}', rtNightKmAt:'bei km {k}', rtNightNote:'Fahrzeit plus ca. {m} Min. je Tankstopp. Übernachtungsorte sind nur ein Anhaltspunkt; keine Hotelpreise.', rtPrev:'Als du diese Route zuletzt geplant hast ({a}), kostete der Sprit ca. {o}; jetzt {n} ({d}).', rtPrevSame:'Als du diese Route zuletzt geplant hast ({a}), kostete der Sprit etwa so viel wie jetzt ({n}).',});
Object.assign(I18N.fr, {rtSum0:'Aucun arrêt carburant nécessaire', rtSumStops1:'1 arrêt', rtSumStopsN:'{n} arrêts', rtSumSave:'économie d’environ {s}', rtLitresLbl:'Litres à cet arrêt', rtAdjNote:'Vous avez modifié ce plan : ce n’est plus le plan optimisé.', rtAdjLow:'L’arrivée ou un arrêt passe sous votre réserve.', rtAdjReset:'Revenir au plan optimisé', rtChange:'Changer d’arrêt', rtChangeH:'Autres stations près de cet arrêt', rtChangeNone:'Aucune autre station avec prix à moins de 40 km sur ce tronçon.', rtCtyH:'Prix du carburant par pays', rtCtyCheap:'Le moins cher ici : {c}.', rtDayH:'Quel jour faire le plein ?', rtDayLine:'Faire le plein le {a} plutôt que le {b} coûte en général environ {e} de moins pour ce plan (profil moyen en journée).', rtDayFlat:'Le jour de la semaine change à peine le prix sur cet itinéraire (moins de {e}).', rtDayNote:'D’après les profils de prix passés en {c} ; pas de données pour les autres arrêts.', rtDayHrs:'Conduite maximale par jour', rtDayOff:'Sans limite', rtNightH:'Jour par jour', rtNightDay:'Jour {n} : {a} → {b} · {k} km · {t}', rtNightFuel:'carburant {c}', rtNightNear:'près de {c}', rtNightKmAt:'au km {k}', rtNightNote:'Temps de conduite plus environ {m} min par arrêt carburant. Les étapes de nuit ne sont qu’indicatives ; pas de prix d’hôtel.', rtPrev:'La dernière fois que vous avez planifié cet itinéraire ({a}), le carburant coûtait environ {o} ; maintenant {n} ({d}).', rtPrevSame:'La dernière fois que vous avez planifié cet itinéraire ({a}), le carburant coûtait à peu près autant qu’aujourd’hui ({n}).',});
Object.assign(I18N.es, {rtSum0:'No hace falta parar a repostar', rtSumStops1:'1 parada', rtSumStopsN:'{n} paradas', rtSumSave:'ahorro de unos {s}', rtLitresLbl:'Litros en esta parada', rtAdjNote:'Has cambiado el plan; ya no es el optimizado.', rtAdjLow:'La llegada o una parada queda por debajo de tu reserva.', rtAdjReset:'Volver al plan optimizado', rtChange:'Cambiar parada', rtChangeH:'Otras gasolineras cerca de esta parada', rtChangeNone:'No hay otra gasolinera con precio a menos de 40 km en este tramo.', rtCtyH:'Precio del combustible por país', rtCtyCheap:'Más barato aquí: {c}.', rtDayH:'¿Qué día repostar?', rtDayLine:'Repostar el {a} en lugar del {b} suele costar unos {e} menos con este plan (patrón medio diurno).', rtDayFlat:'El día de la semana apenas cambia el precio en esta ruta (menos de {e}).', rtDayNote:'Según patrones de precios pasados en {c}; sin datos para las demás paradas.', rtDayHrs:'Máximo de conducción al día', rtDayOff:'Sin límite', rtNightH:'Día a día', rtNightDay:'Día {n}: {a} → {b} · {k} km · {t}', rtNightFuel:'combustible {c}', rtNightNear:'cerca de {c}', rtNightKmAt:'en el km {k}', rtNightNote:'Tiempo de conducción más unos {m} min por parada de repostaje. Los lugares de pernocta son solo orientativos; sin precios de hotel.', rtPrev:'La última vez que planificaste esta ruta ({a}) el combustible costó unos {o}; ahora {n} ({d}).', rtPrevSame:'La última vez que planificaste esta ruta ({a}) el combustible costó más o menos lo mismo que ahora ({n}).',});
Object.assign(I18N.en, {rtTerrSet:'Terrain and weather', rtTerrOnL:'On', rtTerrOffL:'Off', rtTerrHint:'Adds climbs, temperature and wind to the fuel use. Elevation from the OpenStreetMap routing server, weather from the Open-Meteo forecast. Needs a connection; if it fails, the plain model is used.', rtTerrNone:'Terrain and weather could not be loaded, so the plan uses the plain model.', rtTerrH:'Terrain and weather', rtTerrLine:'Fuel use changes by about {p} %:', rtTerrClimb:'climbs {a} m, descents {d} m', rtTerrHead:'headwind {k} km/h', rtTerrTail:'tailwind {k} km/h', rtTerrCalm:'little wind',});
Object.assign(I18N.sv, {rtTerrSet:'Terräng och väder', rtTerrOnL:'På', rtTerrOffL:'Av', rtTerrHint:'Lägger till stigningar, temperatur och vind i bränsleförbrukningen. Höjddata från OpenStreetMaps ruttserver, väder från Open-Meteos prognos. Kräver uppkoppling; om det misslyckas används den enkla modellen.', rtTerrNone:'Terräng och väder kunde inte hämtas, så planen använder den enkla modellen.', rtTerrH:'Terräng och väder', rtTerrLine:'Bränsleförbrukningen ändras med ca {p} %:', rtTerrClimb:'stigning {a} m, nedförsbacke {d} m', rtTerrHead:'motvind {k} km/h', rtTerrTail:'medvind {k} km/h', rtTerrCalm:'lite vind',});
Object.assign(I18N.de, {rtTerrSet:'Gelände und Wetter', rtTerrOnL:'An', rtTerrOffL:'Aus', rtTerrHint:'Berücksichtigt Steigungen, Temperatur und Wind beim Verbrauch. Höhen vom OpenStreetMap-Routingserver, Wetter von der Open-Meteo-Vorhersage. Braucht eine Verbindung; sonst wird das einfache Modell verwendet.', rtTerrNone:'Gelände und Wetter konnten nicht geladen werden, der Plan nutzt das einfache Modell.', rtTerrH:'Gelände und Wetter', rtTerrLine:'Der Verbrauch ändert sich um etwa {p} %:', rtTerrClimb:'Anstiege {a} m, Gefälle {d} m', rtTerrHead:'Gegenwind {k} km/h', rtTerrTail:'Rückenwind {k} km/h', rtTerrCalm:'wenig Wind',});
Object.assign(I18N.fr, {rtTerrSet:'Relief et météo', rtTerrOnL:'Oui', rtTerrOffL:'Non', rtTerrHint:'Ajoute les montées, la température et le vent à la consommation. Altitudes du serveur d’itinéraires OpenStreetMap, météo des prévisions Open-Meteo. Nécessite une connexion ; sinon le modèle simple est utilisé.', rtTerrNone:'Le relief et la météo n’ont pas pu être chargés ; le plan utilise le modèle simple.', rtTerrH:'Relief et météo', rtTerrLine:'La consommation change d’environ {p} % :', rtTerrClimb:'montées {a} m, descentes {d} m', rtTerrHead:'vent de face {k} km/h', rtTerrTail:'vent arrière {k} km/h', rtTerrCalm:'peu de vent',});
Object.assign(I18N.es, {rtTerrSet:'Relieve y tiempo', rtTerrOnL:'Sí', rtTerrOffL:'No', rtTerrHint:'Añade subidas, temperatura y viento al consumo. Altitudes del servidor de rutas de OpenStreetMap, tiempo de la previsión de Open-Meteo. Necesita conexión; si falla, se usa el modelo simple.', rtTerrNone:'No se pudieron cargar el relieve y el tiempo; el plan usa el modelo simple.', rtTerrH:'Relieve y tiempo', rtTerrLine:'El consumo cambia en torno a un {p} %:', rtTerrClimb:'subidas {a} m, bajadas {d} m', rtTerrHead:'viento de frente {k} km/h', rtTerrTail:'viento a favor {k} km/h', rtTerrCalm:'poco viento',});
Object.assign(I18N.en, {rtFiltH:'Station filters', rtFiltOnly:'Only these brands (comma-separated)', rtFiltSkip:'Skip these brands (comma-separated)', rtFiltDet:'Longest detour to a pump (there and back)', rtFiltOff:'No limit', rtFiltNote:'{n} pumps near the route are hidden by your filters.',});
Object.assign(I18N.sv, {rtFiltH:'Stationsfilter', rtFiltOnly:'Bara dessa märken (kommaseparerat)', rtFiltSkip:'Hoppa över dessa märken (kommaseparerat)', rtFiltDet:'Längsta avstickare till en mack (tur och retur)', rtFiltOff:'Ingen gräns', rtFiltNote:'{n} mackar nära rutten är dolda av dina filter.',});
Object.assign(I18N.de, {rtFiltH:'Tankstellenfilter', rtFiltOnly:'Nur diese Marken (durch Komma getrennt)', rtFiltSkip:'Diese Marken auslassen (durch Komma getrennt)', rtFiltDet:'Längster Umweg zu einer Tankstelle (hin und zurück)', rtFiltOff:'Keine Grenze', rtFiltNote:'{n} Tankstellen an der Route sind durch deine Filter ausgeblendet.',});
Object.assign(I18N.fr, {rtFiltH:'Filtres de stations', rtFiltOnly:'Uniquement ces enseignes (séparées par des virgules)', rtFiltSkip:'Exclure ces enseignes (séparées par des virgules)', rtFiltDet:'Détour maximal vers une station (aller-retour)', rtFiltOff:'Sans limite', rtFiltNote:'{n} stations proches de l’itinéraire sont masquées par vos filtres.',});
Object.assign(I18N.es, {rtFiltH:'Filtros de gasolineras', rtFiltOnly:'Solo estas marcas (separadas por comas)', rtFiltSkip:'Omitir estas marcas (separadas por comas)', rtFiltDet:'Desvío máximo a una gasolinera (ida y vuelta)', rtFiltOff:'Sin límite', rtFiltNote:'{n} gasolineras cercanas a la ruta están ocultas por tus filtros.',});
Object.assign(I18N.en, {rtLoadH:'Extra load on the car', rtLoad_box:'Roof box', rtLoad_trailer:'Trailer', rtLoad_winter:'Winter conditions', rtLoad_ac:'Air-conditioning', rtLoadHint:'Rule-of-thumb additions to consumption; your real values may differ.', rtLoadOn:'Now +{p} % in total.', rtDiscH:'Your fuel cards', rtDiscBrand:'Brand (e.g. Circle K)', rtDiscAmt:'Off per litre', rtDiscAdd:'Add card', rtDiscDel:'Remove this card', rtDiscHint:'Discount per litre in hundredths of the pump currency (25 = 25 öre or 25 cents). The plan uses the price after the discount; prices shown at the pump stay as listed. Stored on this device only.', rtDiscTag:'your card −{c} per litre', rtVarH:'Other ways to plan this trip', rtVar_cheap:'Cheapest fuel', rtVar_fewest:'Fewest stops', rtVar_near:'Least detour', rtVarKm:'{k} km detour', rtVarUse:'Use this plan', rtVarOn:'In use', rtVarSame:'The other goals (fewest stops, least detour) give the same plan on this route.',});
Object.assign(I18N.sv, {rtLoadH:'Extra last på bilen', rtLoad_box:'Takbox', rtLoad_trailer:'Släp', rtLoad_winter:'Vinterförhållanden', rtLoad_ac:'AC', rtLoadHint:'Tumregler för påslag på förbrukningen; dina verkliga värden kan avvika.', rtLoadOn:'Nu totalt +{p} %.', rtDiscH:'Dina bränslekort', rtDiscBrand:'Märke (t.ex. Circle K)', rtDiscAmt:'Rabatt per liter', rtDiscAdd:'Lägg till kort', rtDiscDel:'Ta bort kortet', rtDiscHint:'Rabatt per liter i hundradelar av pumpens valuta (25 = 25 öre eller 25 cent). Planen räknar med priset efter rabatt; priser vid pumpen visas som listade. Sparas bara på den här enheten.', rtDiscTag:'ditt kort −{c} per liter', rtVarH:'Andra sätt att planera resan', rtVar_cheap:'Billigast bränsle', rtVar_fewest:'Färst stopp', rtVar_near:'Minst avstickare', rtVarKm:'{k} km avstickare', rtVarUse:'Använd den här planen', rtVarOn:'Används', rtVarSame:'De andra målen (färst stopp, minst avstickare) ger samma plan på den här rutten.',});
Object.assign(I18N.de, {rtLoadH:'Zusatzlast am Auto', rtLoad_box:'Dachbox', rtLoad_trailer:'Anhänger', rtLoad_winter:'Winterbedingungen', rtLoad_ac:'Klimaanlage', rtLoadHint:'Faustwerte als Aufschlag auf den Verbrauch; deine echten Werte können abweichen.', rtLoadOn:'Jetzt insgesamt +{p} %.', rtDiscH:'Deine Tankkarten', rtDiscBrand:'Marke (z. B. Circle K)', rtDiscAmt:'Rabatt pro Liter', rtDiscAdd:'Karte hinzufügen', rtDiscDel:'Diese Karte entfernen', rtDiscHint:'Rabatt pro Liter in Hundertsteln der Währung der Tankstelle (25 = 25 Öre oder 25 Cent). Der Plan rechnet mit dem Preis nach Rabatt; die Preise an der Säule bleiben wie gelistet. Nur auf diesem Gerät gespeichert.', rtDiscTag:'deine Karte −{c} pro Liter', rtVarH:'Andere Arten, die Fahrt zu planen', rtVar_cheap:'Günstigster Sprit', rtVar_fewest:'Wenigste Stopps', rtVar_near:'Kleinster Umweg', rtVarKm:'{k} km Umweg', rtVarUse:'Diesen Plan nutzen', rtVarOn:'In Benutzung', rtVarSame:'Die anderen Ziele (wenigste Stopps, kleinster Umweg) ergeben auf dieser Route denselben Plan.',});
Object.assign(I18N.fr, {rtLoadH:'Charge supplémentaire sur la voiture', rtLoad_box:'Coffre de toit', rtLoad_trailer:'Remorque', rtLoad_winter:'Conditions hivernales', rtLoad_ac:'Climatisation', rtLoadHint:'Majorations indicatives de la consommation ; vos valeurs réelles peuvent différer.', rtLoadOn:'Au total +{p} % maintenant.', rtDiscH:'Vos cartes carburant', rtDiscBrand:'Enseigne (p. ex. Circle K)', rtDiscAmt:'Remise par litre', rtDiscAdd:'Ajouter la carte', rtDiscDel:'Supprimer cette carte', rtDiscHint:'Remise par litre en centièmes de la devise de la station (25 = 25 öre ou 25 centimes). Le plan utilise le prix après remise ; les prix à la pompe restent ceux listés. Enregistré uniquement sur cet appareil.', rtDiscTag:'votre carte −{c} par litre', rtVarH:'Autres façons de planifier ce trajet', rtVar_cheap:'Carburant le moins cher', rtVar_fewest:'Moins d’arrêts', rtVar_near:'Détour minimal', rtVarKm:'{k} km de détour', rtVarUse:'Utiliser ce plan', rtVarOn:'Utilisé', rtVarSame:'Les autres objectifs (moins d’arrêts, détour minimal) donnent le même plan sur cet itinéraire.',});
Object.assign(I18N.es, {rtLoadH:'Carga extra en el coche', rtLoad_box:'Cofre de techo', rtLoad_trailer:'Remolque', rtLoad_winter:'Condiciones invernales', rtLoad_ac:'Aire acondicionado', rtLoadHint:'Recargos orientativos sobre el consumo; tus valores reales pueden diferir.', rtLoadOn:'Ahora +{p} % en total.', rtDiscH:'Tus tarjetas de combustible', rtDiscBrand:'Marca (p. ej. Circle K)', rtDiscAmt:'Descuento por litro', rtDiscAdd:'Añadir tarjeta', rtDiscDel:'Quitar esta tarjeta', rtDiscHint:'Descuento por litro en centésimas de la moneda del surtidor (25 = 25 öre o 25 céntimos). El plan usa el precio tras el descuento; los precios en el surtidor siguen como figuran. Solo se guarda en este dispositivo.', rtDiscTag:'tu tarjeta −{c} por litro', rtVarH:'Otras formas de planificar este viaje', rtVar_cheap:'Combustible más barato', rtVar_fewest:'Menos paradas', rtVar_near:'Menor desvío', rtVarKm:'{k} km de desvío', rtVarUse:'Usar este plan', rtVarOn:'En uso', rtVarSame:'Los otros objetivos (menos paradas, menor desvío) dan el mismo plan en esta ruta.',});
// Route planner v2 (PHEV-aware cost, range, net-of-detour saving, data-quality gate). de/fr/es fall back to English for these keys;
// their old rtNote/rtCheaper/rtSame described the previous behaviour and the privacy text must stay accurate, so they are dropped.
for (const l of ['de', 'fr', 'es', 'it', 'nl']) { delete I18N[l].rtNote; delete I18N[l].rtCheaper; delete I18N[l].rtSame; }
Object.assign(I18N.en, {
  rtFuelNow:'Fuel in the tank at start', rtBattNow:'Battery at start', rtReserve:'Keep in reserve',
  rtAndKwh:' and {k} kWh of electricity',
  
  rtBest:'Best stop on the route saves about {s} after the detour.', rtNoBest:'No priced stop saves more than {s} after the detour.',
  rtNetSave:'saves about {s} after the detour', rtNetCost:'costs about {s} more after the detour', rtNetNone:'no saving after the detour',
  rtCheaper:'{d}/L below the nearby median', rtSame:'around the nearby median', 
  rtBelow:'Below the line: age unknown or not verified. These are never called best.',
  rtWhyPs:'not verified: price unchanged for 2+ days', rtWhySus:'not verified: far below other prices here', rtWhyCty:'not verified: this country’s data is not current',
  rtStaleCty:'Prices not current: {c}.', 
  rtNoCar:'Using default consumption ({c} L/100 km). Fill in My car for a plan that fits your car.',
  
  });
Object.assign(I18N.sv, {
  rtFuelNow:'Bränsle i tanken vid start', rtBattNow:'Batteri vid start', rtReserve:'Behåll i reserv',
  rtAndKwh:' och {k} kWh el',
  
  rtBest:'Bästa stopp längs rutten sparar cirka {s} efter omvägen.', rtNoBest:'Inget stopp med pris sparar mer än {s} efter omvägen.',
  rtNetSave:'sparar cirka {s} efter omvägen', rtNetCost:'kostar cirka {s} mer efter omvägen', rtNetNone:'ingen besparing efter omvägen',
  rtCheaper:'{d}/L under medianen i närheten', rtSame:'runt medianen i närheten', 
  rtBelow:'Under strecket: okänd ålder eller overifierade. De kallas aldrig bäst.',
  rtWhyPs:'overifierat: priset oförändrat i 2+ dygn', rtWhySus:'overifierat: långt under övriga priser här', rtWhyCty:'overifierat: landets data är inte aktuell',
  rtStaleCty:'Priser inte aktuella: {c}.', 
  rtNoCar:'Använder standardförbrukning ({c} L/100 km). Fyll i Min bil för en plan som passar din bil.',
  
  });


// Currency display + routing service strings (all five languages)
Object.assign(I18N.en, {
  curSwitch:'Show prices in',
  
  cAbout:'about {v}',
  
  
  fxFoot:'Exchange rate: {s} reference rate, {d} (1 EUR = {r} {c}).',
  fxFootCard:' Euro amounts include {p}% for your card on foreign-currency prices (approximate card cost).',
  fxDerived:'Exchange rate derived from published country medians (ECB based).',
  fxSrcLine:'Currency conversion: euro reference rates from {s}, {d}.',
  cmpAxisNote:'(bars: ECB rate)',
  rtProvVal:'Valhalla (FOSSGIS; car; ferries included)',
  rtProvOsrm:'the OSRM demo server (car; ferries not considered)',
  rtUsed:'Route by {r}.',
  rtUsedFb:'Route by {r}. The Valhalla server did not answer, so the fallback was used.',
  rtFerryNote:'Route includes a ferry; check timetable and fare.',
  rtNote:'Preview. Estimates only: detours are straight line × 1.3, electric range is assumed at 75% of the official figure, and the saving is against the median of nearby pumps. Prices change, check at the pump. The place names you type are sent to OpenStreetMap (Nominatim) to find the addresses. The start and end coordinates are sent to valhalla1.openstreetmap.de (FOSSGIS) to calculate the route and up to two alternatives; if that server does not answer, to router.project-osrm.org (OSRM demo server) instead. Nothing else is sent: your car profile and these settings stay in your browser and are not sent to us.'
});
Object.assign(I18N.sv, {
  curSwitch:'Visa priser i',
  
  cAbout:'cirka {v}',
  
  
  fxFoot:'Växelkurs: referenskurs från {s}, {d} (1 EUR = {r} {c}).',
  fxFootCard:' Eurobelopp inkluderar {p} % för ditt kort på utländsk valuta (ungefärlig kortkostnad).',
  fxDerived:'Växelkurs härledd från publicerade landsmedianer (ECB-baserad).',
  fxSrcLine:'Valutaomräkning: euroreferenskurser från {s}, {d}.',
  cmpAxisNote:'(staplar: ECB-kurs)',
  rtProvVal:'Valhalla (FOSSGIS; bil; färjor ingår)',
  rtProvOsrm:'OSRM-demoservern (bil; färjor beaktas inte)',
  rtUsed:'Rutt från {r}.',
  rtUsedFb:'Rutt från {r}. Valhalla-servern svarade inte, så reservalternativet användes.',
  rtFerryNote:'Rutten inkluderar en färja; kontrollera tidtabell och biljettpris.',
  rtNote:'Förhandsvisning. Endast uppskattningar: omvägar är fågelväg × 1,3, elräckvidden antas vara 75 % av den officiella och besparingen jämförs med medianen för pumpar i närheten. Priser ändras, kontrollera vid pumpen. Platsnamnen du skriver skickas till OpenStreetMap (Nominatim) för att hitta adresserna. Start- och slutkoordinaterna skickas till valhalla1.openstreetmap.de (FOSSGIS) för att beräkna rutten och upp till två alternativ; svarar den servern inte skickas de i stället till router.project-osrm.org (OSRM-demoservern). Inget annat skickas: din bilprofil och dessa inställningar stannar i din webbläsare och skickas inte till oss.'
});

Object.assign(I18N.en, {
  rtAbout:'about', rtCostHead:'Trip total: about {c}.', rtCostHeadU:'Trip total: about {c}, not counting the fares marked unknown below.', rtCostNoFuel:'Trip cost: no pump prices near this route, so fuel cannot be priced. Fares are listed below.',
  rtCostFuel:'fuel about {c}', rtCostElec:'electricity about {c}', rtCostFares:'crossing and toll fares about {c} (check operator)',
  rtCostNote:'Fuel is the petrol the trip burns, priced at what the plan above pays per litre (or at the route median when no stop is needed). Electricity uses your price from My car.',
  rtFareItem:'{n}: {p}{e}, {b}. Fare is a hand-kept figure: check operator (seen {d}).', rtFareUnk:'{n}: fare unknown, check operator.', rtFareOld:'{n}: the last fare we saw ({d}) is over 90 days old and is not counted. Check operator.',
  rtFareUnkGen:'Toll or ferry fare unknown, check operator.', rtFareOsrm:'The fallback router does not report ferries or tolls. If the trip has any, check operator.', rtFareNone:'The router found no ferry or toll on this route.',
  rtFaresAll:'All crossings and tolls', rtFaresH:'Crossings and tolls', rtFaresIntro:'Fares read by hand from operator pages. They can be out of date: always check operator. Entries last seen more than 90 days ago are greyed and never used in a cost.',
  rtFaresNoTrip:'No trip fare read', rtFaresSeen:'Seen {d}', rtFaresOld:'older than 90 days, not used', rtFaresSrc:'Operator page', rtFaresCond:'Conditions', rtFaresChk:'check operator', rtFaresLoading:'Loading the fare list...', rtFaresFail:'The fare list could not be loaded.',
  rtAltsH:'Compare routes', rtMore:'Details', rtMoreS:'Cost breakdown, other stations, route comparison, energy, charging, tips, assumptions', rtCostNoElec:'Electricity is not counted: no price is set in My car.', rtAltSkip:'Cheapest and Balanced only compare routes whose fares are all known.', rtAltCheap:'Cheapest', rtAltBal:'Balanced', rtAltFast:'Fastest', rtAltColPick:'Pick', rtAltColRoute:'Route', rtAltColTime:'Time', rtAltColCost:'Cost',
  rtAltName:'Route {n}', rtAltPlan:'Route {n} (plan above)', rtAltFerry:'with ferry', rtAltNoFerry:'no ferry', rtAltFaresUnk:'plus fares unknown',
  rtAltNone:'The router offered no other route for this trip, so there is nothing to compare.', rtAltNoBal:'Set a value of time under Assumptions to get a Balanced pick.',
  rtAltNote:'Stops are assumed as in the plan; time includes them. Cost leaves out any fare marked unknown. Alternatives more than 60 minutes slower are not shown.', rtAltNoteBal:'Balanced adds your value of time ({v} per hour) to the cost.', rtAltDetail:'Details per route',
  rtFuelDiesel:'diesel', rtFuelPetrol:'petrol',
  rtTankH:'Border tip, {a} to {b}:', rtTankBefore:'{f} is about {c} cents per litre cheaper in {a}. Top up there before the border: up to about {l} L, about {s} saved, for example at {n} ({p}).',
  rtTankAfter:'{f} is about {c} cents per litre cheaper in {b}. The plan stops in {a}; you could skip that stop and fill in {b} instead: about {l} L, about {s} saved, for example at {n} ({p}). The reserve still holds on the way.', rtTankPlanned:'The plan already stops there.',
  rtNoonHint:'Prices in Germany and Austria can only rise at 12:00 each day. Fuelling before noon is usually cheaper than just after.', rtNoonRisen:'Price may have risen at 12:00.'
});
Object.assign(I18N.sv, {
  rtAbout:'ca', rtCostHead:'Resan totalt: ca {c}.', rtCostHeadU:'Resan totalt: ca {c}, utan de avgifter som markerats som okända nedan.', rtCostNoFuel:'Resekostnad: inga pumppriser nära rutten, så bränslet kan inte prissättas. Avgifter listas nedan.',
  rtCostFuel:'bränsle ca {c}', rtCostElec:'el ca {c}', rtCostFares:'färje- och vägavgifter ca {c} (kontrollera hos operatören)',
  rtCostNote:'Bränsle är bensinen resan förbrukar, prissatt till det planen ovan betalar per liter (eller medianpriset längs rutten om inget stopp behövs). El använder ditt pris från Min bil.',
  rtFareItem:'{n}: {p}{e}, {b}. Avgiften är en handskriven uppgift: kontrollera hos operatören (sedd {d}).', rtFareUnk:'{n}: avgift okänd, kontrollera hos operatören.', rtFareOld:'{n}: den senaste avgiften vi såg ({d}) är över 90 dagar gammal och räknas inte med. Kontrollera hos operatören.',
  rtFareUnkGen:'Väg- eller färjeavgift okänd, kontrollera hos operatören.', rtFareOsrm:'Reservroutern rapporterar inte färjor eller vägavgifter. Om resan har några, kontrollera hos operatören.', rtFareNone:'Routern hittade ingen färja eller vägavgift på rutten.',
  rtFaresAll:'Alla övergångar och avgifter', rtFaresH:'Övergångar och avgifter', rtFaresIntro:'Avgifter avlästa för hand från operatörernas sidor. De kan vara inaktuella: kontrollera alltid hos operatören. Uppgifter som sågs senast för mer än 90 dagar sedan är gråade och används aldrig i en kostnad.',
  rtFaresNoTrip:'Ingen reseavgift avläst', rtFaresSeen:'Sedd {d}', rtFaresOld:'äldre än 90 dagar, används inte', rtFaresSrc:'Operatörens sida', rtFaresCond:'Villkor', rtFaresChk:'kontrollera hos operatören', rtFaresLoading:'Laddar avgiftslistan...', rtFaresFail:'Kunde inte ladda avgiftslistan.',
  rtAltsH:'Jämför rutter', rtMore:'Detaljer', rtMoreS:'Kostnadsuppdelning, andra stationer, ruttjämförelse, energi, laddning, tips, antaganden', rtCostNoElec:'Elen är inte inräknad: inget elpris är satt i Min bil.', rtAltSkip:'Billigast och Balanserad jämför bara rutter där alla avgifter är kända.', rtAltCheap:'Billigast', rtAltBal:'Balanserad', rtAltFast:'Snabbast', rtAltColPick:'Val', rtAltColRoute:'Rutt', rtAltColTime:'Tid', rtAltColCost:'Kostnad',
  rtAltName:'Rutt {n}', rtAltPlan:'Rutt {n} (planen ovan)', rtAltFerry:'med färja', rtAltNoFerry:'ingen färja', rtAltFaresUnk:'plus okända avgifter',
  rtAltNone:'Routern gav ingen annan rutt för den här resan, så det finns inget att jämföra.', rtAltNoBal:'Ange ett tidsvärde under Antaganden för att få ett balanserat val.',
  rtAltNote:'Stoppen antas som i planen; tiden räknar med dem. Kostnaden utelämnar avgifter som markerats okända. Alternativ som är mer än 60 minuter långsammare visas inte.', rtAltNoteBal:'Balanserad lägger ditt tidsvärde ({v} per timme) till kostnaden.', rtAltDetail:'Detaljer per rutt',
  rtFuelDiesel:'diesel', rtFuelPetrol:'bensin',
  rtTankH:'Gränstips, {a} till {b}:', rtTankBefore:'{f} är ca {c} öre per liter billigare i {a}. Fyll på där före gränsen: upp till ca {l} L, ca {s} sparat, till exempel hos {n} ({p}).',
  rtTankAfter:'{f} är ca {c} öre per liter billigare i {b}. Planen stannar i {a}; du kan hoppa över det stoppet och tanka i {b} i stället: ca {l} L, ca {s} sparat, till exempel hos {n} ({p}). Reserven räcker ändå på vägen.', rtTankPlanned:'Planen stannar redan där.',
  rtNoonHint:'Priserna i Tyskland och Österrike kan bara höjas klockan 12.00 varje dag. Att tanka före klockan 12 är oftast billigare än strax efter.', rtNoonRisen:'Priset kan ha höjts klockan 12.00.'
});

// Route planner wave 3: energy strip, navigation export, return trip, backup pump, public AC verdict, departure hint (EN + SV written; DE/FR/ES fall back to English)
Object.assign(I18N.en, {
  rtStripH:'Battery and fuel along the trip', rtStripBatt:'The battery runs out at about km {x}.', rtStripBattAll:'The battery lasts the whole trip.',
  rtStripLow:'Fuel is lowest at about {l} L, around km {k}.', rtStripLowEnd:'You arrive with the least fuel, about {l} L.', rtStripFlat:'The fuel level stays at about {l} L.', rtStripFill:'Fill-ups: {x}.', rtStripNoFill:'No fill-up is planned.', rtStripMk:'{a} at km {k}, about {l} L',
  rtStripLegFuel:'Fuel', rtStripLegBatt:'Battery', rtStripLegRes:'Reserve', rtStripLegFill:'Fill-up',
  rtNavH:'Send the plan to your navigation app', rtNavWazeBtn:'Waze: first stop', rtNavGoogle:'Google Maps: all stops', rtNavApple:'Apple Maps: all stops', rtNavCopy:'Copy stop list',
  rtNavWazeNote:'Waze takes one destination at a time, so it cannot show the stops after the first one. After each fill-up, tap the next leg below, or use Google Maps or Apple Maps for all stops in one route.',
  rtNavMax:'Google Maps and Apple Maps links carry at most {n} stops, so only the Waze legs are shown.',
  rtNavLegs:'Legs for Waze', rtNavLeg:'Waze: {l}, {n}', rtNavFinal:'Waze: destination, {n}', rtNavDest:'Destination',
  rtNavPriv:'These are plain links. Nothing is sent from this page; the coordinates go to the app you choose when you tap.',
  rtNavCopied:'Stop list copied', rtNavTxtH:'Fuel stops', rtNavTxtLine:'{l}. {n}, {p}/L, about {q} L', rtNavTxtDest:'Destination: {n}',
  rtBackup:'If this pump is dearer, the next one is about {k} km further on: {n}, {p}.',
  rtDestChg:'I can charge at the destination or hotel', rtDestChgH:'An assumption, not checked. Used only for the way back: the battery then starts full again. Plug-in hybrids only.', rtAsmDest:'destination charging assumed',
  rtBack:'On the way back, with charging at the destination (your assumption), the battery starts full: about {k} km run on electricity, which saves about {l} L of petrol{e}. The charging itself is not counted.', rtBackE:' (about {c} at the route median)',
  rtAcH:'Charging on the way:', rtAcYes:'A public AC stop could pay. {m} minutes on a {c} kW point adds about {k} kWh, about {d} km on the battery, and saves about {l} L of petrol ({s}). The electricity costs about {e}, so about {n} is left after the stop ({x}, with your time).',
  rtAcNo:'Charging at a public AC point is usually not worth it. {m} minutes on a {c} kW point adds about {k} kWh, about {d} km on the battery, and saves about {l} L of petrol ({s}). The electricity costs about {e}, and the stop costs about {x} with your time, so nothing is left.',
  rtAcDear:'Charging at a public AC point does not pay here: the electricity for {m} minutes ({e}) costs more than the petrol it replaces ({s}). Per kilometre, electricity only wins when public AC costs under {b} per kWh.',
  rtAcOwn:'Price used: {p} per kWh, your own setting in My car.', rtAcDef:'Price used: {p} per kWh, an assumption (typical public AC price in Sweden). Change it in My car, Advanced settings.',
  rtDep:'Fuelling around {d} in {c} usually costs less: {f} has been about {p} % below its usual level then (our own price records, local time). This is about when you fuel, not when you leave. The effect is small and stations differ.',
  carChg:'Charger rating on the road, kW', mcChgH:'Only used for the public charging verdict on the Route tab. The Santa Fe Plug-in Hybrid takes 3.6 kW. Leave empty if unsure.',
  carAcp:'Public AC charging price (per kWh, including VAT)', mcAcpH:'Only used for the public charging verdict. In Sweden 3.50 kr per kWh is assumed until you enter your own.'
});
Object.assign(I18N.sv, {
  rtStripH:'Batteri och bränsle längs resan', rtStripBatt:'Batteriet tar slut vid ca km {x}.', rtStripBattAll:'Batteriet räcker hela resan.',
  rtStripLow:'Bränslet är lägst vid ca {l} L, runt km {k}.', rtStripLowEnd:'Du kommer fram med minst bränsle, ca {l} L.', rtStripFlat:'Bränslenivån ligger kvar på ca {l} L.', rtStripFill:'Tankningar: {x}.', rtStripNoFill:'Ingen tankning planeras.', rtStripMk:'{a} vid km {k}, ca {l} L',
  rtStripLegFuel:'Bränsle', rtStripLegBatt:'Batteri', rtStripLegRes:'Reserv', rtStripLegFill:'Tankning',
  rtNavH:'Skicka planen till din navigeringsapp', rtNavWazeBtn:'Waze: första stoppet', rtNavGoogle:'Google Maps: alla stopp', rtNavApple:'Apple Maps: alla stopp', rtNavCopy:'Kopiera stopplista',
  rtNavWazeNote:'Waze tar ett mål i taget och kan därför inte visa stoppen efter det första. Tryck på nästa delsträcka nedan efter varje tankning, eller använd Google Maps eller Apple Maps för alla stopp i en rutt.',
  rtNavMax:'Länkar till Google Maps och Apple Maps rymmer högst {n} stopp, så bara Waze-delsträckorna visas.',
  rtNavLegs:'Delsträckor för Waze', rtNavLeg:'Waze: {l}, {n}', rtNavFinal:'Waze: målet, {n}', rtNavDest:'Målet',
  rtNavPriv:'Det här är vanliga länkar. Inget skickas från den här sidan; koordinaterna går till den app du väljer när du trycker.',
  rtNavCopied:'Stopplistan kopierad', rtNavTxtH:'Tankstopp', rtNavTxtLine:'{l}. {n}, {p}/L, ca {q} L', rtNavTxtDest:'Mål: {n}',
  rtBackup:'Om pumpen är dyrare: nästa ligger ca {k} km längre fram: {n}, {p}.',
  rtDestChg:'Jag kan ladda vid målet eller hotellet', rtDestChgH:'Ett antagande som inte kontrolleras. Används bara för hemvägen: batteriet startar då fullt igen. Bara laddhybrider.', rtAsmDest:'laddning vid målet antas',
  rtBack:'På vägen tillbaka, med laddning vid målet (ditt antagande), startar batteriet fullt: ca {k} km går på el, vilket sparar ca {l} L bensin{e}. Själva laddningen räknas inte.', rtBackE:' (ca {c} till medianpriset längs rutten)',
  rtAcH:'Ladda på vägen:', rtAcYes:'Ett stopp vid en publik AC-laddare kan löna sig. {m} minuter vid en {c} kW-laddare ger ca {k} kWh, ca {d} km på batteriet, och sparar ca {l} L bensin ({s}). Elen kostar ca {e}, så ca {n} blir över efter stoppet ({x}, med din tid).',
  rtAcNo:'Att ladda vid en publik AC-laddare lönar sig oftast inte. {m} minuter vid en {c} kW-laddare ger ca {k} kWh, ca {d} km på batteriet, och sparar ca {l} L bensin ({s}). Elen kostar ca {e} och stoppet kostar ca {x} med din tid, så ingenting blir över.',
  rtAcDear:'Att ladda vid en publik AC-laddare lönar sig inte här: elen för {m} minuter ({e}) kostar mer än bensinen den ersätter ({s}). Per kilometer vinner el bara när publik AC kostar under {b} per kWh.',
  rtAcOwn:'Pris som används: {p} per kWh, din egen inställning i Min bil.', rtAcDef:'Pris som används: {p} per kWh, ett antagande (typiskt pris för publik AC i Sverige). Ändra det i Min bil, Avancerade inställningar.',
  rtDep:'Att tanka runt {d} i {c} brukar bli billigare: {f} har legat ca {p} % under sin vanliga nivå då (våra egna prisregister, lokal tid). Det gäller när du tankar, inte när du åker. Effekten är liten och stationerna skiljer sig åt.',
  carChg:'Laddeffekt på vägen, kW', mcChgH:'Används bara för domen om publik laddning på Rutt-fliken. Santa Fe laddhybrid tar 3,6 kW. Lämna tomt om du är osäker.',
  carAcp:'Pris för publik AC-laddning (per kWh, inklusive moms)', mcAcpH:'Används bara för domen om publik laddning. I Sverige antas 3,50 kr per kWh tills du anger ditt eget.'
});

// Route planner wave 1: plan card, assumptions panel, price-age range, energy per stretch (EN + SV written; DE/FR/ES fall back to English)
Object.assign(I18N.en, {
  rtBeyond:'Without refuelling, {n} pumps are beyond your range and are not listed below (the plan above can still use them after a stop).',
  rtGo:'Plan my fuel stops', rtPlanH:'Fuel plan', rtOther:'Other cheap pumps along the route',
  rtPlan0:'No fuel stop needed: the trip uses about {l} L of petrol{e}.',
  rtPlan1:'One fuel stop: about {l} litres. Fuel you buy: about {c}.', rtPlanN:'{n} fuel stops: about {l} litres in total. Fuel you buy: about {c}.',
  rtPlanArrive:'You arrive with about {a} L (between {lo} and {hi} L).', rtPlanArriveOne:'You arrive with about {a} L.', rtPlan0E:'No fuel stop needed: the trip runs on the battery (about {k} kWh{c}).', rtPlanTime0:'About {h} driving time.', rtFrNoneArea:'None of the {n} priced pumps near the route has a price time.',
  rtPlanNone:'No safe plan found: your fuel and reserve carry you about {r} km of the {d} km, and no pump with a trusted price fits in between. Add start fuel, lower the reserve or check the pumps below.',
  rtPlanTime:'About {h} including stops (each stop assumed about {m} min).', rtPlanRelaxed:'The fill is smaller than usual because it is the only way to reach the destination.',
  rtBuy:'Buy about {l} L, about {c}', rtTankLine:'Tank: about {a} L on arrival, about {b} L after filling.',
  rtWhyCheap:'Why here: about {d} cents per litre below the route median ({m}).', rtWhyNeed:'Why here: you need fuel at this point, and this is the best-value pump within reach of the stretch before it.',
  rtPlanLow:'Your start fuel ({f} L) is below your reserve ({r} L), so no plan can keep the reserve. Add start fuel or lower the reserve.',
  rtPlanUndated:'Warning: no pump with a dated price fits this trip, so this plan relies on a price with no time stamp. Check the price at the pump.',
  rtWhyAge:'not verified: price older than 2 days', rtWhyUndated:'Why here: the best option within reach, but its price has no time stamp.',
  rtUndated:'price time unknown, wider range', rtFrOne:'about {a} h old', rtFrRange:'{a} to {b} h old',
  rtFrDated:'Prices behind this plan are {h}.', rtFrArea:'Pumps near the route: {d} of {n} have a price time; {h}.',
  rtFrUndated:'{u} of {n} stops have no price time, so their range is wider.', rtFrUndatedArea:'{u} of {n} pumps have no price time.',
  rtFrNone:'None of the prices behind this plan has a time, so the range is wide.',
  rtEnBatt:'Battery: about {k} km on electricity ({kwh} kWh), empty around km {x}. After that about {l} L of petrol.',
  rtEnBattAll:'Battery: covers the whole {k} km on electricity (about {kwh} kWh); about {b} % of the charge is left on arrival.', rtEnPetrol:'Petrol: about {l} L over {d} km (about {c} L per 100 km on this route).',
  rtNoSegs:'No per-stretch speeds this time (fallback router): energy is worked out with one average for the whole route.',
  hq_rtWhat:'What does this plan do?', ha_rtWhat:'It starts from the fuel and battery you set, drives the route stretch by stretch, and picks the fewest, best-value fuel stops that keep your reserve at every pump and at the destination.',
  hq_rtRange:'Why a range and not one number?', ha_rtRange:'Pump prices change and some have no time. The older or less certain a price, the wider the range around it. Energy use has a margin of 10 percent too. These are estimates, so we show a range.',
  hq_rtMin:'Why not stop for just a few litres?', ha_rtMin:'A stop costs time. The plan stops only when it must or when it saves real money, and then buys at least about a third of the tank. Only if a small fill is the one way to reach the destination does it allow less, and it says so.',
  rtHow:'How this plan is worked out',
  rtH1:'Energy is worked out per stretch of the route (from the routing server), using the speed on each stretch. The battery is used first, then petrol. Ferries use no energy. Hills are not included.',
  rtH2:'The plan assumes {m} percent more energy use than the estimate, so your reserve holds. The arrival range above shows the estimate with and without this margin.',
  rtH3:'A stop buys at least about {l} L unless it is the only way to reach the destination. Each stop counts as about {m} minutes and {e} of hassle, which is why the plan prefers fewer stops. At most 3 stops are planned.',
  rtH4:'Speed effect: the part of energy use caused by air drag grows with speed squared, and {v} km/h is the reference. This is a rule of thumb, not measured for your car. Slow stretches (stop and go) are counted as if driven at 70 km/h, because stopping and starting costs energy too.',
  rtH5:'Price range: from plus or minus {a} cent per litre for a price a few hours old, up to plus or minus {b} cents when the price has no time. These widths are estimates until real price changes have been measured. Prices older than 48 hours are not used for the plan or called best.',
  rtSegH:'Road type', rtSegSpd:'Average speed', rtSegShare:'Share of energy', rtSegFast:'Fast roads (90 km/h and up)', rtSegMid:'60 to 90 km/h', rtSegSlow:'Under 60 km/h', rtSegFerry:'Ferry',
  rtAsmIntro:'Change these to see how the plan reacts. They are your own choices or estimates and stay in your browser.',
  rtAsmFuel:'Start with {f} % fuel', rtAsmBatt:'and {b} % battery', rtAsmSpd:'motorways at {s} km/h', rtAsmSpdAuto:'speed as routed', rtAsmVot:'your time {v}/h', rtAsmVotNo:'time not counted',
  rtSpeed:'Cruise speed on motorways', rtSpeedAuto:'As routed',
  rtSpeedH:'Faster uses more energy and saves time. This is an estimate from a physics rule of thumb (air drag grows with speed squared), not measured for your car. It only changes motorway stretches. Observe local speed limits: the figures are for comparison only.',
  rtSpAuto:'Pick a speed to see what it saves or costs compared with the speeds on the route.',
  rtSpSlow:'At {s} km/h on motorway stretches: about {m} min longer and about {e} less energy cost, which is about {h} per hour of time given up (estimate).',
  rtSpFast:'At {s} km/h on motorway stretches: about {m} min shorter and about {e} more energy cost, which is about {h} per hour saved (estimate).',
  rtSpVotYes:'You value an hour at {v}, which is less than that, so driving slower pays.', rtSpVotNo:'You value an hour at {v}, which is more than that, so driving slower does not pay.',
  rtSpVotYesF:'You value an hour at {v}, which is more than that, so driving faster pays.', rtSpVotNoF:'You value an hour at {v}, which is less than that, so driving faster does not pay.',
  rtSpNone:'This route has no motorway stretch, so the speed makes no difference.', rtSpNoSegs:'The speed what-if needs the route from the Valhalla server, which did not answer this time.',
  rtVot:'What an hour of your time is worth', rtVotOff:'Not counted', rtVotH:'Used when choosing stops: a stop costs about 10 minutes plus the detour. Leave on Not counted if you only want the cheapest plan.'
});
Object.assign(I18N.sv, {
  rtBeyond:'Utan tankning ligger {n} pumpar utanför din räckvidd och listas inte nedan (planen ovan kan ändå använda dem efter ett stopp).',
  rtGo:'Planera mina tankstopp', rtPlanH:'Tankplan', rtOther:'Andra billiga pumpar längs rutten',
  rtPlan0:'Inget tankstopp behövs: resan drar cirka {l} L bensin{e}.',
  rtPlan1:'Ett tankstopp: cirka {l} liter. Bränsle du köper: cirka {c}.', rtPlanN:'{n} tankstopp: cirka {l} liter totalt. Bränsle du köper: cirka {c}.',
  rtPlanArrive:'Du kommer fram med cirka {a} L kvar (mellan {lo} och {hi} L).', rtPlanArriveOne:'Du kommer fram med cirka {a} L kvar.', rtPlan0E:'Inget tankstopp behövs: resan går på batteriet (cirka {k} kWh{c}).', rtPlanTime0:'Cirka {h} körtid.', rtFrNoneArea:'Ingen av de {n} pumparna med pris nära rutten har pristid.',
  rtPlanNone:'Ingen säker plan hittades: ditt bränsle och din reserv räcker cirka {r} km av {d} km, och ingen pump med pålitligt pris ligger däremellan. Fyll på startbränsle, sänk reserven eller titta på pumparna nedan.',
  rtPlanTime:'Cirka {h} inklusive stopp (varje stopp räknas som cirka {m} min).', rtPlanRelaxed:'Tankningen är mindre än vanligt eftersom det är enda sättet att nå målet.',
  rtBuy:'Tanka cirka {l} L, cirka {c}', rtTankLine:'Tank: cirka {a} L vid ankomst, cirka {b} L efter tankning.',
  rtWhyCheap:'Varför här: cirka {d} cent per liter under medianen längs rutten ({m}).', rtWhyNeed:'Varför här: du behöver bränsle just här, och det här är den mest prisvärda pumpen inom räckhåll på sträckan innan.',
  rtPlanLow:'Ditt startbränsle ({f} L) ligger under din reserv ({r} L), så ingen plan kan hålla reserven. Fyll på startbränsle eller sänk reserven.',
  rtPlanUndated:'Varning: ingen pump med daterat pris passar den här resan, så planen bygger på ett pris utan tidsstämpel. Kontrollera priset vid pumpen.',
  rtWhyAge:'overifierat: priset är äldre än 2 dygn', rtWhyUndated:'Varför här: bästa alternativet inom räckhåll, men priset saknar tidsstämpel.',
  rtUndated:'pristid okänd, bredare intervall', rtFrOne:'cirka {a} tim gamla', rtFrRange:'{a} till {b} tim gamla',
  rtFrDated:'Priserna bakom planen är {h}.', rtFrArea:'Pumpar nära rutten: {d} av {n} har pristid; {h}.',
  rtFrUndated:'{u} av {n} stopp saknar pristid, så deras intervall är bredare.', rtFrUndatedArea:'{u} av {n} pumpar saknar pristid.',
  rtFrNone:'Inget av priserna bakom planen har någon tid, så intervallet är brett.',
  rtEnBatt:'Batteri: cirka {k} km på el ({kwh} kWh), tomt vid km {x}. Därefter cirka {l} L bensin.',
  rtEnBattAll:'Batteri: räcker hela {k} km på el (cirka {kwh} kWh); cirka {b} % av laddningen återstår vid ankomst.', rtEnPetrol:'Bensin: cirka {l} L på {d} km (cirka {c} L per 100 km på den här rutten).',
  rtNoSegs:'Inga hastigheter per sträcka den här gången (reservrouter): energin räknas med ett genomsnitt för hela rutten.',
  hq_rtWhat:'Vad gör den här planen?', ha_rtWhat:'Den utgår från bränslet och batteriet du anger, kör rutten sträcka för sträcka och väljer så få, prisvärda tankstopp som möjligt som ändå håller din reserv vid varje pump och vid målet.',
  hq_rtRange:'Varför ett intervall och inte ett tal?', ha_rtRange:'Pumppriser ändras och vissa saknar tid. Ju äldre eller osäkrare ett pris är, desto bredare intervall runt det. Energiåtgången har också en marginal på 10 procent. Det här är uppskattningar, därför visar vi ett intervall.',
  hq_rtMin:'Varför inte stanna för bara några liter?', ha_rtMin:'Ett stopp kostar tid. Planen stannar bara när den måste eller när det sparar riktiga pengar, och tankar då minst ungefär en tredjedel av tanken. Bara om en liten tankning är enda sättet att nå målet tillåts mindre, och det står då.',
  rtHow:'Så räknas planen ut',
  rtH1:'Energin räknas per sträcka av rutten (från ruttservern) med hastigheten på varje sträcka. Batteriet används först, sedan bensin. Färjor drar ingen energi. Backar ingår inte.',
  rtH2:'Planen räknar med {m} procent högre energiåtgång än uppskattningen så att din reserv håller. Ankomstintervallet ovan visar uppskattningen med och utan den marginalen.',
  rtH3:'Ett stopp tankar minst cirka {l} L om det inte är enda sättet att nå målet. Varje stopp räknas som cirka {m} minuter och {e} i besvär, därför föredrar planen färre stopp. Högst 3 stopp planeras.',
  rtH4:'Effekt av hastighet: den del av energiåtgången som beror på luftmotstånd växer med hastigheten i kvadrat, och {v} km/h är referensen. Det är en tumregel, inte uppmätt för din bil. Långsamma sträckor (stopp och start) räknas som om de kördes i 70 km/h, eftersom stopp och start också kostar energi.',
  rtH5:'Prisintervall: från plus eller minus {a} cent per liter för ett pris några timmar gammalt, upp till plus eller minus {b} cent när priset saknar tid. Bredderna är uppskattningar tills verkliga prisändringar har mätts. Priser äldre än 48 timmar används inte i planen och kallas aldrig bäst.',
  rtSegH:'Vägtyp', rtSegSpd:'Medelhastighet', rtSegShare:'Andel av energin', rtSegFast:'Snabba vägar (90 km/h och uppåt)', rtSegMid:'60 till 90 km/h', rtSegSlow:'Under 60 km/h', rtSegFerry:'Färja',
  rtAsmIntro:'Ändra dem för att se hur planen reagerar. Det är dina egna val eller uppskattningar och de stannar i din webbläsare.',
  rtAsmFuel:'Start med {f} % bränsle', rtAsmBatt:'och {b} % batteri', rtAsmSpd:'motorväg i {s} km/h', rtAsmSpdAuto:'hastighet enligt rutten', rtAsmVot:'din tid {v}/tim', rtAsmVotNo:'tid räknas inte',
  rtSpeed:'Marschfart på motorväg', rtSpeedAuto:'Enligt rutten',
  rtSpeedH:'Snabbare drar mer energi och sparar tid. Det är en uppskattning med en fysikalisk tumregel (luftmotståndet växer med hastigheten i kvadrat), inte uppmätt för din bil. Det påverkar bara motorvägssträckor. Följ gällande hastighetsgränser: siffrorna är bara till för jämförelse.',
  rtSpAuto:'Välj en hastighet för att se vad den sparar eller kostar jämfört med hastigheterna på rutten.',
  rtSpSlow:'Vid {s} km/h på motorvägssträckor: cirka {m} min längre och cirka {e} lägre energikostnad, alltså cirka {h} per timme du ger upp (uppskattning).',
  rtSpFast:'Vid {s} km/h på motorvägssträckor: cirka {m} min kortare och cirka {e} högre energikostnad, alltså cirka {h} per sparad timme (uppskattning).',
  rtSpVotYes:'Du värderar en timme till {v}, vilket är mindre än så, så det lönar sig att köra långsammare.', rtSpVotNo:'Du värderar en timme till {v}, vilket är mer än så, så det lönar sig inte att köra långsammare.',
  rtSpVotYesF:'Du värderar en timme till {v}, vilket är mer än så, så det lönar sig att köra fortare.', rtSpVotNoF:'Du värderar en timme till {v}, vilket är mindre än så, så det lönar sig inte att köra fortare.',
  rtSpNone:'Rutten har ingen motorvägssträcka, så hastigheten gör ingen skillnad.', rtSpNoSegs:'Hastighetsjämförelsen behöver rutten från Valhalla-servern, som inte svarade den här gången.',
  rtVot:'Vad en timme av din tid är värd', rtVotOff:'Räknas inte', rtVotH:'Används när stopp väljs: ett stopp kostar cirka 10 minuter plus omvägen. Låt stå på Räknas inte om du bara vill ha den billigaste planen.'
});
Object.assign(I18N.de, {
  curSwitch:'Preise anzeigen in',
  curLocal:'Lokal',
  cAbout:'ca. {v}',
  cardLbl:'Meine Karte berechnet bei Zahlungen im Ausland (%)',
  cardHint:'Wird auf Euro-Beträge aufgeschlagen, die aus einer anderen Währung umgerechnet wurden, und als ungefähre Kartenkosten angezeigt. Nur auf diesem Gerät gespeichert.',
  fxFoot:'Wechselkurs: Referenzkurs ({s}), {d} (1 EUR = {r} {c}).',
  fxFootCard:' Euro-Beträge enthalten {p} % für deine Karte (ungefähre Kartenkosten).',
  fxDerived:'Wechselkurs aus veröffentlichten Länder-Medianen abgeleitet (EZB-basiert).',
  fxSrcLine:'Währungsumrechnung: Euro-Referenzkurse ({s}), {d}.',
  cmpAxisNote:'(Balken: EZB-Kurs)',
  rtProvVal:'Valhalla (FOSSGIS; Auto; Fähren inklusive)',
  rtProvOsrm:'dem OSRM-Demoserver (Auto; Fähren nicht berücksichtigt)',
  rtUsed:'Route von {r}.',
  rtUsedFb:'Route von {r}. Der Valhalla-Server hat nicht geantwortet, daher wurde die Ersatzlösung verwendet.',
  rtFerryNote:'Die Route enthält eine Fähre; Fahrplan und Preis prüfen.',
  rtNote:'Vorschau. Nur Schätzungen: Umwege sind Luftlinie × 1,3, die elektrische Reichweite wird mit 75 % der offiziellen Angabe angenommen, und die Ersparnis bezieht sich auf den Median der Tankstellen in der Nähe. Preise ändern sich, bitte an der Zapfsäule prüfen. Die eingegebenen Ortsnamen werden an OpenStreetMap (Nominatim) gesendet, um die Adressen zu finden. Start- und Zielkoordinaten gehen zur Routenberechnung an valhalla1.openstreetmap.de (FOSSGIS); antwortet dieser Server nicht, stattdessen an router.project-osrm.org (OSRM-Demoserver). Sonst wird nichts gesendet: Dein Fahrzeugprofil und diese Einstellungen bleiben im Browser und werden nicht an uns übertragen.'
});
Object.assign(I18N.fr, {
  curSwitch:'Afficher les prix en',
  curLocal:'Locale',
  cAbout:'environ {v}',
  cardLbl:'Ma carte ajoute pour les paiements à l’étranger (%)',
  cardHint:'Ajouté aux montants en euros convertis depuis une autre devise et affiché comme coût approximatif de la carte. Enregistré uniquement sur cet appareil.',
  fxFoot:'Taux de change : taux de référence {s}, {d} (1 EUR = {r} {c}).',
  fxFootCard:' Les montants en euros incluent {p} % pour votre carte (coût approximatif de la carte).',
  fxDerived:'Taux de change déduit des médianes publiées par pays (basé sur la BCE).',
  fxSrcLine:'Conversion de devises : taux de référence de l’euro ({s}), {d}.',
  cmpAxisNote:'(barres : taux BCE)',
  rtProvVal:'Valhalla (FOSSGIS ; voiture ; ferries inclus)',
  rtProvOsrm:'le serveur de démonstration OSRM (voiture ; ferries non pris en compte)',
  rtUsed:'Itinéraire calculé par {r}.',
  rtUsedFb:'Itinéraire calculé par {r}. Le serveur Valhalla n’a pas répondu, la solution de secours a été utilisée.',
  rtFerryNote:'L’itinéraire comprend un ferry ; vérifiez l’horaire et le tarif.',
  rtNote:'Aperçu. Estimations uniquement : les détours sont à vol d’oiseau × 1,3, l’autonomie électrique est supposée égale à 75 % de la valeur officielle et l’économie est calculée par rapport à la médiane des pompes proches. Les prix changent, vérifiez à la pompe. Les noms de lieux saisis sont envoyés à OpenStreetMap (Nominatim) pour trouver les adresses. Les coordonnées de départ et d’arrivée sont envoyées à valhalla1.openstreetmap.de (FOSSGIS) pour calculer l’itinéraire ; si ce serveur ne répond pas, à router.project-osrm.org (serveur de démonstration OSRM). Rien d’autre n’est envoyé : votre profil de voiture et ces réglages restent dans votre navigateur et ne nous sont pas transmis.'
});
Object.assign(I18N.es, {
  curSwitch:'Mostrar precios en',
  curLocal:'Local',
  cAbout:'unos {v}',
  cardLbl:'Mi tarjeta añade en pagos en el extranjero (%)',
  cardHint:'Se suma a los importes en euros convertidos desde otra moneda y se muestra como coste aproximado de la tarjeta. Solo se guarda en este dispositivo.',
  fxFoot:'Tipo de cambio: tipo de referencia {s}, {d} (1 EUR = {r} {c}).',
  fxFootCard:' Los importes en euros incluyen un {p} % por tu tarjeta (coste aproximado de la tarjeta).',
  fxDerived:'Tipo de cambio derivado de las medianas publicadas por país (basado en el BCE).',
  fxSrcLine:'Conversión de moneda: tipos de referencia del euro ({s}), {d}.',
  cmpAxisNote:'(barras: tipo BCE)',
  rtProvVal:'Valhalla (FOSSGIS; coche; ferris incluidos)',
  rtProvOsrm:'el servidor de demostración OSRM (coche; ferris no considerados)',
  rtUsed:'Ruta de {r}.',
  rtUsedFb:'Ruta de {r}. El servidor Valhalla no respondió, así que se usó la alternativa.',
  rtFerryNote:'La ruta incluye un ferri; comprueba el horario y la tarifa.',
  rtNote:'Vista previa. Solo estimaciones: los desvíos son línea recta × 1,3, el alcance eléctrico se supone al 75 % de la cifra oficial y el ahorro se compara con la mediana de los surtidores cercanos. Los precios cambian: compruébalo en el surtidor. Los nombres de lugar que escribes se envían a OpenStreetMap (Nominatim) para encontrar las direcciones. Las coordenadas de origen y destino se envían a valhalla1.openstreetmap.de (FOSSGIS) para calcular la ruta; si ese servidor no responde, a router.project-osrm.org (servidor de demostración OSRM). No se envía nada más: tu perfil de coche y estos ajustes se quedan en tu navegador y no se envían a nosotros.'
});

// Home electricity tariff, price outlook, temperature + blended consumption (EN + SV written; privacy line in all five, the rest falls back to English)
Object.assign(I18N.en, {
  
  
  
  
  
  tfFixed:'Without spot price data only the fixed part is known: {v} per kWh incl. VAT on top of (spot + variable costs) × VAT.',
  tfFormula:'Price of one more kWh = (spot + variable costs) × (1 + VAT) + (markup − discount + transfer + tax) × (1 + VAT). Monthly fees are not part of it; they only enter the all-in average.',
  
  tfEnds:'The discount and the waived retail fee end after {d}: later months in the outlook are priced without them.', opPart:'Partly known: {k} of {n} days of this month are already priced and are blended with the estimate.',
  
  
  opLoading:'Loading prices…',
  
  
  opMonthsNo:'no past data', 
  
  
  opDrive:'Driving {d} km a day: about {c} per month in {m}.', opYear:'Next 12 months: about {c} for driving {d} km a day (battery first, then petrol).',
  
  
  
  
  
  mxKm:'{k} km', mxL:'{l} L',
  
  
  
  mxH1:'The electric range is taken as 75 % of the official (WLTP) figure at 20 °C, the same assumption as in the trip planner. Electric km are the smaller of the trip length and the electric range at the outside temperature. The rest is driven with the engine at the charge-sustaining consumption. The cost per 100 km is always the mix of both, never pure electric. Electricity is counted at the wall, charging loss included.',
  mxH2:'Temperature: relative to that, the electric range is about 80 % at 0 °C and 75 % at -10 °C (the engine helps to heat the cabin and burns some petrol while the battery is still in use), and 100 % at 20 °C. Above 25 °C the air conditioning costs up to 18 % of the range. Once the battery is empty, petrol use is up to 20 % higher in deep cold.',
  mxH3:'Uncertainty: the curve is an engineering estimate built from electric-car and plug-in tests, not measured on your car. Expect about ±5 % of range in mild weather and ±15 % below -10 °C. Speed, driving style, pre-heating while plugged in and seat heating are not included. Pre-heating from the grid is the biggest saving in winter.',
  mxH4:'Typical day: if daily distances vary and you charge every night, the share of km driven on battery is 1 − exp(−range ÷ km per day). For the months ahead each day of the last 5 years goes through the curve and the days are then averaged. Where no history is available, one temperature is used for all months.',
  rtTemp:'Temperature adjustment: {t} °C ({s}). Electric range, kWh and petrol use follow the same curve as in My car.'
});
Object.assign(I18N.sv, {
  
  
  
  
  
  tfFixed:'Utan spotprisdata är bara den fasta delen känd: {v} per kWh inkl. moms utöver (spot + rörliga kostnader) × moms.',
  tfFormula:'Pris för en kWh till = (spot + rörliga kostnader) × (1 + moms) + (påslag − rabatt + överföring + skatt) × (1 + moms). Månadsavgifter ingår inte; de påverkar bara all-in-snittet.',
  
  tfEnds:'Rabatten och den efterskänkta månadsavgiften upphör efter {d}: senare månader i utblicken prissätts utan dem.', opPart:'Delvis känd: {k} av {n} dagar i den här månaden är redan prissatta och vägs ihop med uppskattningen.',
  
  
  opLoading:'Hämtar priser…',
  
  
  opMonthsNo:'inga tidigare data', 
  
  
  opDrive:'Kör du {d} km om dagen: cirka {c} per månad i {m}.', opYear:'Kommande 12 månader: cirka {c} för {d} km om dagen (batteri först, sedan bensin).',
  
  
  
  
  
  mxKm:'{k} km', mxL:'{l} L',
  
  
  
  mxH1:'Elräckvidden räknas som 75 % av den officiella (WLTP) siffran vid 20 °C, samma antagande som i reseplaneraren. Elkilometer är det minsta av reslängden och elräckvidden vid utetemperaturen. Resten körs med motorn på förbrukningen utan laddning. Kostnaden per 100 km är alltid blandningen av båda, aldrig ren el. El räknas vid vägguttaget, laddförlust inräknad.',
  mxH2:'Temperatur: i förhållande till det är elräckvidden cirka 80 % vid 0 °C och 75 % vid -10 °C (motorn hjälper till att värma kupén och drar lite bensin medan batteriet används) och 100 % vid 20 °C. Över 25 °C kostar luftkonditioneringen upp till 18 % av räckvidden. När batteriet är slut drar motorn upp till 20 % mer bensin i djup kyla.',
  mxH3:'Osäkerhet: kurvan är en teknisk uppskattning byggd på tester av elbilar och laddhybrider, inte uppmätt på din bil. Räkna med cirka ±5 % av räckvidden i milt väder och ±15 % under -10 °C. Hastighet, körstil, förvärmning vid laddning och sätesvärme ingår inte. Förvärmning från nätet är den största besparingen på vintern.',
  mxH4:'Typisk dag: om körsträckorna varierar och du laddar varje natt är andelen km på batteri 1 − exp(−räckvidd ÷ km per dag). För kommande månader går varje dag de senaste 5 åren genom kurvan och dagarna medelvärdesbildas. Finns ingen historik används en temperatur för alla månader.',
  rtTemp:'Temperaturjustering: {t} °C ({s}). Elräckvidd, kWh och bensinförbrukning följer samma kurva som i Min bil.'
});
const TMP_PRIV = {
  en:'Outside temperature comes from Open-Meteo (open-meteo.com, CC BY 4.0). The only data we send is your position, rounded to 0.1 degree (about 11 km); if your position is not shared, the centre of the map is used. Like any web request, it also shows your IP address and browser type to Open-Meteo, so the rounding does not hide where you are from them. Nothing is fetched until you tap Get today\'s weather; choose I type a temperature and nothing is sent. The rounded position stays on this device until you tap Use current position. Results are kept on this device. Electricity prices come from our own data file, without your position.',
  sv:'Utetemperaturen kommer från Open-Meteo (open-meteo.com, CC BY 4.0). Det enda vi skickar är din position avrundad till 0,1 grad (cirka 11 km); delas ingen position används kartans mitt. Som vid alla webbanrop ser Open-Meteo också din IP-adress och webbläsartyp, så avrundningen döljer inte var du är för dem. Inget hämtas förrän du trycker på Hämta dagens väder; välj Jag skriver in själv så skickas ingenting. Den avrundade positionen sparas på enheten tills du trycker på Använd aktuell position. Resultaten sparas på den här enheten. Elpriserna kommer från vår egen datafil, utan din position.',
  de:'Die Außentemperatur kommt von Open-Meteo (open-meteo.com, CC BY 4.0). Gesendet wird nur deine auf 0,1 Grad (etwa 11 km) gerundete Position (ohne geteilte Position der Kartenmittelpunkt); wie bei jeder Webanfrage sieht Open-Meteo außerdem deine IP-Adresse, die Rundung verbirgt also nicht, wo du bist. Abgerufen wird erst nach Tippen auf die Temperatur-Schaltfläche (Englisch: Get today\'s weather). Wähle „I type a temperature“, dann wird nichts gesendet. Die Ergebnisse bleiben auf diesem Gerät. Strompreise stammen aus unserer eigenen Datei, ohne deine Position.',
  fr:'La température extérieure vient d’Open-Meteo (open-meteo.com, CC BY 4.0). Seule votre position, arrondie à 0,1 degré (environ 11 km), est envoyée (le centre de la carte si elle n’est pas partagée) ; comme pour toute requête web, Open-Meteo voit aussi votre adresse IP, l’arrondi ne masque donc pas où vous êtes. Rien n’est demandé avant d’appuyer sur le bouton de température (en anglais : Get today\'s weather). Choisissez « I type a temperature » et rien n’est envoyé. Les résultats restent sur cet appareil. Les prix de l’électricité viennent de notre propre fichier, sans votre position.',
  es:'La temperatura exterior procede de Open-Meteo (open-meteo.com, CC BY 4.0). Solo se envía tu posición, redondeada a 0,1 grado (unos 11 km; el centro del mapa si no la compartes); como en cualquier petición web, Open-Meteo también ve tu dirección IP, así que el redondeo no oculta dónde estás. No se pide nada hasta pulsar el botón de temperatura (en inglés: Get today\'s weather). Elige «I type a temperature» y no se envía nada. Los resultados se guardan en este dispositivo. Los precios de la electricidad vienen de nuestro propio archivo, sin tu posición.'
};
for (const l of Object.keys(TMP_PRIV)) I18N[l].mxPriv = TMP_PRIV[l];

// v2.0 strings (EN + SV; DE/FR/ES fall back to English until translated)
Object.assign(I18N.en, { tabTrip:'Trip', tabCar:'My car', segPrices:'Prices', segBorder:'Border run', moreFuels:'More', locateMe:'Use my location', zoomIn:'Zoom in', zoomOut:'Zoom out',
  cheapView:'Cheapest in view', lgBands:'Price bands on the map', startPromise:'Find the cheapest fuel near you.',
  startNearby:'Nearby', startSkip:'Skip', fullMethod:'Full methodology', });
Object.assign(I18N.sv, { tabTrip:'Resa', tabCar:'Min bil', segPrices:'Priser', segBorder:'Gränshandel', moreFuels:'Fler', locateMe:'Använd min plats', zoomIn:'Zooma in', zoomOut:'Zooma ut',
  cheapView:'Billigast i vyn', lgBands:'Prisband på kartan', startPromise:'Hitta billigaste bränslet nära dig.',
  startNearby:'Nära mig', startSkip:'Hoppa över', fullMethod:'Fullständig metod', });
Object.assign(I18N.en, { noPriceRep:'No price reported', vehSet:'Set your car for cost estimates', vehNoPrice:'No price for your fuel at this station.', vehFuel:'100 km on fuel here: {v}', vehElec:'100 km electric: {v}', vehMore:'Add consumption in My car for cost estimates',
  actReport:'Report', nbTitle:'Other options nearby', nbSame:'same price', facTitle:'Nearby facilities', facErr:'Could not load facilities: the map data service is slow or busy.', facRetry:'Try again', facNone:'Nothing found within 200 m.', fac_food:'Food & drink', fac_shops:'Shops', fac_toilets:'Toilets',
  fk_cafe:'Cafe', fk_restaurant:'Restaurant', fk_fast_food:'Fast food', fk_convenience:'Convenience store', fk_supermarket:'Supermarket', fk_kiosk:'Kiosk', fk_toilets:'Toilets',
  vehNone:'No match - clear the search', vehPetrol:'Best sellers in Europe: Petrol (incl. hybrids)', vehDiesel:'Best sellers in Europe: Diesel', vehPhev:'Best sellers in Europe: Plug-in hybrid',
  vehHyundai:'Hyundai (all models)', vehApprox:'Some figures are approximate.',
  vehEP:'Top 100 in Europe 2024 (EEA): Petrol', vehEH:'Top 100 in Europe 2024 (EEA): Hybrid (HEV, incl. mild)', vehED:'Top 100 in Europe 2024 (EEA): Diesel', vehEPh:'Top 100 in Europe 2024 (EEA): Plug-in hybrid',
  vehEea:'Average official WLTP consumption of this model in the EU register of new cars 2024 (EEA). Tank size is not in the register: please check it for your car.', vehEeaPh:'For plug-in hybrids the register has only a weighted figure, so enter your own consumption with an empty battery and the electric range.' });
Object.assign(I18N.sv, { noPriceRep:'Inget pris rapporterat', vehSet:'Ange din bil för kostnadsuppskattning', vehNoPrice:'Inget pris för ditt bränsle på den här stationen.', vehFuel:'100 km på bränsle här: {v}', vehElec:'100 km på el: {v}', vehMore:'Ange förbrukning under Min bil för kostnadsuppskattning',
  actReport:'Rapportera', nbTitle:'Andra alternativ i närheten', nbSame:'samma pris', facTitle:'Faciliteter i närheten', facErr:'Det gick inte att hämta faciliteter: korttjänsten är långsam eller upptagen.', facRetry:'Försök igen', facNone:'Inget hittades inom 200 m.', fac_food:'Mat & dryck', fac_shops:'Butiker', fac_toilets:'Toaletter',
  fk_cafe:'Kafé', fk_restaurant:'Restaurang', fk_fast_food:'Snabbmat', fk_convenience:'Närbutik', fk_supermarket:'Stormarknad', fk_kiosk:'Kiosk', fk_toilets:'Toalett',
  vehNone:'Ingen träff - rensa sökningen', vehPetrol:'Storsäljare i Europa: Bensin (inkl. hybrider)', vehDiesel:'Storsäljare i Europa: Diesel', vehPhev:'Storsäljare i Europa: Laddhybrid',
  vehEP:'Topp 100 i Europa 2024 (EEA): Bensin', vehEH:'Topp 100 i Europa 2024 (EEA): Hybrid (HEV, inkl. mild)', vehED:'Topp 100 i Europa 2024 (EEA): Diesel', vehEPh:'Topp 100 i Europa 2024 (EEA): Laddhybrid', vehEea:'Genomsnittlig officiell WLTP-förbrukning för modellen i EU:s register över nya bilar 2024 (EEA). Tankstorlek finns inte i registret: kontrollera den för din bil.', vehEeaPh:'För laddhybrider finns bara ett viktat värde i registret, så ange din egen förbrukning med tomt batteri och elräckvidden.', vehHyundai:'Hyundai (alla modeller)', vehApprox:'Vissa uppgifter är ungefärliga.' });

// My car clarity pass (EN + SV written in full; DE/FR/ES fall back to English for these keys). Loaded after every older block so these texts win.
Object.assign(I18N.en, {
  mcSumAria:'Summary',
  mcS1:'Your car', mcS1i:'Pick your model and we fill in the details. If your car is not listed, type the values yourself.', mcS2:'Your electricity price', mcS2i:'This is the number that decides the result. Find it on your bill.',
  mcS3:'Result: charging or filling up?', mcS3i:'What 100 km costs on electricity and on petrol, and what a trip costs.', mcS3wait:'Waiting for steps 1 and 2.',
  mcS4i:'Plan your charging: the cheapest hours in the next days and a rough 12-month view.',
  mcTankH:'Most cars: 40 to 60 litres. Or tap a quick pick:',
  mcConsH:'Example: 7 means the car uses 7 litres of petrol to drive 100 km. For a plug-in hybrid, use the figure for when the battery is empty.',
  mcBattH:'kWh is a unit of energy, like litres for fuel. Plug-in hybrids have about 10 to 25 kWh.', mcRangeH:'The official figure. In daily driving you get less, and in winter much less; the results below take that into account.',
  mcElecH:'Find it on your electricity bill. Sweden is roughly 1.50 to 3.50 SEK per kWh including grid fees and tax. Not sure? Work it out below.',
  mcEffH:'Default: 87. Some electricity is lost as heat when charging, so 87 means about 13 percent is lost.',
  vehFind:'Pick your car model', vehSearch:'Type a make or model, e.g. Santa Fe', vehCustom:'My car is not listed',
  vehExample:'We filled in the fields below with the manufacturer\'s official figures. Check them against your car\'s papers; official figures are usually a bit better than real life.', vehSrc:'Source: {s}.',
  carType:'What does your car run on?', carNone:'Choose...', carPhev:'Plug-in hybrid (rechargeable)', carTank:'Fuel tank size (litres)', carCons:'Petrol use (litres per 100 km)',
  carBatt:'Battery size (kWh)', carRange:'Range on a full battery (km)', carElec:'Your electricity price at home, per kWh including VAT, in', carEff:'Charging efficiency (%)',
  cardLbl:'Card currency fee (%)', cardHint:'Only matters when you buy abroad. Check your bank; 0 to 3 percent is common. Stored on this device only.', curLocal:'Local currency',
  mcMissBatt:'battery size', mcMissRange:'range on a full battery', mcMissCons:'petrol use', mcMissElec:'your electricity price (step 2)', mcMissPub:'a public charging price', mcMissFc:'forecast prices', mcMissPet:'petrol prices near you',
  evMode:'Where do you charge?', evHome:'At home', evPub:'At a public charger', evFc:'Home, estimated price', evFcMonth:'Which month?', evPricePub:'Price at the public charger (per kWh, {c})', evDist:'Trip length for the comparison (km)',
  mcDefKm:'Default: 100 km', mcDefDkm:'Default: 40 km', mcReset:'Reset', mcHomeUse:'Using your home price from step 2: {p} per kWh.', mcHomeNone:'Enter what you pay at home in the field above to see the result.',
  evAssume:'We assume {p} per kWh, a typical public fast-charging price in Sweden ({d}). Change it to your own price.', evOld:'This reference is over 90 days old.', evNoRef:'We have no typical price for {c}. Enter your own.',
  evFcNote:'Estimate for {m}: {p} per kWh including VAT. Based on the average of the last 12 months, so it can be off by roughly 40 to 60 %.', evFcNow:'Today\'s exchange price would give {p} per kWh.', evNeeds:'To see the result, add: {x}.',
  mcVerE:'Charging is cheaper. Over 100 km you save about {s}.', mcVerP:'Filling up is cheaper right now. Over 100 km petrol saves you about {s}.', mcVerS:'Charging and filling up cost about the same.',
  mcPer100:'per 100 km', evElec:'Electricity', evPet:'Petrol', evAtT:'These figures are for {t} °C outside.',
  mcTripLine:'A {k} km trip costs about {e} in your car (battery first, then petrol), against {p} on petrol only.', evTripMix:'The battery lasts about {k} km of the trip; the rest runs on petrol.',
  evBreak:'Charging stays cheaper as long as you pay less than {v} per kWh.', mcYouPay:'You pay {u} per kWh.',
  evStTitle:'Petrol price we compared with', evAvg:'Average of the 5 closest stations: {p} per litre', evStFrom:'Measured from {w}. Move the map, or tap Use my location on the map, to change this.',
  evMyPos:'your position', evMapC:'where the map is centred', evSetAside:'{n} closer station(s) were skipped because their prices could not be verified.',
  evNoSt:'No petrol prices nearby in {c}. Move the map or use your position.', evFew:'Only {n} station(s) with a price were found nearby.', evOwnNote:'An estimate from the figures you entered and nearby petrol prices.',
  mxTitle:'Weather: cold makes electric driving shorter', mxIntro:'In cold weather the battery lasts fewer km, so more of a trip runs on petrol.', mxTemp:'Which temperature should we use?', mxAuto:'Weather near me', mxManual:'I type a temperature',
  mxTempIn:'Temperature (°C)', mxT:'Using {t} °C ({s}).', mxSrc_forecast:'today\'s forecast at your position', mxSrc_normal:'typical for this month at your position', mxSrc_manual:'typed by you', mxSrc_none:'unknown',
  mxNone:'No weather yet, so the figures assume mild weather (about 20 degrees).', mxNoneM:'Type a temperature, otherwise the figures assume mild weather (about 20 degrees).',
  mxPos:'Position used: {p} (rounded to 0.1 degree).', mxPosUpd:'Use my current position', mxPrivShort:'To get the weather we send your position, rounded to 0.1 degree, to the weather service Open-Meteo. Nothing is sent until you tap the button.', mxAllow:'Get today\'s weather',
  mxTripH:'What does a trip cost?', mxTripI:'Short trips run mostly on the battery. On longer trips the petrol engine covers the rest.', mxTrip:'Trip', mxEl:'On battery', mxPet:'Petrol used', mxCostT:'Cost', mxCost100:'Cost of 100 km',
  mxBand:'For 100 km the likely cost is {lo} to {hi}.', mxDaily:'How far do you drive on a normal day (km)?',
  mxDay:'At {d} km a day the battery covers about {s} percent of your driving at {t} °C, and fuel and electricity together cost about {m} per month.',
  mxDay0:'At {d} km a day the battery covers about {s} percent of your driving, and fuel and electricity together cost about {m} per month.',
  mxNeed:'To see trip costs, add: {x}.', mxHow:'How this is calculated (technical)',
  hq_kwh:'What is a kWh?', ha_kwh:'A kWh (kilowatt-hour) is the unit electricity is sold in, like a litre of petrol. Example: a Santa Fe battery holds about 14 kWh. At 2.50 SEK per kWh a full charge costs about 35 SEK.',
  hq_range:'What is the range, and what is WLTP?', ha_range:'The range is how far the car drives on a full battery before the petrol engine helps. WLTP is the official test behind the figure; real life is usually a bit worse. Example: Santa Fe plug-in hybrid, 54 km officially, about 41 km in everyday use.',
  hq_price:'Where do I find my electricity price?', ha_price:'On your electricity bill, or from your electricity company. Use the total per kWh including grid fee, tax and VAT. If you only know the price of the electricity itself, open "Work out my real electricity price" below. Example: 2.50 SEK per kWh.',
  hq_loss:'What is charging efficiency?', ha_loss:'Some electricity is lost as heat when charging. If you buy 10 kWh from the wall, about 8.7 kWh reach the battery at the default of 87 percent.',
  hq_break:'What is the break-even price?', ha_break:'It is the electricity price at which charging and filling up cost the same per km. Below it, charging is cheaper. Example: a Santa Fe with petrol at about 16 SEK per litre breaks even at about 5.4 SEK per kWh.',
  hq_weather:'What data is sent?', hq_spot:'What is the exchange price (spot price)?', ha_spot:'The spot price is the hourly price on the power exchange, before grid fee, tax and VAT. The prices shown here add the grid fee, tax and VAT from your tariff (the example tariff until you change it in step 2), so they can be higher than the price you entered.',
  hq_area:'What is a price area?', ha_area:'Sweden has four electricity price areas, SE1 (north) to SE4 (south). Your electricity bill shows yours.', hq_95:'What is petrol 95?', ha_95:'Normal petrol with 95 octane, the most common grade. The comparison uses the price of this grade.',
  hq_cold:'How cold weather changes the cost', hq_whatif:'What if the electricity price changes?', hq_formula:'Show the formula',
  tfTitle:'Work out my real electricity price (optional)', tfIntro:'Not sure what you pay per kWh? Fill in the amounts from your electricity bill and we calculate it. The boxes hold an example; change what differs. Saved on this device only.',
  tfArea:'Your price area (SE1 to SE4)', tfFieldsNote:'Amounts are per kWh and excluding VAT unless stated.', tfVar:'Extra cost per kWh from your electricity company', tfMarkup:'Electricity company markup per kWh', tfDisc:'Your discount per kWh',
  tfRetFee:'Electricity company monthly fee (when not waived)', tfDiscUntil:'Discount valid until', tfFeeUntil:'Monthly fee waived until', tfTransfer:'Grid fee per kWh (electricity transfer)', tfTax:'Energy tax per kWh', tfGrid:'Grid subscription per month',
  tfVat:'VAT (%)', tfKwh:'Electricity used per month (kWh)', tfReset:'Reset to example', tfHead:'Your next kWh costs about {v} including VAT right now.', tfAll2:'Averaged over a month with all fixed fees (at {k} kWh a month) you pay about {a} per kWh.',
  tfUse:'Use {v} as my price', tfMarg:'Based on a spot price of {s} excluding VAT ({w}).', tfEx:'These boxes still hold the example tariff, so this price is an example too.', tfSpotNext:'the average of the days published', tfSpotMonth:'the average of {m}',
  spTitle:'Electricity spot price in {c}', spIntro:'Wholesale (day-ahead) price from the power exchange, per kWh. It does not include VAT, grid fees or taxes, so your bill is higher. The "Work out my real price" tariff model covers Sweden only.', spZone:'Price zone', spNone:'No price data for this zone yet.', spDay:'average {a} per kWh.', spCheap:'Cheapest {n} hours: {a} to {b}, about {p} per kWh.', spMonths:'Roughly what the spot price may be over the next 12 months', spEst:'An estimate from the average of the last 12 months. It is not a forecast and not a promise; the range is the usual spread.', spNoHist:'The 12-month estimate appears once a full year of history is loaded.', spSrc:'Source: ENTSO-E Transparency Platform, zone {z}, updated {d}.', spIntroSe:'Wholesale (day-ahead) price from the power exchange, per kWh, without VAT, grid fees or taxes. Choose an electric or plug-in car above to turn it into your real price.',
  opTitle:'When is electricity cheap?', opNone:'No price data yet. This section fills in when the electricity price file is published.', opNoArea:'The price data has nothing for area {a}. Pick another area in step 2.',
  opDays:'The next days', opDaysI:'Prices for the next days come from the power exchange. Charging in the cheapest hours saves money.', opWin:'cheapest time to charge is {a} to {b}, about {p} per kWh. A full charge (about {k} kWh) then costs about {c}.',
  opMonths:'Roughly what electricity may cost over the next 12 months', opEst:'A rough estimate: the average of the last 12 months, pulled towards the latest month for the next few months, run through your tariff. It is not a promise. The line marks the estimate; the framed part is a range that about 9 in 10 past months fell inside (only 3 years of history, so it is rough, and winter months can run far above it). From the fourth month on only the range is shown.',
  opSel:'{a} per kWh including VAT (usually {l} to {h}).', opSpot:'If the exchange price is', opPerKwh:'You pay per kWh', opPer100:'100 km costs',
  opBreak:'With petrol at {p} per litre, driving on the battery is cheaper than petrol as long as the exchange price stays below {s} per kWh.', opSrc:'Exchange prices from {s}, area {a}, updated {d}.',
  mcYour:'your {m}', mcYourCar:'your car',
  mcSum_nocar:'Start by picking your car. It takes about a minute, and then we can tell you whether charging or filling up is cheaper.', mcBtn_car:'Pick my car',
  mcSum_needcar:'Your car is almost set. Still missing: {x}.', mcBtn_fill:'Fill in what is missing', mcSum_needelec:'Your car is set. One thing is missing: what you pay for electricity at home.', mcBtn_elec:'Enter electricity price',
  mcSum_needpet:'We cannot see any petrol prices near you yet, so we cannot compare. Move the map to a place with stations, or tap Use my location on the map.',
  mcSum_petrolOnly:'Your petrol car costs about {p} per 100 km at nearby prices.',
  mcSum_e:'Right now, driving {car} on electricity costs about {e} per 100 km. On petrol it costs about {p}. Charging is cheaper as long as you pay less than {b} per kWh.',
  mcSum_p:'Right now, petrol is cheaper: about {p} per 100 km against {e} on electricity. Electricity would win below {b} per kWh.',
  mcSum_s:'Right now, electricity and petrol cost about the same for {car}: about {e} per 100 km. Charging is cheaper below {b} per kWh.',
  mcSum_cold:'These figures are for {t} °C outside: in the cold the battery covers fewer km.', mcSum_trust:'Based on petrol prices at the 5 closest stations and the charging price used in this answer.',
  mcProg:'Step {n} of 4: {x}', mcProgX1:'pick your car', mcProgX2:'enter your electricity price', mcProgX3:'get petrol prices near you',
  mcSt_done:'Done', mcSt_todo:'Needs input', mcSt_wait:'Waiting', mcSt_ready:'Ready', mcAdv:'Advanced settings', mcAdvStd:'Everything is standard', mcAdvChg:'You changed: {x}', mcNmKm:'trip length', mcNmEff:'charging efficiency', mcNmCard:'card fee',
  noonIn:'Prices here can only rise at 12:00. Next possible rise in {t}: fuelling before then is usually cheaper than just after.', noonPast:'Prices here could rise at 12:00 today. Fuelling before noon is usually cheaper than just after.',
  mcApp:'App settings', trdLine:'Usually cheapest: {x}', trd_night:'night', trd_morning:'morning', trd_afternoon:'afternoon', trd_evening:'evening', stMore:'More', stMoreS:'Fuel cost for your car, facilities, worth the drive, sources and age', mcDet:'Details', mcDetS:'Temperature, trip cost, nearby prices, electricity tariff, advanced settings', mcAppS:'Language, appearance, currency, navigation app, address suggestions',
  mcBev:'{m} runs only on electricity or hydrogen, so there is no petrol to compare with. This tab is for plug-in hybrids.', mcSt_assumed:'Assumed',
  mcPayPub:'You pay {u} per kWh at the public charger.', mcPayAssume:'We assume {u} per kWh (typical public fast charging). Enter your own price in step 2 for a precise answer.', mcPayFc:'Estimate from past years: {u} per kWh. The real price can be higher or lower.',
  opWhy:'These prices are the exchange price of each hour plus grid fee, tax and VAT from the tariff in step 2, so they can differ a lot from the single price you typed in.',
  opYouLess:'Your own price is {u} per kWh. The cheapest hours above are about {d} per kWh less than that.', opYouMore:'Your own price is {u} per kWh. The cheapest hours above are about {d} per kWh more than that.',
  opAbove:'Even in the cheapest hours charging costs more than the break-even price of {b} per kWh, so petrol is cheaper in these hours.',
  opEstWhy:'Calculated from the exchange price and the tariff in step 2, so the figures can differ from the price you typed in.'
});
Object.assign(I18N.sv, {
  mcSumAria:'Sammanfattning',
  mcS1:'Din bil', mcS1i:'Välj din modell så fyller vi i detaljerna. Finns din bil inte med fyller du i värdena själv.', mcS2:'Ditt elpris', mcS2i:'Det här är siffran som avgör resultatet. Du hittar den på elfakturan.',
  mcS3:'Resultat: ladda eller tanka?', mcS3i:'Vad 100 km kostar på el och på bensin, och vad en resa kostar.', mcS3wait:'Väntar på steg 1 och 2.',
  mcS4i:'Planera laddningen: billigaste timmarna de närmaste dagarna och en grov bild av de kommande 12 månaderna.',
  mcTankH:'De flesta bilar: 40 till 60 liter. Eller tryck på ett snabbval:',
  mcConsH:'Exempel: 7 betyder att bilen drar 7 liter bensin på 100 km. För en laddhybrid: ange värdet när batteriet är slut.',
  mcBattH:'kWh är energi, ungefär som liter för bensin. Laddhybrider har ca 10 till 25 kWh.', mcRangeH:'Det officiella värdet. I vardagen får du mindre, och på vintern mycket mindre; resultaten nedan räknar med det.',
  mcElecH:'Hittar du på elfakturan. I Sverige ligger det ofta på 1,50 till 3,50 kr per kWh inklusive nätavgift och skatt. Osäker? Räkna ut det längre ner.',
  mcEffH:'Standard: 87. En del av elen blir värme vid laddning, så 87 betyder att ungefär 13 procent går förlorat.',
  vehFind:'Välj din bil', vehSearch:'Skriv märke eller modell, t.ex. Santa Fe', vehCustom:'Min bil finns inte med',
  vehExample:'Vi har fyllt i fälten nedan med tillverkarens officiella siffror. Jämför med bilens handlingar; de officiella siffrorna är oftast lite bättre än verkligheten.', vehSrc:'Källa: {s}.',
  carType:'Vad drivs din bil med?', carNone:'Välj...', carPhev:'Laddhybrid (kan laddas)', carTank:'Tankens storlek (liter)', carCons:'Bensinförbrukning (liter per 100 km)',
  carBatt:'Batteriets storlek (kWh)', carRange:'Räckvidd på fullt batteri (km)', carElec:'Ditt elpris hemma, per kWh inklusive moms, i', carEff:'Laddverkningsgrad (%)',
  cardLbl:'Kortets valutapåslag (%)', cardHint:'Spelar bara roll när du handlar utomlands. Fråga din bank; 0 till 3 procent är vanligt. Sparas bara på den här enheten.', curLocal:'Landets valuta',
  mcMissBatt:'batteriets storlek', mcMissRange:'räckvidd på fullt batteri', mcMissCons:'bensinförbrukning', mcMissElec:'ditt elpris (steg 2)', mcMissPub:'ett pris för publik laddning', mcMissFc:'prognospriser', mcMissPet:'bensinpriser nära dig',
  evMode:'Var laddar du?', evHome:'Hemma', evPub:'Vid publik laddare', evFc:'Hemma, uppskattat pris', evFcMonth:'Vilken månad?', evPricePub:'Pris vid publik laddare (per kWh, {c})', evDist:'Reslängd för jämförelsen (km)',
  mcDefKm:'Standard: 100 km', mcDefDkm:'Standard: 40 km', mcReset:'Återställ', mcHomeUse:'Använder ditt elpris hemma från steg 2: {p} per kWh.', mcHomeNone:'Ange vad du betalar hemma i fältet ovan för att se resultatet.',
  evAssume:'Vi antar {p} per kWh, ett typiskt pris för publik snabbladdning i Sverige ({d}). Byt till ditt eget pris.', evOld:'Referensen är över 90 dagar gammal.', evNoRef:'Vi har inget typiskt pris för {c}. Ange ditt eget.',
  evFcNote:'Uppskattning för {m}: {p} per kWh inklusive moms. Baserad på snittet för de senaste 12 månaderna, så den kan avvika med ungefär 40 till 60 %.', evFcNow:'Dagens börspris ger {p} per kWh.', evNeeds:'För att se resultatet, fyll i: {x}.',
  mcVerE:'Det är billigare att ladda. På 100 km sparar du ca {s}.', mcVerP:'Just nu är det billigare att tanka. På 100 km sparar du ca {s} med bensin.', mcVerS:'Det kostar ungefär lika mycket att ladda som att tanka.',
  mcPer100:'per 100 km', evElec:'El', evPet:'Bensin', evAtT:'Siffrorna gäller vid {t} °C ute.',
  mcTripLine:'En resa på {k} km kostar ca {e} med din bil (batteri först, sedan bensin), mot {p} med enbart bensin.', evTripMix:'Batteriet räcker ungefär {k} km av resan; resten går på bensin.',
  evBreak:'Det är billigare att ladda så länge du betalar under {v} per kWh.', mcYouPay:'Du betalar {u} per kWh.',
  evStTitle:'Bensinpriset vi jämförde med', evAvg:'Snitt för de 5 närmaste stationerna: {p} per liter', evStFrom:'Mätt från {w}. Flytta kartan, eller tryck på Använd min plats på kartan, för att ändra.',
  evMyPos:'din position', evMapC:'kartans mitt', evSetAside:'{n} närmare station(er) hoppades över eftersom priserna inte kunde bekräftas.',
  evNoSt:'Inga bensinpriser i närheten i {c}. Flytta kartan eller använd din position.', evFew:'Bara {n} station(er) med pris hittades i närheten.', evOwnNote:'En uppskattning utifrån dina uppgifter och bensinpriser i närheten.',
  mxTitle:'Väder: kyla gör att elen räcker kortare', mxIntro:'När det är kallt räcker batteriet färre km, så mer av resan går på bensin.', mxTemp:'Vilken temperatur ska vi använda?', mxAuto:'Väder där jag är', mxManual:'Jag skriver in själv',
  mxTempIn:'Temperatur (°C)', mxT:'Använder {t} °C ({s}).', mxSrc_forecast:'dagens prognos där du är', mxSrc_normal:'normalt för månaden där du är', mxSrc_manual:'skriven av dig', mxSrc_none:'okänd',
  mxNone:'Inget väder än, så siffrorna räknar med milt väder (ca 20 grader).', mxNoneM:'Skriv in en temperatur, annars räknar siffrorna med milt väder (ca 20 grader).',
  mxPos:'Position som används: {p} (avrundad till 0,1 grad).', mxPosUpd:'Använd min nuvarande position', mxPrivShort:'För att hämta vädret skickar vi din position, avrundad till 0,1 grad, till vädertjänsten Open-Meteo. Inget skickas förrän du trycker på knappen.', mxAllow:'Hämta dagens väder',
  mxTripH:'Vad kostar en resa?', mxTripI:'Korta resor går mest på batteriet. På längre resor tar bensinmotorn över resten.', mxTrip:'Resa', mxEl:'På batteri', mxPet:'Bensin', mxCostT:'Kostnad', mxCost100:'Kostnad för 100 km',
  mxBand:'För 100 km är den troliga kostnaden {lo} till {hi}.', mxDaily:'Hur långt kör du en vanlig dag (km)?',
  mxDay:'Vid {d} km om dagen räcker batteriet till ca {s} procent av din körning vid {t} °C, och bränsle och el kostar tillsammans ca {m} per månad.',
  mxDay0:'Vid {d} km om dagen räcker batteriet till ca {s} procent av din körning, och bränsle och el kostar tillsammans ca {m} per månad.',
  mxNeed:'För att se reskostnaderna, fyll i: {x}.', mxHow:'Så räknas det (tekniskt)',
  hq_kwh:'Vad är en kWh?', ha_kwh:'En kWh (kilowattimme) är enheten som el säljs i, ungefär som en liter bensin. Exempel: batteriet i en Santa Fe rymmer ca 14 kWh. Med 2,50 kr per kWh kostar en full laddning ca 35 kr.',
  hq_range:'Vad är räckvidd och vad är WLTP?', ha_range:'Räckvidden är hur långt bilen kör på fullt batteri innan bensinmotorn hjälper till. WLTP är det officiella testet bakom siffran; i verkligheten blir det oftast lite sämre. Exempel: Santa Fe laddhybrid, 54 km officiellt, ca 41 km i vardagen.',
  hq_price:'Var hittar jag mitt elpris?', ha_price:'På elfakturan, eller hos ditt elbolag. Ange totalen per kWh inklusive nätavgift, skatt och moms. Känner du bara priset på själva elen, öppna "Räkna ut mitt verkliga elpris" längre ner. Exempel: 2,50 kr per kWh.',
  hq_loss:'Vad är laddverkningsgrad?', ha_loss:'En del av elen blir värme vid laddning. Köper du 10 kWh från vägguttaget når ca 8,7 kWh batteriet vid standardvärdet 87 procent.',
  hq_break:'Vad betyder break-even-priset?', ha_break:'Det är elpriset där det kostar lika mycket att ladda som att tanka per km. Under det är det billigare att ladda. Exempel: en Santa Fe med bensin för ca 16 kr per liter går jämnt upp vid ca 5,4 kr per kWh.',
  hq_weather:'Vilka uppgifter skickas?', hq_spot:'Vad är spotpris (börspris)?', ha_spot:'Spotpriset är timpriset på elbörsen, före nätavgift, skatt och moms. Priserna här lägger på nätavgift, skatt och moms från ditt elavtal (exempelavtalet tills du ändrar det i steg 2), så de kan vara högre än priset du angav.',
  hq_area:'Vad är ett elområde?', ha_area:'Sverige har fyra elområden, SE1 (norr) till SE4 (söder). Din elfaktura visar vilket du har.', hq_95:'Vad är bensin 95?', ha_95:'Vanlig bensin med 95 oktan, den vanligaste sorten. Jämförelsen använder priset på den sorten.',
  hq_cold:'Så påverkar kyla kostnaden', hq_whatif:'Vad händer om elpriset ändras?', hq_formula:'Visa formeln',
  tfTitle:'Räkna ut mitt verkliga elpris (valfritt)', tfIntro:'Osäker på vad du betalar per kWh? Fyll i beloppen från elfakturan så räknar vi ut det. Rutorna innehåller ett exempel; ändra det som skiljer sig. Sparas bara på den här enheten.',
  tfArea:'Ditt elområde (SE1 till SE4)', tfFieldsNote:'Belopp är per kWh och exklusive moms om inget annat anges.', tfVar:'Rörlig kostnad per kWh hos elhandlaren', tfMarkup:'Elhandlarens påslag per kWh', tfDisc:'Din rabatt per kWh',
  tfRetFee:'Elhandlarens månadsavgift (när den inte är efterskänkt)', tfDiscUntil:'Rabatten gäller till', tfFeeUntil:'Månadsavgiften efterskänkt till', tfTransfer:'Nätavgift per kWh (elöverföring)', tfTax:'Energiskatt per kWh', tfGrid:'Elnätsabonnemang per månad',
  tfVat:'Moms (%)', tfKwh:'Förbrukning per månad (kWh)', tfReset:'Återställ till exemplet', tfHead:'Din nästa kWh kostar just nu ca {v} inklusive moms.', tfAll2:'Som månadssnitt med alla fasta avgifter (vid {k} kWh i månaden) betalar du ca {a} per kWh.',
  tfUse:'Använd {v} som mitt pris', tfMarg:'Baserat på ett spotpris på {s} exklusive moms ({w}).', tfEx:'Rutorna innehåller fortfarande exempelavtalet, så det här priset är också ett exempel.', tfSpotNext:'snittet av de publicerade dagarna', tfSpotMonth:'snittet för {m}',
  spTitle:'Elspotpris i {c}', spIntro:'Grossistpris (dagen före) från elbörsen, per kWh. Det saknar moms, nätavgift och skatter, så din faktura blir högre. Tariffmodellen "Räkna ut ditt riktiga elpris" gäller bara Sverige.', spZone:'Prisområde', spNone:'Inga prisdata för det här området ännu.', spDay:'snitt {a} per kWh.', spCheap:'Billigaste {n} timmarna: {a} till {b}, cirka {p} per kWh.', spMonths:'Ungefär vad spotpriset kan bli de kommande 12 månaderna', spEst:'En uppskattning från snittet de senaste 12 månaderna. Ingen prognos och inget löfte; spannet är den vanliga spridningen.', spNoHist:'Uppskattningen för 12 månader visas när ett helt års historik har laddats.', spSrc:'Källa: ENTSO-E Transparency Platform, område {z}, uppdaterad {d}.', spIntroSe:'Grossistpris (dagen före) från elbörsen, per kWh, utan moms, nätavgift och skatter. Välj elbil eller laddhybrid ovan för att få ditt riktiga elpris.',
  opTitle:'När är elen billig?', opNone:'Inga prisdata ännu. Den här delen fylls i när filen med elpriser publiceras.', opNoArea:'Prisdatan saknar elområde {a}. Välj ett annat område i steg 2.',
  opDays:'De närmaste dagarna', opDaysI:'Priserna för de närmaste dagarna kommer från elbörsen. Att ladda när det är billigast sparar pengar.', opWin:'billigast att ladda är kl. {a} till {b}, ca {p} per kWh. En full laddning (ca {k} kWh) kostar då ca {c}.',
  opMonths:'Ungefär vad elen kan kosta de kommande 12 månaderna', opEst:'En grov uppskattning: snittet för de senaste 12 månaderna, dragen mot den senaste månaden för de närmaste månaderna, räknad genom din tariff. Det är inget löfte. Strecket markerar uppskattningen; den inramade delen är ett intervall som ungefär 9 av 10 tidigare månader hamnade inom (bara 3 års historik, så det är grovt, och vintermånader kan ligga långt över). Från fjärde månaden visas bara intervallet.',
  opSel:'{a} per kWh inklusive moms (vanligtvis {l} till {h}).', opSpot:'Om börspriset är', opPerKwh:'Du betalar per kWh', opPer100:'100 km kostar',
  opBreak:'Med bensin för {p} per liter är det billigare att köra på batteriet än på bensin så länge börspriset ligger under {s} per kWh.', opSrc:'Börspriser från {s}, område {a}, uppdaterad {d}.',
  mcYour:'din {m}', mcYourCar:'din bil',
  mcSum_nocar:'Börja med att välja din bil. Det tar ungefär en minut, sedan kan vi säga om det är billigare att ladda eller tanka.', mcBtn_car:'Välj min bil',
  mcSum_needcar:'Din bil är nästan klar. Det som saknas: {x}.', mcBtn_fill:'Fyll i det som saknas', mcSum_needelec:'Din bil är angiven. En sak saknas: vad du betalar för el hemma.', mcBtn_elec:'Ange elpris',
  mcSum_needpet:'Vi hittar inga bensinpriser nära dig än, så vi kan inte jämföra. Flytta kartan till ett ställe med stationer, eller tryck på Använd min plats på kartan.',
  mcSum_petrolOnly:'Din bensinbil kostar ca {p} per 100 km med priserna i närheten.',
  mcSum_e:'Just nu kostar det ca {e} per 100 km att köra {car} på el. På bensin kostar det ca {p}. Det är billigare att ladda så länge du betalar under {b} per kWh.',
  mcSum_p:'Just nu är bensin billigare: ca {p} per 100 km mot {e} på el. El vinner under {b} per kWh.',
  mcSum_s:'Just nu kostar el och bensin ungefär lika mycket för {car}: ca {e} per 100 km. Det är billigare att ladda under {b} per kWh.',
  mcSum_cold:'Siffrorna gäller vid {t} °C ute: när det är kallt räcker batteriet färre km.', mcSum_trust:'Baserat på bensinpriser vid de 5 närmaste stationerna och det laddpris som används i svaret.',
  mcProg:'Steg {n} av 4: {x}', mcProgX1:'välj din bil', mcProgX2:'ange ditt elpris', mcProgX3:'hämta bensinpriser nära dig',
  mcSt_done:'Klart', mcSt_todo:'Behöver uppgift', mcSt_wait:'Väntar', mcSt_ready:'Klart', mcAdv:'Avancerade inställningar', mcAdvStd:'Allt är standard', mcAdvChg:'Du har ändrat: {x}', mcNmKm:'reslängd', mcNmEff:'laddverkningsgrad', mcNmCard:'kortavgift',
  noonIn:'Priserna här kan bara höjas klockan 12.00. Nästa möjliga höjning om {t}: att tanka före är oftast billigare än strax efter.', noonPast:'Priserna här kan höjas klockan 12.00 i dag. Att tanka före klockan 12 är oftast billigare än strax efter.',
  mcApp:'Appinställningar', trdLine:'Oftast billigast: {x}', trd_night:'natt', trd_morning:'förmiddag', trd_afternoon:'eftermiddag', trd_evening:'kväll', stMore:'Mer', stMoreS:'Bränslekostnad för din bil, service i närheten, värt omvägen, källor och ålder', mcDet:'Detaljer', mcDetS:'Temperatur, reskostnad, priser i närheten, eltariff, avancerade inställningar', mcAppS:'Språk, utseende, valuta, navigeringsapp, adressförslag',
  mcBev:'{m} går bara på el eller vätgas, så det finns ingen bensin att jämföra med. Den här fliken är till för laddhybrider.', mcSt_assumed:'Antaget',
  mcPayPub:'Du betalar {u} per kWh vid den publika laddaren.', mcPayAssume:'Vi utgår från {u} per kWh (typiskt pris för publik snabbladdning). Ange ditt eget pris i steg 2 för ett exakt svar.', mcPayFc:'Uppskattning från tidigare år: {u} per kWh. Det verkliga priset kan bli högre eller lägre.',
  opWhy:'Priserna är börspriset för varje timme plus elnätsavgift, skatt och moms enligt tariffen i steg 2, så de kan skilja sig mycket från det enda pris du angav.',
  opYouLess:'Ditt eget pris är {u} per kWh. De billigaste timmarna ovan är ungefär {d} per kWh billigare än så.', opYouMore:'Ditt eget pris är {u} per kWh. De billigaste timmarna ovan är ungefär {d} per kWh dyrare än så.',
  opAbove:'Även under de billigaste timmarna kostar laddning mer än break-even-priset {b} per kWh, så bensin är billigare dessa timmar.',
  opEstWhy:'Beräknat från börspriset och tariffen i steg 2, så siffrorna kan skilja sig från det pris du angav.'
});
for (const l of Object.keys(TMP_PRIV)) I18N[l].ha_weather = TMP_PRIV[l];
for (const l of ['en', 'sv']) I18N[l].ha_formula = I18N[l].tfFormula;

// I18N-ES-AUTO-BEGIN (tools/i18n_apply.js)
Object.assign(I18N.es, {
 "rtShBtn": "Compartir este plan",
 "rtShLine": "El enlace contiene los lugares de salida y llegada con sus coordenadas (si sales de casa, eso incluye dónde vives) y los supuestos de este plan: combustible, batería, reserva, velocidad, valor del tiempo y un precio de carga pública. No contiene tu perfil de coche ni tu tarifa eléctrica doméstica. No se guarda nada en un servidor.",
 "rtShCopied": "Enlace copiado",
 "rtShManual": "Copia el enlace del campo de abajo",
 "rtShFail": "Este plan no se puede convertir en un enlace.",
 "rtShText": "Plan de combustible {a} → {b}",
 "rtShOpened": "Plan abierto desde un enlace compartido. La salida, el destino y los supuestos vienen del enlace; para el resto se usan tu propio perfil de coche y tus precios.",
 "rtShAc": "Precio de carga pública AC del enlace: {p} {c} por kWh.",
 "rtShBad": "Este enlace de plan está dañado o incompleto, por eso no se abrió. Pide un enlace nuevo o introduce la ruta tú mismo.",
 "rtShVer": "Este enlace de plan usa el formato {v}, que esta versión de la página no conoce. Recarga la página para actualizarla o introduce la ruta tú mismo.",
 "rtShNote": "Un enlace de plan compartido contiene los lugares de salida y llegada con sus coordenadas y los supuestos del plan; no se guarda nada en un servidor.",
 "typeQ": "¿Qué mueve tu coche?",
 "typeIce": "Gasolina o diésel",
 "typeIceD": "Precios de combustible, viaje y ruta",
 "typeHev": "Híbrido (sin enchufe)",
 "typeHevD": "Se carga solo: precios de combustible, viaje y ruta",
 "typePhev": "Híbrido enchufable",
 "typePhevD": "Combustible y electricidad: ¿qué es más barato hoy?",
 "typeEv": "Eléctrico",
 "typeEvD": "Carga: dónde, cuándo y cuánto cuesta",
 "carHev": "Híbrido (sin enchufe)",
 "mcGoCharge": "La carga, el precio de la electricidad y los resultados están en la pestaña Carga",
 "mcSum_hev": "Un híbrido sin enchufe se carga mientras conduces, así que no hay nada que cargar ni comparar. Precios de combustible, Viaje y Ruta funcionan para tu coche. Para híbridos enchufables y coches eléctricos elige ese tipo en Mi coche.",
 "tabCharge": "Carga",
 "chIntro": "¿Dónde cargar hoy: en casa, por el camino o seguir con gasolina?",
 "chSetup": "Configura tu coche en Mi coche",
 "chDay": "Tu día",
 "chToDay": "El nivel de batería, las distancias y las cargas por semana están en la pestaña Carga",
 "wtcTitle": "Tus ajustes de Dónde cargar",
 "wtcBody": "¿Dónde cargar hoy? ahora forma parte de Mi coche. ¿Importar desde ahí tu coche, precios, registro de consumo y distancias? Nada sale de tu dispositivo.",
 "wtcImport": "Importar",
 "wtcSkip": "Ahora no",
 "wtcDone": "Importado. Revisa abajo tu coche y tus precios.",
 "vehProfiles": "Perfiles típicos (sin modelo)",
 "evTom": "Distancia de mañana (km)",
 "evTrip": "Viaje de ida y vuelta con una parada de carga (km)",
 "mcTripH": "Opcional. Muestra si el viaje funciona con una sola parada.",
 "evStop": "Parada de carga (horas)",
 "xtTom": "Mañana",
 "xtTomEnough": "{km} km necesitan unos {need} kWh de la batería; contiene {have} kWh: suficiente, no hay que cargar.",
 "xtTomLong": "{km} km es más que una batería ({range} km en eléctrico). Carga por el camino o haz el resto con gasolina.",
 "xtTomCharge": "{km} km necesitan unos {need} kWh de la batería; contiene {have} kWh. Carga unos {short} kWh ({h} h, {cost}).",
 "xtTrip": "Viaje de ida y vuelta con una parada de carga",
 "xtTripBatt": "La batería cubre ahora unos {km} km.",
 "xtTripAc": "Con una parada de {h} h a {kw} kW puedes conducir unos {km} km en eléctrico.",
 "xtTripDc": "Con una parada de carga rápida de {h} h a unos {kw} kW puedes conducir unos {km} km en eléctrico.",
 "xtTripYes": "El viaje de {km} km se hace por completo en eléctrico.",
 "xtTripNoBev": "Faltan unos {km} km: aproximadamente {kwh} kWh más, así que planifica una segunda parada.",
 "xtTripNoPhev": "Faltan unos {km} km: se hacen con gasolina, unos {l} L ({cost}).",
 "evWk": "Cargas por semana",
 "mcWkH": "Se usa para la estimación anual. Vacío significa 5 (coche eléctrico: 2).",
 "mcYear": "Al año: {w} cargas por semana (unas {n} cargas, medio año con valores de verano y medio con valores de invierno) ahorran unos {s} frente a la gasolina.",
 "xtSpeed": "¿Con qué rapidez puedes cargar?",
 "xtSource": "Fuente",
 "xtFull": "Carga completa",
 "xtKmH": "Añadido por hora",
 "xtLimit": "Limitado por el cargador AC de tu coche: {k} kW.",
 "xtNoLimit": "La potencia de carga AC de tu coche no está indicada (el campo en Ajustes avanzados), así que se muestra la potencia de cada fuente tal cual.",
 "xtDc": "Carga rápida del 10 al 80 %",
 "xtAvg": "Potencia media",
 "xtMin": "Tiempo",
 "xtDcNote": "El pico de tu coche es de {p} kW. La media entre el 10 y el 80 % es aproximadamente dos tercios de la menor potencia entre el coche y la estación: una estimación aproximada.",
 "xtPub": "Precios de carga pública en Suecia",
 "xtPubLine": "Tarifas de los grandes operadores por kWh: AC {ac}, carga rápida (DC) {dc} kr, comprobadas {d}. Sin precio por estación.",
 "xtLog": "Registro de consumo",
 "xtLogH": "Introduce lo que entregó el enchufe (o la wallbox) y los kilómetros que condujiste en eléctrico tras esa carga. Con unas pocas entradas obtienes tu consumo real.",
 "xtLogKwh": "kWh en el enchufe",
 "xtLogKm": "km en eléctrico",
 "xtLogAdd": "Añadir al registro",
 "xtDel": "Eliminar",
 "xtSummer": "Verano",
 "xtWinter": "Invierno",
 "xtLogRes": "Medido: verano {s}, invierno {w} kWh por 100 km (se necesitan al menos 20 km por estación).",
 "xtLogUse": "Usar el valor de {s} ({v} kWh/100 km)",
 "kmFind": "Encontrar mi municipio (zona de precio, impuesto, tarifa de red)",
 "kmGrid": "tarifa de red {g} öre/kWh",
 "kmTax": "impuesto energético reducido",
 "kmAttr": "Límites: SCB (CC0). Zonas de precio y zona de impuesto energético: Boio El, boio.se/el (CC BY 4.0). Tarifas de red: Energimarknadsinspektionen (Ei), operador por municipio: Boio El (CC BY 4.0). Solo se guarda el municipio, nunca tu posición.",
 "kmNone": "No se encontró ningún municipio sueco en tu posición.",
 "kmErr": "No se pudo buscar tu municipio.",
 "kmWait": "Buscando tu posición…",
 "kmDenied": "No se compartió tu posición.",
 "factoryReset": "Restablecer todo a los ajustes de fábrica",
 "factoryConfirm": "Toca de nuevo para borrar todo lo guardado en este dispositivo",
 "factoryHint": "Borra tu coche, precios, favoritos, idioma, apariencia y todos los demás ajustes guardados en este dispositivo. No se guarda nada en un servidor.",
 "mcSum_trustRef": "Precio de la gasolina: media nacional de Suecia (boletín petrolero semanal de la UE, semana del {d}){tax}. Es una estimación, porque los precios de las gasolineras cercanas no están actualizados.",
 "mcRefTax": ", más la subida del impuesto de la gasolina de {a} por litro desde entonces",
 "evSoc": "Nivel de batería actual (%)",
 "mcSocH": "Opcional. Vacío significa que la batería está al mínimo, así que se cuenta una carga completa.",
 "evHold": "Nivel del modo híbrido (%)",
 "mcHoldH": "El nivel en el que un híbrido enchufable arranca el motor y deja de rodar solo con la batería (coche eléctrico: la reserva que guardas). Vacío significa 10.",
 "mcVerF": "La batería ya está (casi) llena: no hay nada que valga la pena cargar.",
 "mcSum_f": "Tu batería está al {s} %, casi llena, así que apenas hay nada que cargar para {car}. Enchufar ahora aportaría muy poco.",
 "mcCharge": "Una carga {from}: unos {kwh} kWh, {km} km en eléctrico, {cost} por cargar, unos {saved} ahorrados frente a la gasolina{time}.",
 "mcFromSoc": "desde el {s} %",
 "mcFromEmpty": "del nivel mínimo al máximo",
 "mcChargeTime": ", unas {h} h a {kw} kW",
 "vehTank": "Depósito de {l} L para la versión habitual, según el fabricante ({s}). Otras versiones pueden diferir.",
 "vehTankR": "Depósito de {l} L para la versión habitual, según el fabricante ({s}). Las versiones van de {a} a {b} L.",
 "mcVerC": "Muy igualado: cargar y repostar cuestan casi lo mismo una vez contado el esfuerzo de enchufar.",
 "mcSum_c": "Muy igualado para {car}: unos {e} por 100 km en eléctrico y {p} con gasolina. La ganancia es demasiado pequeña para estar seguro, porque los precios y el consumo son estimaciones. Cargar compensa claramente por debajo de unos {w} por kWh (punto de equilibrio {b}).",
 "carEv": "Coche eléctrico",
 "carConsEv": "Consumo de gasolina de un coche de gasolina comparable (litros por 100 km)",
 "mcConsHEv": "¿Qué coche de gasolina conducirías en su lugar? Ejemplo: 7 significa que consume 7 litros de gasolina por 100 km.",
 "vehEv": "Coches eléctricos (datos del fabricante)",
 "mcEvNote": "El lado de la gasolina es un coche de gasolina comparable con el consumo que has introducido. La planificación de rutas para coches eléctricos aún no está disponible.",
 "evLoss": "Factor de pérdida de carga (1,15 = 15 % de pérdida)",
 "carPetrol": "Gasolina",
 "no95": "No hay precio de gasolina 95 notificado para esta estación",
 "no95Near": "Estación más cercana con precio de gasolina 95: {n}, a {d}, {p}",
 "gapLine": "Para {f} ({n} estaciones), las fuentes {o} y {p} difieren en una mediana de {x}",
 "gapP95": "gasolina 95",
 "gapDiesel": "diésel",
 "deVerified": "Alemania: fuente no oficial, contrastada con el feed oficial: {p} % de {n} comprobaciones dentro de 1 céntimo (últimos {d} días). La fuente sigue siendo de grado C.",
 "staleCty": "Los precios de {c} se actualizaron por última vez {d} (fuente no disponible temporalmente)",
 "rtFuelNow": "Combustible en el depósito al salir",
 "rtBattNow": "Batería al salir",
 "rtReserve": "Mantener en reserva",
 "rtAndKwh": " y {k} kWh de electricidad",
 "rtBest": "La mejor parada de la ruta ahorra unos {s} tras el desvío.",
 "rtNoBest": "Ninguna parada con precio ahorra más de {s} tras el desvío.",
 "rtNetSave": "ahorra unos {s} tras el desvío",
 "rtNetCost": "cuesta unos {s} más tras el desvío",
 "rtNetNone": "sin ahorro tras el desvío",
 "rtCheaper": "{d}/L por debajo de la mediana cercana",
 "rtSame": "en torno a la mediana cercana",
 "rtBelow": "Debajo de la línea: antigüedad desconocida o sin verificar. Nunca se consideran la mejor opción.",
 "rtWhyPs": "sin verificar: precio sin cambios durante 2 o más días",
 "rtWhySus": "sin verificar: muy por debajo de otros precios de la zona",
 "rtWhyCty": "sin verificar: los datos de este país no están actualizados",
 "rtStaleCty": "Precios no actualizados: {c}.",
 "rtNoCar": "Se usa el consumo por defecto ({c} L/100 km). Rellena Mi coche para un plan adaptado a tu coche.",
 "rtAbout": "unos",
 "rtCostHead": "Total del viaje: unos {c}.",
 "rtCostHeadU": "Total del viaje: unos {c}, sin contar las tarifas marcadas como desconocidas más abajo.",
 "rtCostNoFuel": "Coste del viaje: no hay precios de surtidor cerca de esta ruta, así que no se puede valorar el combustible. Las tarifas se indican más abajo.",
 "rtCostFuel": "combustible unos {c}",
 "rtCostElec": "electricidad unos {c}",
 "rtCostFares": "travesías y peajes unos {c} (consulta al operador)",
 "rtCostNote": "El combustible es la gasolina que consume el viaje, valorada al precio por litro que paga el plan de arriba (o a la mediana de la ruta si no hace falta parar). La electricidad usa tu precio de Mi coche.",
 "rtFareItem": "{n}: {p}{e}, {b}. La tarifa es una cifra introducida a mano: consulta al operador (vista {d}).",
 "rtFareUnk": "{n}: tarifa desconocida, consulta al operador.",
 "rtFareOld": "{n}: la última tarifa que vimos ({d}) tiene más de 90 días y no se cuenta. Consulta al operador.",
 "rtFareUnkGen": "Tarifa de peaje o ferri desconocida, consulta al operador.",
 "rtFareOsrm": "El enrutador alternativo no indica ferris ni peajes. Si el viaje los tiene, consulta al operador.",
 "rtFareNone": "El enrutador no encontró ferri ni peaje en esta ruta.",
 "rtFaresAll": "Todas las travesías y peajes",
 "rtFaresH": "Travesías y peajes",
 "rtFaresIntro": "Tarifas leídas a mano en las páginas de los operadores. Pueden estar desactualizadas: consulta siempre al operador. Las entradas vistas por última vez hace más de 90 días aparecen en gris y nunca se usan en un coste.",
 "rtFaresNoTrip": "Sin tarifa de viaje leída",
 "rtFaresSeen": "Vista {d}",
 "rtFaresOld": "de hace más de 90 días, no se usa",
 "rtFaresSrc": "Página del operador",
 "rtFaresCond": "Condiciones",
 "rtFaresChk": "consulta al operador",
 "rtFaresLoading": "Cargando la lista de tarifas...",
 "rtFaresFail": "No se pudo cargar la lista de tarifas.",
 "rtAltsH": "Comparar rutas",
 "rtMore": "Detalles",
 "rtMoreS": "Desglose de costes, otras estaciones, comparación de rutas, energía, carga, consejos, supuestos",
 "rtCostNoElec": "No se cuenta la electricidad: no hay precio definido en Mi coche.",
 "rtAltSkip": "Más barata y Equilibrada solo comparan rutas cuyas tarifas son todas conocidas.",
 "rtAltCheap": "Más barata",
 "rtAltBal": "Equilibrada",
 "rtAltFast": "Más rápida",
 "rtAltColPick": "Elegir",
 "rtAltColRoute": "Ruta",
 "rtAltColTime": "Tiempo",
 "rtAltColCost": "Coste",
 "rtAltName": "Ruta {n}",
 "rtAltPlan": "Ruta {n} (plan de arriba)",
 "rtAltFerry": "con ferri",
 "rtAltNoFerry": "sin ferri",
 "rtAltFaresUnk": "más tarifas desconocidas",
 "rtAltNone": "El enrutador no ofreció otra ruta para este viaje, así que no hay nada que comparar.",
 "rtAltNoBal": "Define un valor del tiempo en Supuestos para obtener una opción Equilibrada.",
 "rtAltNote": "Se supone que las paradas son las del plan; el tiempo las incluye. El coste omite las tarifas marcadas como desconocidas. No se muestran alternativas más de 60 minutos más lentas.",
 "rtAltNoteBal": "Equilibrada suma al coste el valor de tu tiempo ({v} por hora).",
 "rtAltDetail": "Detalles por ruta",
 "rtFuelDiesel": "diésel",
 "rtFuelPetrol": "gasolina",
 "rtTankH": "Consejo de frontera, de {a} a {b}:",
 "rtTankBefore": "{f} es unos {c} céntimos por litro más barato en {a}. Repostar allí antes de la frontera: hasta unos {l} L, unos {s} ahorrados, por ejemplo en {n} ({p}).",
 "rtTankAfter": "{f} es unos {c} céntimos por litro más barato en {b}. El plan para en {a}; podrías omitir esa parada y repostar en {b}: unos {l} L, unos {s} ahorrados, por ejemplo en {n} ({p}). La reserva se mantiene por el camino.",
 "rtTankPlanned": "El plan ya para allí.",
 "rtNoonHint": "Los precios en Alemania y Austria solo pueden subir a las 12:00 de cada día. Repostar antes del mediodía suele salir más barato que justo después.",
 "rtNoonRisen": "El precio puede haber subido a las 12:00.",
 "rtStripH": "Batería y combustible a lo largo del viaje",
 "rtStripBatt": "La batería se agota hacia el km {x}.",
 "rtStripBattAll": "La batería dura todo el viaje.",
 "rtStripLow": "El combustible está al mínimo, unos {l} L, hacia el km {k}.",
 "rtStripLowEnd": "Llegas con el mínimo de combustible, unos {l} L.",
 "rtStripFlat": "El nivel de combustible se mantiene en unos {l} L.",
 "rtStripFill": "Repostajes: {x}.",
 "rtStripNoFill": "No hay ningún repostaje previsto.",
 "rtStripMk": "{a} en el km {k}, unos {l} L",
 "rtStripLegFuel": "Combustible",
 "rtStripLegBatt": "Batería",
 "rtStripLegRes": "Reserva",
 "rtStripLegFill": "Repostaje",
 "rtNavH": "Envía el plan a tu app de navegación",
 "rtNavWazeBtn": "Waze: primera parada",
 "rtNavGoogle": "Google Maps: todas las paradas",
 "rtNavApple": "Apple Maps: todas las paradas",
 "rtNavCopy": "Copiar lista de paradas",
 "rtNavWazeNote": "Waze admite un solo destino cada vez, así que no puede mostrar las paradas posteriores a la primera. Tras cada repostaje, toca el siguiente tramo de abajo, o usa Google Maps o Apple Maps para todas las paradas en una sola ruta.",
 "rtNavMax": "Los enlaces de Google Maps y Apple Maps admiten como máximo {n} paradas, así que solo se muestran los tramos de Waze.",
 "rtNavLegs": "Tramos para Waze",
 "rtNavLeg": "Waze: {l}, {n}",
 "rtNavFinal": "Waze: destino, {n}",
 "rtNavDest": "Destino",
 "rtNavPriv": "Son enlaces normales. Esta página no envía nada; las coordenadas van a la app que elijas al tocar.",
 "rtNavCopied": "Lista de paradas copiada",
 "rtNavTxtH": "Paradas para repostar",
 "rtNavTxtLine": "{l}. {n}, {p}/L, unos {q} L",
 "rtNavTxtDest": "Destino: {n}",
 "rtBackup": "Si este surtidor es más caro, el siguiente está unos {k} km más adelante: {n}, {p}.",
 "rtDestChg": "Puedo cargar en el destino o en el hotel",
 "rtDestChgH": "Un supuesto, sin comprobar. Solo se usa para la vuelta: la batería vuelve a empezar llena. Solo para híbridos enchufables.",
 "rtAsmDest": "se supone carga en el destino",
 "rtBack": "A la vuelta, con carga en el destino (tu supuesto), la batería empieza llena: unos {k} km con electricidad, lo que ahorra unos {l} L de gasolina{e}. La carga en sí no se cuenta.",
 "rtBackE": " (unos {c} a la mediana de la ruta)",
 "rtAcH": "Carga por el camino:",
 "rtAcYes": "Una parada en un punto público de CA podría compensar. {m} minutos en un punto de {c} kW añaden unos {k} kWh, unos {d} km de batería, y ahorran unos {l} L de gasolina ({s}). La electricidad cuesta unos {e}, así que quedan unos {n} tras la parada ({x}, con tu tiempo).",
 "rtAcNo": "Cargar en un punto público de CA normalmente no compensa. {m} minutos en un punto de {c} kW añaden unos {k} kWh, unos {d} km de batería, y ahorran unos {l} L de gasolina ({s}). La electricidad cuesta unos {e}, y la parada cuesta unos {x} con tu tiempo, así que no queda nada.",
 "rtAcDear": "Cargar en un punto público de CA aquí no compensa: la electricidad de {m} minutos ({e}) cuesta más que la gasolina que sustituye ({s}). Por kilómetro, la electricidad solo gana si la CA pública cuesta menos de {b} por kWh.",
 "rtAcOwn": "Precio usado: {p} por kWh, tu propio ajuste en Mi coche.",
 "rtAcDef": "Precio usado: {p} por kWh, un supuesto (precio típico de CA pública en Suecia). Cámbialo en Mi coche, Ajustes avanzados.",
 "rtDep": "Repostar sobre las {d} en {c} suele costar menos: {f} ha estado un {p} % por debajo de su nivel habitual a esa hora (nuestros propios registros de precios, hora local). Se refiere a cuándo repostas, no a cuándo sales. El efecto es pequeño y las estaciones difieren.",
 "carChg": "Potencia de carga en ruta, kW",
 "mcChgH": "Solo se usa para el veredicto de carga pública en la pestaña Ruta. El Santa Fe híbrido enchufable admite 3,6 kW. Déjalo vacío si no lo sabes.",
 "carAcp": "Precio de carga pública en CA (por kWh, IVA incluido)",
 "mcAcpH": "Solo se usa para el veredicto de carga pública. En Suecia se supone 3,50 kr por kWh hasta que introduzcas el tuyo.",
 "rtBeyond": "Sin repostar, {n} surtidores quedan fuera de tu autonomía y no se muestran abajo (el plan de arriba aún puede usarlos tras una parada).",
 "rtPlanH": "Plan de combustible",
 "rtOther": "Otros surtidores baratos en la ruta",
 "rtPlan0": "No hace falta parar a repostar: el viaje consume unos {l} L de gasolina{e}.",
 "rtPlan1": "Una parada para repostar: unos {l} litros. Combustible que compras: unos {c}.",
 "rtPlanN": "{n} paradas para repostar: unos {l} litros en total. Combustible que compras: unos {c}.",
 "rtPlanArrive": "Llegas con unos {a} L (entre {lo} y {hi} L).",
 "rtPlanArriveOne": "Llegas con unos {a} L.",
 "rtPlan0E": "No hace falta parar a repostar: el viaje se hace con la batería (unos {k} kWh{c}).",
 "rtPlanTime0": "Unos {h} de conducción.",
 "rtFrNoneArea": "Ninguno de los {n} surtidores con precio cerca de la ruta tiene hora de precio.",
 "rtPlanNone": "No se encontró un plan seguro: tu combustible y tu reserva te llevan unos {r} km de los {d} km, y ningún surtidor con precio fiable encaja en medio. Añade combustible inicial, baja la reserva o revisa los surtidores de abajo.",
 "rtPlanTime": "Unos {h} con las paradas (cada parada se calcula en unos {m} min).",
 "rtPlanRelaxed": "El repostaje es menor de lo habitual porque es la única forma de llegar al destino.",
 "rtBuy": "Comprar unos {l} L, unos {c}",
 "rtTankLine": "Depósito: unos {a} L al llegar, unos {b} L tras repostar.",
 "rtWhyCheap": "Por qué aquí: unos {d} céntimos por litro por debajo de la mediana de la ruta ({m}).",
 "rtWhyNeed": "Por qué aquí: necesitas combustible en este punto, y este es el surtidor con mejor relación calidad-precio al alcance del tramo anterior.",
 "rtPlanLow": "Tu combustible inicial ({f} L) está por debajo de tu reserva ({r} L), así que ningún plan puede mantener la reserva. Añade combustible inicial o baja la reserva.",
 "rtPlanUndated": "Aviso: ningún surtidor con precio fechado encaja en este viaje, así que este plan se basa en un precio sin hora. Comprueba el precio en el surtidor.",
 "rtWhyAge": "sin verificar: precio de hace más de 2 días",
 "rtWhyUndated": "Por qué aquí: la mejor opción al alcance, pero su precio no tiene hora.",
 "rtUndated": "hora del precio desconocida, rango más amplio",
 "rtFrOne": "de unas {a} h",
 "rtFrRange": "de {a} a {b} h",
 "rtFrDated": "Los precios de este plan son {h}.",
 "rtFrArea": "Surtidores cerca de la ruta: {d} de {n} tienen hora de precio; {h}.",
 "rtFrUndated": "{u} de {n} paradas no tienen hora de precio, así que su rango es más amplio.",
 "rtFrUndatedArea": "{u} de {n} surtidores no tienen hora de precio.",
 "rtFrNone": "Ninguno de los precios de este plan tiene hora, así que el rango es amplio.",
 "rtEnBatt": "Batería: unos {k} km con electricidad ({kwh} kWh), vacía hacia el km {x}. Después, unos {l} L de gasolina.",
 "rtEnBattAll": "Batería: cubre los {k} km completos con electricidad (unos {kwh} kWh); queda un {b} % de carga al llegar.",
 "rtEnPetrol": "Gasolina: unos {l} L en {d} km (unos {c} L por 100 km en esta ruta).",
 "rtNoSegs": "Esta vez no hay velocidades por tramo (enrutador alternativo): la energía se calcula con un promedio para toda la ruta.",
 "hq_rtWhat": "¿Qué hace este plan?",
 "ha_rtWhat": "Parte del combustible y la batería que has indicado, recorre la ruta tramo a tramo y elige las paradas para repostar más económicas y menos numerosas que mantienen tu reserva en cada surtidor y en el destino.",
 "hq_rtRange": "¿Por qué un rango y no una sola cifra?",
 "ha_rtRange": "Los precios de los surtidores cambian y algunos no tienen hora. Cuanto más antiguo o incierto es un precio, más amplio es el rango. El consumo de energía también tiene un margen del 10 por ciento. Son estimaciones, por eso mostramos un rango.",
 "hq_rtMin": "¿Por qué no parar solo para unos pocos litros?",
 "ha_rtMin": "Parar cuesta tiempo. El plan solo para cuando es necesario o cuando ahorra dinero de verdad, y entonces compra al menos un tercio del depósito aproximadamente. Solo si un repostaje pequeño es la única forma de llegar al destino permite menos, y lo indica.",
 "rtHow": "Cómo se calcula este plan",
 "rtH1": "La energía se calcula por tramo de la ruta (a partir del servidor de rutas), usando la velocidad de cada tramo. Primero se usa la batería y luego la gasolina. Los ferris no consumen energía. No se incluyen las pendientes.",
 "rtH2": "El plan supone un {m} por ciento más de consumo de energía que la estimación, para que tu reserva aguante. El rango de llegada de arriba muestra la estimación con y sin este margen.",
 "rtH3": "Una parada compra al menos unos {l} L salvo que sea la única forma de llegar al destino. Cada parada cuenta como unos {m} minutos y {e} de molestia, por eso el plan prefiere menos paradas. Se planifican como máximo 3 paradas.",
 "rtH4": "Efecto de la velocidad: la parte del consumo de energía causada por la resistencia del aire crece con el cuadrado de la velocidad, y {v} km/h es la referencia. Es una regla práctica, no medida para tu coche. Los tramos lentos (con paradas y arranques) se cuentan como si se condujeran a 70 km/h, porque parar y arrancar también consume energía.",
 "rtH5": "Rango de precio: desde más o menos {a} céntimos por litro para un precio de hace unas horas, hasta más o menos {b} céntimos cuando el precio no tiene hora. Estos márgenes son estimaciones hasta que se midan cambios de precio reales. Los precios de más de 48 horas no se usan en el plan ni se consideran los mejores.",
 "rtSegH": "Tipo de carretera",
 "rtSegSpd": "Velocidad media",
 "rtSegShare": "Parte de la energía",
 "rtSegFast": "Vías rápidas (90 km/h o más)",
 "rtSegMid": "De 60 a 90 km/h",
 "rtSegSlow": "Menos de 60 km/h",
 "rtSegFerry": "Ferri",
 "rtAsmIntro": "Cámbialos para ver cómo reacciona el plan. Son tus propias elecciones o estimaciones y se quedan en tu navegador.",
 "rtAsmFuel": "Salir con un {f} % de combustible",
 "rtAsmBatt": "y un {b} % de batería",
 "rtAsmSpd": "autopistas a {s} km/h",
 "rtAsmSpdAuto": "velocidad según la ruta",
 "rtAsmVot": "tu tiempo {v}/h",
 "rtAsmVotNo": "tiempo sin contar",
 "rtSpeed": "Velocidad de crucero en autopista",
 "rtSpeedAuto": "Según la ruta",
 "rtSpeedH": "Más rápido consume más energía y ahorra tiempo. Es una estimación basada en una regla física práctica (la resistencia del aire crece con el cuadrado de la velocidad), no medida para tu coche. Solo cambia los tramos de autopista. Respeta los límites de velocidad locales: las cifras son solo para comparar.",
 "rtSpAuto": "Elige una velocidad para ver lo que ahorra o cuesta frente a las velocidades de la ruta.",
 "rtSpSlow": "A {s} km/h en tramos de autopista: unos {m} min más y unos {e} menos de coste de energía, es decir, unos {h} por hora de tiempo cedido (estimación).",
 "rtSpFast": "A {s} km/h en tramos de autopista: unos {m} min menos y unos {e} más de coste de energía, es decir, unos {h} por hora ahorrada (estimación).",
 "rtSpVotYes": "Valoras una hora en {v}, que es menos que eso, así que conducir más despacio compensa.",
 "rtSpVotNo": "Valoras una hora en {v}, que es más que eso, así que conducir más despacio no compensa.",
 "rtSpVotYesF": "Valoras una hora en {v}, que es más que eso, así que conducir más rápido compensa.",
 "rtSpVotNoF": "Valoras una hora en {v}, que es menos que eso, así que conducir más rápido no compensa.",
 "rtSpNone": "Esta ruta no tiene tramos de autopista, así que la velocidad no influye.",
 "rtSpNoSegs": "La simulación de velocidad necesita la ruta del servidor Valhalla, que esta vez no respondió.",
 "rtVot": "Cuánto vale una hora de tu tiempo",
 "rtVotOff": "Sin contar",
 "rtVotH": "Se usa al elegir paradas: una parada cuesta unos 10 minutos más el desvío. Déjalo en Sin contar si solo quieres el plan más barato.",
 "tfFixed": "Sin datos del precio spot solo se conoce la parte fija: {v} por kWh con IVA, además de (spot + costes variables) × IVA.",
 "tfFormula": "Precio de un kWh más = (spot + costes variables) × (1 + IVA) + (recargo − descuento + transporte + impuesto) × (1 + IVA). Las cuotas mensuales no forman parte; solo entran en la media con todo incluido.",
 "tfEnds": "El descuento y la cuota de comercializadora exenta terminan después de {d}: los meses posteriores de la previsión se calculan sin ellos.",
 "opPart": "Conocido en parte: {k} de {n} días de este mes ya tienen precio y se combinan con la estimación.",
 "opLoading": "Cargando precios…",
 "opMonthsNo": "sin datos pasados",
 "opDrive": "Conduciendo {d} km al día: unos {c} al mes en {m}.",
 "opYear": "Próximos 12 meses: unos {c} conduciendo {d} km al día (primero batería, luego gasolina).",
 "mxKm": "{k} km",
 "mxL": "{l} L",
 "mxH1": "La autonomía eléctrica se toma como el 75 % de la cifra oficial (WLTP) a 20 °C, el mismo supuesto que en el planificador de viajes. Los km eléctricos son el menor valor entre la longitud del viaje y la autonomía eléctrica a la temperatura exterior. El resto se recorre con el motor al consumo de mantenimiento de carga. El coste por 100 km es siempre la mezcla de ambos, nunca puramente eléctrico. La electricidad se cuenta en la toma de corriente, con la pérdida de carga incluida.",
 "mxH2": "Temperatura: respecto a eso, la autonomía eléctrica es de un 80 % a 0 °C y un 75 % a -10 °C (el motor ayuda a calentar el habitáculo y quema algo de gasolina mientras la batería aún se usa), y un 100 % a 20 °C. Por encima de 25 °C el aire acondicionado cuesta hasta un 18 % de la autonomía. Con la batería agotada, el consumo de gasolina es hasta un 20 % mayor con frío intenso.",
 "mxH3": "Incertidumbre: la curva es una estimación de ingeniería basada en pruebas de coches eléctricos e híbridos enchufables, no medida en tu coche. Cuenta con un ±5 % de autonomía con clima templado y un ±15 % por debajo de -10 °C. No se incluyen la velocidad, el estilo de conducción, el precalentamiento mientras está enchufado ni la calefacción de asientos. Precalentar con la red es el mayor ahorro en invierno.",
 "mxH4": "Día típico: si las distancias diarias varían y cargas cada noche, la proporción de km recorridos con batería es 1 − exp(−autonomía ÷ km al día). Para los meses siguientes, cada día de los últimos 5 años pasa por la curva y luego se promedian los días. Si no hay historial, se usa una sola temperatura para todos los meses.",
 "rtTemp": "Ajuste por temperatura: {t} °C ({s}). La autonomía eléctrica, los kWh y el consumo de gasolina siguen la misma curva que en Mi coche.",
 "tabTrip": "Viaje",
 "tabCar": "Mi coche",
 "segPrices": "Precios",
 "segBorder": "Viaje a la frontera",
 "moreFuels": "Más",
 "locateMe": "Usar mi ubicación",
 "zoomIn": "Acercar",
 "zoomOut": "Alejar",
 "cheapView": "La más barata a la vista",
 "lgBands": "Franjas de precio en el mapa",
 "startPromise": "Encuentra el combustible más barato cerca de ti.",
 "startNearby": "Cerca",
 "startSkip": "Omitir",
 "fullMethod": "Metodología completa",
 "noPriceRep": "Sin precio notificado",
 "vehSet": "Indica tu coche para estimar costes",
 "vehNoPrice": "No hay precio para tu combustible en esta estación.",
 "vehFuel": "100 km con combustible aquí: {v}",
 "vehElec": "100 km eléctricos: {v}",
 "vehMore": "Añade el consumo en Mi coche para estimar costes",
 "actReport": "Informar",
 "nbTitle": "Otras opciones cerca",
 "nbSame": "mismo precio",
 "facTitle": "Servicios cercanos",
 "facErr": "No se pudieron cargar los servicios: el servicio de datos del mapa va lento o está saturado.",
 "facRetry": "Reintentar",
 "facNone": "No se encontró nada en un radio de 200 m.",
 "fac_food": "Comida y bebida",
 "fac_shops": "Tiendas",
 "fac_toilets": "Aseos",
 "fk_cafe": "Cafetería",
 "fk_restaurant": "Restaurante",
 "fk_fast_food": "Comida rápida",
 "fk_convenience": "Tienda de conveniencia",
 "fk_supermarket": "Supermercado",
 "fk_kiosk": "Quiosco",
 "fk_toilets": "Aseos",
 "vehNone": "Sin coincidencias: borra la búsqueda",
 "vehPetrol": "Más vendidos en Europa: gasolina (incl. híbridos)",
 "vehDiesel": "Más vendidos en Europa: diésel",
 "vehPhev": "Más vendidos en Europa: híbrido enchufable",
 "vehHyundai": "Hyundai (todos los modelos)",
 "vehApprox": "Algunas cifras son aproximadas.",
 "mcSumAria": "Resumen",
 "mcS1": "Tu coche",
 "mcS1i": "Elige tu modelo y rellenamos los datos. Si tu coche no aparece, escribe tú los valores.",
 "mcS2": "Tu precio de la electricidad",
 "mcS2i": "Esta es la cifra que decide el resultado. La encuentras en tu factura.",
 "mcS3": "Resultado: ¿cargar o repostar?",
 "mcS3i": "Lo que cuestan 100 km con electricidad y con gasolina, y lo que cuesta un viaje.",
 "mcS3wait": "Esperando los pasos 1 y 2.",
 "mcS4i": "Planifica tu carga: las horas más baratas de los próximos días y una visión aproximada de 12 meses.",
 "mcTankH": "La mayoría de coches: de 40 a 60 litros. O toca una opción rápida:",
 "mcConsH": "Ejemplo: 7 significa que el coche usa 7 litros de gasolina para recorrer 100 km. En un híbrido enchufable, usa la cifra con la batería vacía.",
 "mcBattH": "El kWh es una unidad de energía, como los litros para el combustible. Los híbridos enchufables tienen unos 10 a 25 kWh.",
 "mcRangeH": "La cifra oficial. En el uso diario obtienes menos, y en invierno mucho menos; los resultados de abajo lo tienen en cuenta.",
 "mcElecH": "Búscalo en tu factura de la luz. En Suecia ronda entre 1,50 y 3,50 SEK por kWh con peajes de red e impuestos incluidos. ¿No lo sabes? Calcúlalo más abajo.",
 "mcEffH": "Por defecto: 87. Parte de la electricidad se pierde en forma de calor al cargar, así que 87 significa que se pierde alrededor de un 13 por ciento.",
 "vehFind": "Elige el modelo de tu coche",
 "vehSearch": "Escribe una marca o modelo, p. ej. Santa Fe",
 "vehCustom": "Mi coche no aparece",
 "vehExample": "Hemos rellenado los campos de abajo con las cifras oficiales del fabricante. Compruébalas con la documentación de tu coche; las cifras oficiales suelen ser algo mejores que la realidad.",
 "vehSrc": "Fuente: {s}.",
 "carType": "¿Con qué funciona tu coche?",
 "carNone": "Elige...",
 "carPhev": "Híbrido enchufable (recargable)",
 "carTank": "Capacidad del depósito (litros)",
 "carCons": "Consumo de gasolina (litros por 100 km)",
 "carBatt": "Capacidad de la batería (kWh)",
 "carRange": "Autonomía con la batería llena (km)",
 "carElec": "Tu precio de la electricidad en casa, por kWh con IVA, en",
 "carEff": "Eficiencia de carga (%)",
 "mcMissBatt": "capacidad de la batería",
 "mcMissRange": "autonomía con la batería llena",
 "mcMissCons": "consumo de gasolina",
 "mcMissElec": "tu precio de la electricidad (paso 2)",
 "mcMissPub": "un precio de carga pública",
 "mcMissFc": "precios previstos",
 "mcMissPet": "precios de gasolina cerca de ti",
 "evMode": "¿Dónde cargas?",
 "evHome": "En casa",
 "evPub": "En un cargador público",
 "evFc": "En casa, precio estimado",
 "evFcMonth": "¿Qué mes?",
 "evPricePub": "Precio en el cargador público (por kWh, {c})",
 "evDist": "Longitud del viaje para la comparación (km)",
 "mcDefKm": "Por defecto: 100 km",
 "mcDefDkm": "Por defecto: 40 km",
 "mcReset": "Restablecer",
 "mcHomeUse": "Se usa tu precio de casa del paso 2: {p} por kWh.",
 "mcHomeNone": "Introduce lo que pagas en casa en el campo de arriba para ver el resultado.",
 "evAssume": "Suponemos {p} por kWh, un precio típico de carga rápida pública en Suecia ({d}). Cámbialo por tu propio precio.",
 "evOld": "Esta referencia tiene más de 90 días.",
 "evNoRef": "No tenemos un precio típico para {c}. Introduce el tuyo.",
 "evFcNote": "Estimación para {m}: {p} por kWh con IVA. Basada en la media de los últimos 12 meses, así que puede desviarse entre un 40 y un 60 % aproximadamente.",
 "evFcNow": "El precio de mercado de hoy daría {p} por kWh.",
 "evNeeds": "Para ver el resultado, añade: {x}.",
 "mcVerE": "Cargar es más barato. En 100 km ahorras unos {s}.",
 "mcVerP": "Repostar es más barato ahora mismo. En 100 km la gasolina te ahorra unos {s}.",
 "mcVerS": "Cargar y repostar cuestan casi lo mismo.",
 "mcPer100": "por 100 km",
 "evElec": "Electricidad",
 "evPet": "Gasolina",
 "evAtT": "Estas cifras son para {t} °C en el exterior.",
 "mcTripLine": "Un viaje de {k} km cuesta unos {e} en tu coche (primero batería, luego gasolina), frente a {p} solo con gasolina.",
 "evTripMix": "La batería dura unos {k} km del viaje; el resto se hace con gasolina.",
 "evBreak": "Cargar sigue siendo más barato mientras pagues menos de {v} por kWh.",
 "mcYouPay": "Pagas {u} por kWh.",
 "evStTitle": "Precio de gasolina con el que comparamos",
 "evAvg": "Media de las 5 estaciones más cercanas: {p} por litro",
 "evStFrom": "Medido desde {w}. Mueve el mapa, o toca Usar mi ubicación en el mapa, para cambiarlo.",
 "evMyPos": "tu posición",
 "evMapC": "donde está centrado el mapa",
 "evSetAside": "Se omitieron {n} estación(es) más cercana(s) porque no se pudieron verificar sus precios.",
 "evNoSt": "No hay precios de gasolina cerca en {c}. Mueve el mapa o usa tu posición.",
 "evFew": "Solo se encontraron {n} estación(es) con precio cerca.",
 "evOwnNote": "Una estimación a partir de las cifras que has introducido y los precios de gasolina cercanos.",
 "mxTitle": "Clima: el frío acorta la conducción eléctrica",
 "mxIntro": "Con frío la batería dura menos km, así que una mayor parte del viaje se hace con gasolina.",
 "mxTemp": "¿Qué temperatura usamos?",
 "mxAuto": "Clima cerca de mí",
 "mxManual": "Escribo una temperatura",
 "mxTempIn": "Temperatura (°C)",
 "mxT": "Se usan {t} °C ({s}).",
 "mxSrc_forecast": "la previsión de hoy en tu posición",
 "mxSrc_normal": "lo típico de este mes en tu posición",
 "mxSrc_manual": "escrita por ti",
 "mxSrc_none": "desconocida",
 "mxNone": "Todavía no hay datos del clima, así que las cifras suponen un clima templado (unos 20 grados).",
 "mxNoneM": "Escribe una temperatura; si no, las cifras suponen un clima templado (unos 20 grados).",
 "mxPos": "Posición usada: {p} (redondeada a 0,1 grados).",
 "mxPosUpd": "Usar mi posición actual",
 "mxPrivShort": "Para obtener el clima enviamos tu posición, redondeada a 0,1 grados, al servicio meteorológico Open-Meteo. No se envía nada hasta que toques el botón.",
 "mxAllow": "Obtener el clima de hoy",
 "mxTripH": "¿Cuánto cuesta un viaje?",
 "mxTripI": "Los viajes cortos se hacen sobre todo con la batería. En los más largos, el motor de gasolina cubre el resto.",
 "mxTrip": "Viaje",
 "mxEl": "Con batería",
 "mxPet": "Gasolina usada",
 "mxCostT": "Coste",
 "mxCost100": "Coste de 100 km",
 "mxBand": "Para 100 km el coste probable es de {lo} a {hi}.",
 "mxDaily": "¿Cuánto conduces un día normal (km)?",
 "mxDay": "Con {d} km al día la batería cubre alrededor del {s} por ciento de tu conducción a {t} °C, y el combustible y la electricidad juntos cuestan unos {m} al mes.",
 "mxDay0": "Con {d} km al día la batería cubre alrededor del {s} por ciento de tu conducción, y el combustible y la electricidad juntos cuestan unos {m} al mes.",
 "mxNeed": "Para ver los costes del viaje, añade: {x}.",
 "mxHow": "Cómo se calcula (técnico)",
 "hq_kwh": "¿Qué es un kWh?",
 "ha_kwh": "Un kWh (kilovatio hora) es la unidad en que se vende la electricidad, como el litro de gasolina. Ejemplo: la batería de un Santa Fe tiene unos 14 kWh. A 2,50 SEK por kWh, una carga completa cuesta unos 35 SEK.",
 "hq_range": "¿Qué es la autonomía y qué es WLTP?",
 "ha_range": "La autonomía es la distancia que recorre el coche con la batería llena antes de que intervenga el motor de gasolina. WLTP es la prueba oficial detrás de la cifra; en la vida real suele ser algo peor. Ejemplo: Santa Fe híbrido enchufable, 54 km oficiales, unos 41 km en el uso diario.",
 "hq_price": "¿Dónde encuentro mi precio de la electricidad?",
 "ha_price": "En tu factura de la luz, o a través de tu compañía eléctrica. Usa el total por kWh con peaje de red, impuestos e IVA incluidos. Si solo conoces el precio de la electricidad en sí, abre \"Calcular mi precio real de la electricidad\" más abajo. Ejemplo: 2,50 SEK por kWh.",
 "hq_loss": "¿Qué es la eficiencia de carga?",
 "ha_loss": "Parte de la electricidad se pierde en forma de calor al cargar. Si compras 10 kWh de la red, con el 87 por ciento por defecto llegan unos 8,7 kWh a la batería.",
 "hq_break": "¿Qué es el precio de equilibrio?",
 "ha_break": "Es el precio de la electricidad al que cargar y repostar cuestan lo mismo por km. Por debajo, cargar es más barato. Ejemplo: un Santa Fe con gasolina a unos 16 SEK por litro llega al equilibrio a unos 5,4 SEK por kWh.",
 "hq_weather": "¿Qué datos se envían?",
 "hq_spot": "¿Qué es el precio de mercado (precio spot)?",
 "ha_spot": "El precio spot es el precio por hora en el mercado eléctrico, antes de peajes de red, impuestos e IVA. Los precios mostrados aquí añaden el peaje de red, los impuestos y el IVA de tu tarifa (la tarifa de ejemplo hasta que la cambies en el paso 2), así que pueden ser más altos que el precio que introdujiste.",
 "hq_area": "¿Qué es una zona de precios?",
 "ha_area": "Suecia tiene cuatro zonas de precios de electricidad, de SE1 (norte) a SE4 (sur). Tu factura de la luz indica la tuya.",
 "hq_95": "¿Qué es la gasolina 95?",
 "ha_95": "Gasolina normal de 95 octanos, el tipo más común. La comparación usa el precio de este tipo.",
 "hq_cold": "Cómo cambia el frío el coste",
 "hq_whatif": "¿Y si cambia el precio de la electricidad?",
 "hq_formula": "Mostrar la fórmula",
 "tfTitle": "Calcular mi precio real de la electricidad (opcional)",
 "tfIntro": "¿No sabes qué pagas por kWh? Rellena los importes de tu factura y lo calculamos. Las casillas contienen un ejemplo; cambia lo que difiera. Se guarda solo en este dispositivo.",
 "tfArea": "Tu zona de precios (SE1 a SE4)",
 "tfFieldsNote": "Los importes son por kWh y sin IVA salvo que se indique.",
 "tfVar": "Coste extra por kWh de tu compañía eléctrica",
 "tfMarkup": "Recargo de la compañía eléctrica por kWh",
 "tfDisc": "Tu descuento por kWh",
 "tfRetFee": "Cuota mensual de la compañía eléctrica (cuando no está exenta)",
 "tfDiscUntil": "Descuento válido hasta",
 "tfFeeUntil": "Cuota mensual exenta hasta",
 "tfTransfer": "Peaje de red por kWh (transporte de electricidad)",
 "tfTax": "Impuesto de energía por kWh",
 "tfGrid": "Cuota de red por mes",
 "tfVat": "IVA (%)",
 "tfKwh": "Electricidad usada por mes (kWh)",
 "tfReset": "Volver al ejemplo",
 "tfHead": "Tu próximo kWh cuesta ahora unos {v} con IVA.",
 "tfAll2": "Promediado en un mes con todas las cuotas fijas (a {k} kWh al mes) pagas unos {a} por kWh.",
 "tfUse": "Usar {v} como mi precio",
 "tfMarg": "Basado en un precio spot de {s} sin IVA ({w}).",
 "tfEx": "Estas casillas aún contienen la tarifa de ejemplo, así que este precio también es un ejemplo.",
 "tfSpotNext": "la media de los días publicados",
 "tfSpotMonth": "la media de {m}",
 "spTitle": "Precio spot de la electricidad en {c}",
 "spIntro": "Precio mayorista (día siguiente) del mercado eléctrico, por kWh. No incluye IVA, peajes de red ni impuestos, así que tu factura es más alta. El modelo de tarifa \"Calcular mi precio real\" solo cubre Suecia.",
 "spZone": "Zona de precios",
 "spNone": "Todavía no hay datos de precios para esta zona.",
 "spDay": "media de {a} por kWh.",
 "spCheap": "Las {n} horas más baratas: {a} a {b}, unos {p} por kWh.",
 "spMonths": "Aproximadamente cuál puede ser el precio spot en los próximos 12 meses",
 "spEst": "Una estimación a partir de la media de los últimos 12 meses. No es una previsión ni una promesa; el rango es la dispersión habitual.",
 "spNoHist": "La estimación a 12 meses aparece cuando se carga un año completo de historial.",
 "spSrc": "Fuente: ENTSO-E Transparency Platform, zona {z}, actualizado {d}.",
 "spIntroSe": "Precio mayorista (día siguiente) del mercado eléctrico, por kWh, sin IVA, peajes de red ni impuestos. Elige arriba un coche eléctrico o híbrido enchufable para convertirlo en tu precio real.",
 "opTitle": "¿Cuándo es barata la electricidad?",
 "opNone": "Todavía no hay datos de precios. Esta sección se rellena cuando se publica el archivo de precios de la electricidad.",
 "opNoArea": "Los datos de precios no tienen nada para la zona {a}. Elige otra zona en el paso 2.",
 "opDays": "Los próximos días",
 "opDaysI": "Los precios de los próximos días vienen del mercado eléctrico. Cargar en las horas más baratas ahorra dinero.",
 "opWin": "el momento más barato para cargar es de {a} a {b}, unos {p} por kWh. Una carga completa (unos {k} kWh) cuesta entonces unos {c}.",
 "opMonths": "Aproximadamente cuánto puede costar la electricidad en los próximos 12 meses",
 "opEst": "Una estimación aproximada: la media de los últimos 12 meses, acercada al último mes para los próximos meses, aplicada a tu tarifa. No es una promesa. La línea marca la estimación; la parte enmarcada es un rango en el que cayeron unos 9 de cada 10 meses pasados (solo 3 años de historial, así que es aproximado, y los meses de invierno pueden superarlo con mucho). A partir del cuarto mes solo se muestra el rango.",
 "opSel": "{a} por kWh con IVA (normalmente de {l} a {h}).",
 "opSpot": "Si el precio de mercado es",
 "opPerKwh": "Pagas por kWh",
 "opPer100": "100 km cuestan",
 "opBreak": "Con la gasolina a {p} por litro, conducir con batería es más barato que con gasolina mientras el precio de mercado se mantenga por debajo de {s} por kWh.",
 "opSrc": "Precios de mercado de {s}, zona {a}, actualizado {d}.",
 "mcYour": "tu {m}",
 "mcYourCar": "tu coche",
 "mcSum_nocar": "Empieza eligiendo tu coche. Lleva alrededor de un minuto, y después podemos decirte si es más barato cargar o repostar.",
 "mcBtn_car": "Elegir mi coche",
 "mcSum_needcar": "Tu coche está casi listo. Todavía falta: {x}.",
 "mcBtn_fill": "Rellenar lo que falta",
 "mcSum_needelec": "Tu coche está listo. Falta una cosa: lo que pagas por la electricidad en casa.",
 "mcBtn_elec": "Introducir precio de la electricidad",
 "mcSum_needpet": "Todavía no vemos precios de gasolina cerca de ti, así que no podemos comparar. Mueve el mapa a un lugar con estaciones, o toca Usar mi ubicación en el mapa.",
 "mcSum_petrolOnly": "Tu coche de gasolina cuesta unos {p} por 100 km a los precios cercanos.",
 "mcSum_e": "Ahora mismo, conducir {car} con electricidad cuesta unos {e} por 100 km. Con gasolina cuesta unos {p}. Cargar es más barato mientras pagues menos de {b} por kWh.",
 "mcSum_p": "Ahora mismo, la gasolina es más barata: unos {p} por 100 km frente a {e} con electricidad. La electricidad ganaría por debajo de {b} por kWh.",
 "mcSum_s": "Ahora mismo, la electricidad y la gasolina cuestan casi lo mismo para {car}: unos {e} por 100 km. Cargar es más barato por debajo de {b} por kWh.",
 "mcSum_cold": "Estas cifras son para {t} °C en el exterior: con frío la batería cubre menos km.",
 "mcSum_trust": "Basado en los precios de gasolina de las 5 estaciones más cercanas y el precio de carga usado en esta respuesta.",
 "mcProg": "Paso {n} de 4: {x}",
 "mcProgX1": "elige tu coche",
 "mcProgX2": "introduce tu precio de la electricidad",
 "mcProgX3": "consigue los precios de gasolina cerca de ti",
 "mcSt_done": "Hecho",
 "mcSt_todo": "Requiere datos",
 "mcSt_wait": "En espera",
 "mcSt_ready": "Listo",
 "mcAdv": "Ajustes avanzados",
 "mcAdvStd": "Todo está por defecto",
 "mcAdvChg": "Has cambiado: {x}",
 "mcNmKm": "longitud del viaje",
 "mcNmEff": "eficiencia de carga",
 "mcNmCard": "comisión de la tarjeta",
 "mcApp": "Ajustes de la app",
 "trdLine": "Normalmente más barato: {x}",
 "trd_night": "noche",
 "trd_morning": "mañana",
 "trd_afternoon": "tarde",
 "trd_evening": "atardecer",
 "stMore": "Más",
 "stMoreS": "Coste de combustible para tu coche, servicios, si compensa ir, fuentes y antigüedad",
 "mcDet": "Detalles",
 "mcDetS": "Temperatura, coste del viaje, precios cercanos, tarifa eléctrica, ajustes avanzados",
 "mcAppS": "Idioma, apariencia, moneda, app de navegación, sugerencias de direcciones",
 "mcBev": "{m} funciona solo con electricidad o hidrógeno, así que no hay gasolina con la que comparar. Esta pestaña es para híbridos enchufables.",
 "mcSt_assumed": "Supuesto",
 "mcPayPub": "Pagas {u} por kWh en el cargador público.",
 "mcPayAssume": "Suponemos {u} por kWh (carga rápida pública típica). Introduce tu propio precio en el paso 2 para una respuesta precisa.",
 "mcPayFc": "Estimación a partir de años anteriores: {u} por kWh. El precio real puede ser más alto o más bajo.",
 "opWhy": "Estos precios son el precio de mercado de cada hora más el peaje de red, los impuestos y el IVA de la tarifa del paso 2, así que pueden diferir mucho del precio único que escribiste.",
 "opYouLess": "Tu propio precio es {u} por kWh. Las horas más baratas de arriba cuestan unos {d} por kWh menos que eso.",
 "opYouMore": "Tu propio precio es {u} por kWh. Las horas más baratas de arriba cuestan unos {d} por kWh más que eso.",
 "opAbove": "Incluso en las horas más baratas, cargar cuesta más que el precio de equilibrio de {b} por kWh, así que en estas horas la gasolina es más barata.",
 "opEstWhy": "Calculado a partir del precio de mercado y la tarifa del paso 2, así que las cifras pueden diferir del precio que escribiste.",
 "ha_formula": "Precio de un kWh más = (spot + costes variables) × (1 + IVA) + (recargo − descuento + transporte + impuesto) × (1 + IVA). Las cuotas mensuales no forman parte; solo entran en la media con todo incluido.",
 "chgChip": "Puntos de carga (Tipo 2)",
 "chgZoom": "Acércate más a una ciudad para ver los puntos de carga.",
 "chgNoData": "Todavía no hay datos de puntos de carga para {c}.",
 "chgCap": "Se muestran los {n} puntos más cercanos al centro del mapa. Acércate para ver más.",
 "chgLoadFail": "No se pudieron cargar los puntos de carga. Inténtalo de nuevo más tarde.",
 "chgPost": "Punto de carga",
 "chgOp": "Operador",
 "chgOpUnk": "No indicado",
 "chgPower": "Potencia",
 "chgKwVal": "{k} kW",
 "chgKwNone": "no indicada",
 "chgKwLow": "hasta 7 kW",
 "chgKwMid": "de 8 a 22 kW",
 "chgKwHigh": "más de 22 kW",
 "chgPoints": "Puntos",
 "chgParking": "Aparcamiento",
 "chgCar": "Tu coche carga hasta {c} kW.",
 "chgCarFast": "Un punto más rápido no lo carga más rápido.",
 "chgParkYes": "Tarifa de aparcamiento: la fuente dice que hay.",
 "chgParkHint": "Tarifa de aparcamiento: el texto de la fuente sugiere que hay (sin verificar).",
 "chgParkNone": "Tarifa de aparcamiento: no indicada en la fuente.",
 "chgTagFree": "Gratis, según el texto de la fuente",
 "chgTagCard": "Hace falta tarjeta o app de carga",
 "chgTagNotice": "Avisa antes al operador",
 "chgTagPay": "Pago en el lugar",
 "chgTagTether": "Cable fijo al punto de carga",
 "chgTagH24": "Abierto 24/7, según la fuente",
 "chgListed": "Listado a fecha de {d}. Aquí no se muestra la disponibilidad en vivo (libre u ocupado, fuera de servicio).",
 "chgNote": "Nota de la fuente (sin verificar): “{n}”",
 "chgVer": "Última verificación en {y}.",
 "chgStale": "Estos datos son de hace {d} días y pueden estar desactualizados.",
 "chgPrFree": "Gratis. Lo dice el texto de la fuente; comprueba el cartel en el punto de carga.",
 "chgPrOwn": "Tu propio precio: {p} por kWh (de Mi coche). No se incluyen las tarifas de inicio ni de aparcamiento.",
 "chgPrList": "Precio de lista {f}unos {p} por kWh{s}. Consulta al operador. Visto {d}.",
 "chgPrStart": ", más {s} de tarifa de inicio",
 "chgPrNoStart": ", tarifa de inicio no publicada",
 "chgPrOld": "Visto por última vez {d}, hace más de 90 días: unos {p} por kWh. No se usa en la estimación. Consulta al operador.",
 "chgPrNone": "Precio no publicado.",
 "chgFrom": "desde ",
 "chgMemSub": "Con suscripción: unos {p} por kWh (no se usa en la estimación).",
 "chgMemReg": "Con registro o la app del operador: unos {p} por kWh (no se usa en la estimación).",
 "chgIdleU": "Tarifa de inactividad: {a} tras {m} min, por minuto o por sesión no indicado.",
 "chgIdleMin": "Tarifa de inactividad: {a} por minuto tras {m} min.",
 "chgIdleSes": "Tarifa de inactividad: {a} tras {m} min.",
 "chgTime": "Una batería llena ({k} kWh) tarda unos {h}.",
 "chgCostEst": "Coste estimado: unos {c}{x}.",
 "chgCostFree": "Coste estimado: gratis, según la fuente.",
 "chgCostNone": "Sin estimación de coste porque el precio no está publicado.",
 "chgCostOld": "Sin estimación de coste porque el precio de lista es demasiado antiguo.",
 "chgCostRange": "{a} a {b}",
 "chgCostStart": ", incluida la tarifa de inicio",
 "chgCostIdle": ", incluida la tarifa de inactividad",
 "chgNoBatt": "Indica la capacidad de tu batería en Mi coche para ver una estimación de coste.",
 "chgNoCarKw": "Indica la potencia de carga de tu coche en Mi coche para ver el tiempo de carga.",
 "chgNav": "Navegar",
 "chgDetails": "Detalles",
 "chgSrc": "Datos: {a}. Los precios no forman parte de estos datos: provienen de nuestra propia tabla fechada de precios de lista.",
 "acSet": "Sugerencias de direcciones de un servicio en línea",
 "acOn": "Activadas",
 "acOff": "Desactivadas",
 "acPriv": "Las sugerencias de lugares de tus propios datos funcionan sin ningún servicio. Para las direcciones, lo que escribes y tu posición en el mapa redondeada se envían a photon.komoot.io (datos de OpenStreetMap). Desactívalo para mantener todo en tu dispositivo.",
 "acCity": "Lugar",
 "acStation": "Estación",
 "acAddr": "Dirección",
 "acFoot": "Sugerencias de direcciones: photon.komoot.io, datos de OpenStreetMap. Desactívalas en Ajustes.",
 "rtShBusy": "Hay una búsqueda de ruta en curso. Abre el enlace de nuevo cuando termine.",
 "mcElecW": "Eso parece alto para euros. Si introdujiste coronas, cambia la moneda junto al campo.",
 "chgSumN": "Tu batería está vacía al llegar. {n} puntos de carga públicos Tipo 2 a menos de {r} km del destino{b}. La lista está en Detalles.",
 "chgSumN1": "Tu batería está vacía al llegar. Un punto de carga público Tipo 2 a menos de {r} km del destino{b}. Los detalles están en Detalles.",
 "chgSumNone": "Tu batería está vacía al llegar, y nuestros datos no tienen ningún punto de carga público Tipo 2 a menos de {r} km del destino. Comprueba que tu hotel o destino tenga carga.",
 "chgSumFree": ", marcado como gratis por su fuente",
 "chgSumCost": ", el más barato unos {c} por una carga completa (estimación)",
 "chgNearH": "Carga cerca del destino",
 "chgNearN": "{n} puntos de carga públicos Tipo 2 a menos de {r} km del destino.",
 "chgNearN1": "Un punto de carga público Tipo 2 a menos de {r} km del destino.",
 "chgNearNone": "Ningún punto de carga público Tipo 2 en nuestros datos a menos de {r} km del destino.",
 "chgNearSort": "Primero el más barato conocido, luego gratis, luego precio no publicado. Se muestran {m} de {n}.",
 "chgNearKw": "Potencia: {x}.",
 "chgNearKwN": "{g}: {n}",
 "chgNearKwU": "no indicada: {n}",
 "chgNearHotel": "¿Te quedas a dormir? Pregunta primero en el hotel por la carga. Una batería llena tarda unos {h} a {c} kW.",
 "chgNearHotel0": "¿Te quedas a dormir? Pregunta primero en el hotel por la carga.",
 "chgNearAway": "a {d} del destino",
 "chgShortFree": "gratis",
 "chgShortNone": "precio no publicado",
 "chgShortCost": "unos {c}",
 "chgShortOld": "precio demasiado antiguo",
 "chgDestN": "Has marcado carga en el destino. En nuestros datos también hay {n} puntos de carga públicos Tipo 2 a menos de {r} km, por si el hotel no tiene.",
 "chgDestN1": "Has marcado carga en el destino. En nuestros datos también hay un punto de carga público Tipo 2 a menos de {r} km, por si el hotel no tiene.",
 "chgDestN0": "Has marcado carga en el destino. No tenemos ningún punto de carga público Tipo 2 a menos de {r} km, así que comprueba que el destino realmente tenga carga.",
 "hq_chgWhat": "¿Qué muestra esto?",
 "ha_chgWhat": "Puntos de carga públicos Tipo 2 de NOBIL, el registro oficial, en Suecia y Noruega, y de ChargeFinder (usado con permiso) en Dinamarca y Alemania. Un punto puede estar fuera de servicio o haber sido retirado. Los precios no están en esos datos. Mostramos tu propio precio de Mi coche si lo has definido; si no, el precio de lista de CA publicado por el operador de nuestra propia tabla fechada, marcado como consulta al operador. Si no tenemos ninguno, indica precio no publicado. Gratis solo se muestra cuando el texto de la fuente dice gratis. El coste es una estimación para una batería llena a la potencia a la que carga tu coche.",
 "hq_chgWhat2": "¿Qué muestra esto?",
 "ha_chgWhat2": "Puntos de carga públicos Tipo 2 cerca del destino de NOBIL, el registro oficial, en Suecia y Noruega, y de ChargeFinder (usado con permiso) en Dinamarca y Alemania. Un punto puede estar fuera de servicio o haber sido retirado. Los precios no están en esos datos. Usamos tu propio precio de Mi coche si lo has definido; si no, el precio de lista de CA publicado por el operador de nuestra propia tabla fechada (consulta al operador). Si no tenemos ninguno, indica precio no publicado. Tu coche carga despacio, así que la velocidad de un punto no importa; importan el precio y las tarifas adicionales.",
 "mcIntro": "Cuéntanos sobre tu coche: elige tu modelo y rellenamos los datos.",
 "vehElec2": "Hyundai eléctrico",
 "mcTypeH": "Un híbrido enchufable funciona con gasolina y con una batería que cargas desde un enchufe. Los híbridos enchufables y los coches eléctricos se pueden comparar con la gasolina.",
 "mcSum_notphev": "La electricidad se puede comparar para híbridos enchufables y coches eléctricos. Elige uno de ellos en \"¿Con qué funciona tu coche?\" si es tu caso."
});
// I18N-ES-AUTO-END
// I18N-FR-AUTO-BEGIN (tools/i18n_apply.js)
Object.assign(I18N.fr, {
 "rtShBtn": "Partager ce plan",
 "rtShLine": "Le lien contient les lieux de départ et d’arrivée avec leurs coordonnées (si vous partez de chez vous, cela inclut où vous habitez) et les hypothèses de ce plan : carburant, batterie, réserve, vitesse, valeur du temps et un prix de recharge publique. Il ne contient ni votre profil de voiture ni votre tarif d’électricité à domicile. Rien n’est enregistré sur un serveur.",
 "rtShCopied": "Lien copié",
 "rtShManual": "Copiez le lien depuis le champ ci-dessous",
 "rtShFail": "Ce plan ne peut pas être mis dans un lien.",
 "rtShText": "Plan carburant {a} → {b}",
 "rtShOpened": "Plan ouvert depuis un lien partagé. Le départ, l’arrivée et les hypothèses viennent du lien ; votre propre profil de voiture et vos prix sont utilisés pour le reste.",
 "rtShAc": "Prix de la recharge publique AC du lien : {p} {c} par kWh.",
 "rtShBad": "Ce lien de plan est endommagé ou incomplet, il n’a donc pas été ouvert. Demandez un nouveau lien ou saisissez l’itinéraire vous-même.",
 "rtShVer": "Ce lien de plan utilise le format {v}, que cette version de la page ne connaît pas. Rechargez la page pour la mettre à jour, ou saisissez l’itinéraire vous-même.",
 "rtShNote": "Un lien de plan partagé contient les lieux de départ et d’arrivée avec leurs coordonnées et les hypothèses du plan ; rien n’est enregistré sur un serveur.",
 "typeQ": "Qu’est-ce qui fait avancer votre voiture ?",
 "typeIce": "Essence ou diesel",
 "typeIceD": "Prix du carburant, trajet et itinéraire",
 "typeHev": "Hybride (sans prise)",
 "typeHevD": "Se recharge seule : prix du carburant, trajet et itinéraire",
 "typePhev": "Hybride rechargeable",
 "typePhevD": "Carburant et électricité : qu’est-ce qui est moins cher aujourd’hui ?",
 "typeEv": "Électrique",
 "typeEvD": "Recharge : où, quand et combien ça coûte",
 "carHev": "Hybride (sans prise)",
 "mcGoCharge": "La recharge, le prix de l’électricité et les résultats se trouvent dans l’onglet Recharge",
 "mcSum_hev": "Un hybride sans prise se recharge en roulant : il n’y a donc rien à recharger ni à comparer. Prix du carburant, Trajet et Itinéraire fonctionnent pour votre voiture. Pour les hybrides rechargeables et les voitures électriques, choisissez ce type sous Ma voiture.",
 "tabCharge": "Recharge",
 "chIntro": "Où recharger aujourd’hui : à la maison, en route, ou rouler à l’essence ?",
 "chSetup": "Réglez votre voiture sous Ma voiture",
 "chDay": "Votre journée",
 "chToDay": "Niveau de batterie, distances et recharges par semaine se trouvent dans l’onglet Recharge",
 "wtcTitle": "Vos réglages Où recharger",
 "wtcBody": "Où recharger aujourd’hui ? fait désormais partie de Ma voiture. Importer d’ici votre voiture, vos prix, votre journal de consommation et vos distances ? Rien ne quitte votre appareil.",
 "wtcImport": "Importer",
 "wtcSkip": "Pas maintenant",
 "wtcDone": "Importé. Vérifiez votre voiture et vos prix ci-dessous.",
 "vehProfiles": "Profils types (sans modèle)",
 "evTom": "Distance demain (km)",
 "evTrip": "Aller-retour avec une recharge (km)",
 "mcTripH": "Facultatif. Indique si le trajet fonctionne avec un seul arrêt.",
 "evStop": "Arrêt de recharge (heures)",
 "xtTom": "Demain",
 "xtTomEnough": "{km} km demandent environ {need} kWh de la batterie ; elle en contient {have} kWh : suffisant, rien à recharger.",
 "xtTomLong": "{km} km dépassent une batterie ({range} km en électrique). Rechargez en route ou faites le reste à l’essence.",
 "xtTomCharge": "{km} km demandent environ {need} kWh de la batterie ; elle en contient {have} kWh. Rechargez environ {short} kWh ({h} h, {cost}).",
 "xtTrip": "Aller-retour avec une recharge",
 "xtTripBatt": "La batterie couvre maintenant environ {km} km.",
 "xtTripAc": "Avec un arrêt de {h} h à {kw} kW, vous pouvez rouler environ {km} km en électrique.",
 "xtTripDc": "Avec un arrêt de recharge rapide de {h} h à environ {kw} kW, vous pouvez rouler environ {km} km en électrique.",
 "xtTripYes": "Le trajet de {km} km se fait entièrement en électrique.",
 "xtTripNoBev": "Il manque environ {km} km : à peu près {kwh} kWh de plus, prévoyez donc un deuxième arrêt.",
 "xtTripNoPhev": "Il manque environ {km} km : ils se font à l’essence, environ {l} L ({cost}).",
 "evWk": "Recharges par semaine",
 "mcWkH": "Sert à l’estimation annuelle. Vide signifie 5 (voiture électrique : 2).",
 "mcYear": "Par an : {w} recharges par semaine (environ {n} recharges, la moitié de l’année aux valeurs d’été et l’autre moitié à celles d’hiver) font économiser environ {s} par rapport à l’essence.",
 "xtSpeed": "À quelle vitesse pouvez-vous recharger ?",
 "xtSource": "Source",
 "xtFull": "Recharge complète",
 "xtKmH": "Ajouté par heure",
 "xtLimit": "Limité par le chargeur AC de votre voiture : {k} kW.",
 "xtNoLimit": "La puissance de charge AC de votre voiture n’est pas renseignée (champ dans les réglages avancés) ; la puissance de chaque source est donc indiquée telle quelle.",
 "xtDc": "Charge rapide de 10 à 80 %",
 "xtAvg": "Puissance moyenne",
 "xtMin": "Durée",
 "xtDcNote": "Le pic de votre voiture est de {p} kW. La moyenne entre 10 et 80 % vaut environ les deux tiers de la puissance la plus faible entre la voiture et la borne : une estimation approximative.",
 "xtPub": "Prix de la recharge publique en Suède",
 "xtPubLine": "Tarifs des grands opérateurs par kWh : AC {ac}, charge rapide (DC) {dc} kr, vérifiés {d}. Pas de prix par station.",
 "xtLog": "Journal de consommation",
 "xtLogH": "Saisissez ce que la prise (ou la wallbox) a fourni et les kilomètres parcourus en électrique après cette recharge. Avec quelques entrées, vous obtenez votre consommation réelle.",
 "xtLogKwh": "kWh à la prise",
 "xtLogKm": "km en électrique",
 "xtLogAdd": "Ajouter au journal",
 "xtDel": "Supprimer",
 "xtSummer": "Été",
 "xtWinter": "Hiver",
 "xtLogRes": "Mesuré : été {s}, hiver {w} kWh pour 100 km (au moins 20 km par saison nécessaires).",
 "xtLogUse": "Utiliser la valeur {s} ({v} kWh/100 km)",
 "kmFind": "Trouver ma commune (zone de prix, taxe, frais de réseau)",
 "kmGrid": "frais de réseau {g} öre/kWh",
 "kmTax": "taxe énergétique réduite",
 "kmAttr": "Limites : SCB (CC0). Zones de prix et zone de taxe énergétique : Boio El, boio.se/el (CC BY 4.0). Frais de réseau : Energimarknadsinspektionen (Ei), opérateur par commune : Boio El (CC BY 4.0). Seule la commune est enregistrée, jamais votre position.",
 "kmNone": "Aucune commune suédoise trouvée à votre position.",
 "kmErr": "Impossible de rechercher votre commune.",
 "kmWait": "Recherche de votre position…",
 "kmDenied": "Votre position n’a pas été partagée.",
 "factoryReset": "Tout remettre aux réglages d’usine",
 "factoryConfirm": "Touchez encore pour supprimer tout ce qui est enregistré sur cet appareil",
 "factoryHint": "Supprime votre voiture, vos prix, vos favoris, la langue, l’apparence et tous les autres réglages enregistrés sur cet appareil. Rien n’est enregistré sur un serveur.",
 "mcSum_trustRef": "Prix de l’essence : moyenne nationale pour la Suède (bulletin pétrolier hebdomadaire de l’UE, semaine du {d}){tax}. C’est une estimation, car les prix des stations près de chez vous ne sont pas à jour.",
 "mcRefTax": ", plus la hausse de la taxe sur l’essence de {a} par litre depuis",
 "evSoc": "Niveau de batterie actuel (%)",
 "mcSocH": "Facultatif. Vide signifie que la batterie est au plus bas, donc une charge complète est comptée.",
 "evHold": "Niveau du mode hybride (%)",
 "mcHoldH": "Le niveau où un hybride rechargeable démarre le moteur et cesse de rouler uniquement sur la batterie (voiture électrique : la réserve que vous gardez). Vide signifie 10.",
 "mcVerF": "La batterie est déjà (presque) pleine : il n’y a rien qui vaille la peine d’être rechargé.",
 "mcSum_f": "Votre batterie est à {s} %, presque pleine, il n’y a donc presque rien à recharger pour {car}. Brancher maintenant apporterait très peu.",
 "mcCharge": "Une recharge {from} : environ {kwh} kWh, {km} km en électrique, {cost} pour recharger, environ {saved} économisés par rapport à l’essence{time}.",
 "mcFromSoc": "à partir de {s} %",
 "mcFromEmpty": "du niveau le plus bas au plein",
 "mcChargeTime": ", environ {h} h à {kw} kW",
 "vehTank": "Réservoir de {l} L pour la version courante, selon le constructeur ({s}). Les autres versions peuvent différer.",
 "vehTankR": "Réservoir de {l} L pour la version courante, selon le constructeur ({s}). Selon les versions, de {a} à {b} L.",
 "mcVerC": "Match serré : recharger et faire le plein coûtent presque autant une fois l’effort de brancher compté.",
 "mcSum_c": "Match serré pour {car} : environ {e} aux 100 km en électrique et {p} à l’essence. Le gain est trop faible pour être sûr, car les prix et la consommation sont des estimations. Recharger vaut clairement l’effort en dessous d’environ {w} par kWh (seuil de rentabilité {b}).",
 "carEv": "Voiture électrique",
 "carConsEv": "Consommation d’essence d’une voiture essence comparable (litres aux 100 km)",
 "mcConsHEv": "Quelle voiture essence conduiriez-vous à la place ? Exemple : 7 signifie 7 litres d’essence aux 100 km.",
 "vehEv": "Voitures électriques (données constructeur)",
 "mcEvNote": "Le côté essence est une voiture essence comparable avec la consommation que vous avez saisie. La planification d’itinéraire pour voitures électriques n’est pas encore disponible.",
 "evLoss": "Facteur de pertes de recharge (1.15 = 15 % de pertes)",
 "carPetrol": "Essence",
 "no95": "Aucun prix du SP95 signalé pour cette station",
 "no95Near": "Station la plus proche avec un prix du SP95 : {n}, à {d}, {p}",
 "gapLine": "Pour {f} ({n} stations), les sources {o} et {p} diffèrent d'une médiane de {x}",
 "gapP95": "SP95",
 "gapDiesel": "diesel",
 "deVerified": "Allemagne : source non officielle, comparée au flux officiel : {p} % de {n} contrôles à moins de 1 centime près (derniers {d} jours). La source reste de grade C.",
 "staleCty": "Les prix pour {c} ont été mis à jour pour la dernière fois {d} (source temporairement indisponible)",
 "rtFuelNow": "Carburant dans le réservoir au départ",
 "rtBattNow": "Batterie au départ",
 "rtReserve": "À garder en réserve",
 "rtAndKwh": " et {k} kWh d'électricité",
 "rtBest": "Le meilleur arrêt sur le trajet permet d'économiser environ {s} après le détour.",
 "rtNoBest": "Aucun arrêt avec prix ne permet d'économiser plus de {s} après le détour.",
 "rtNetSave": "permet d'économiser environ {s} après le détour",
 "rtNetCost": "coûte environ {s} de plus après le détour",
 "rtNetNone": "aucune économie après le détour",
 "rtCheaper": "{d}/L sous la médiane des environs",
 "rtSame": "proche de la médiane des environs",
 "rtBelow": "Sous la ligne : âge inconnu ou non vérifié. Ces stations ne sont jamais présentées comme les meilleures.",
 "rtWhyPs": "non vérifié : prix inchangé depuis 2 jours ou plus",
 "rtWhySus": "non vérifié : très inférieur aux autres prix ici",
 "rtWhyCty": "non vérifié : les données de ce pays ne sont pas à jour",
 "rtStaleCty": "Prix non à jour : {c}.",
 "rtNoCar": "Consommation par défaut utilisée ({c} L/100 km). Renseignez Ma voiture pour un plan adapté à votre voiture.",
 "rtAbout": "environ",
 "rtCostHead": "Total du trajet : environ {c}.",
 "rtCostHeadU": "Total du trajet : environ {c}, hors tarifs marqués comme inconnus ci-dessous.",
 "rtCostNoFuel": "Coût du trajet : aucun prix à la pompe près de cet itinéraire, le carburant ne peut donc pas être chiffré. Les tarifs sont listés ci-dessous.",
 "rtCostFuel": "carburant environ {c}",
 "rtCostElec": "électricité environ {c}",
 "rtCostFares": "traversées et péages environ {c} (à vérifier auprès de l'exploitant)",
 "rtCostNote": "Le carburant est l'essence consommée par le trajet, chiffrée au prix par litre payé dans le plan ci-dessus (ou à la médiane de l'itinéraire si aucun arrêt n'est nécessaire). L'électricité utilise votre prix saisi dans Ma voiture.",
 "rtFareItem": "{n} : {p}{e}, {b}. Ce tarif est saisi à la main : à vérifier auprès de l'exploitant (vu {d}).",
 "rtFareUnk": "{n} : tarif inconnu, à vérifier auprès de l'exploitant.",
 "rtFareOld": "{n} : le dernier tarif relevé ({d}) date de plus de 90 jours et n'est pas pris en compte. À vérifier auprès de l'exploitant.",
 "rtFareUnkGen": "Tarif de péage ou de ferry inconnu, à vérifier auprès de l'exploitant.",
 "rtFareOsrm": "Le calculateur de secours n'indique ni ferries ni péages. Si le trajet en comporte, vérifiez auprès de l'exploitant.",
 "rtFareNone": "Le calculateur n'a trouvé ni ferry ni péage sur cet itinéraire.",
 "rtFaresAll": "Toutes les traversées et tous les péages",
 "rtFaresH": "Traversées et péages",
 "rtFaresIntro": "Tarifs relevés à la main sur les pages des exploitants. Ils peuvent être périmés : vérifiez toujours auprès de l'exploitant. Les entrées vues pour la dernière fois il y a plus de 90 jours sont grisées et jamais utilisées dans un coût.",
 "rtFaresNoTrip": "Aucun tarif de trajet relevé",
 "rtFaresSeen": "Vu {d}",
 "rtFaresOld": "datant de plus de 90 jours, non utilisé",
 "rtFaresSrc": "Page de l'exploitant",
 "rtFaresCond": "Conditions",
 "rtFaresChk": "à vérifier auprès de l'exploitant",
 "rtFaresLoading": "Chargement de la liste des tarifs...",
 "rtFaresFail": "La liste des tarifs n'a pas pu être chargée.",
 "rtAltsH": "Comparer les itinéraires",
 "rtMore": "Détails",
 "rtMoreS": "Détail des coûts, autres stations, comparaison d'itinéraires, énergie, recharge, conseils, hypothèses",
 "rtCostNoElec": "L'électricité n'est pas comptée : aucun prix n'est défini dans Ma voiture.",
 "rtAltSkip": "Les options Le moins cher et Équilibré ne comparent que les itinéraires dont tous les tarifs sont connus.",
 "rtAltCheap": "Le moins cher",
 "rtAltBal": "Équilibré",
 "rtAltFast": "Le plus rapide",
 "rtAltColPick": "Choix",
 "rtAltColRoute": "Itinéraire",
 "rtAltColTime": "Durée",
 "rtAltColCost": "Coût",
 "rtAltName": "Itinéraire {n}",
 "rtAltPlan": "Itinéraire {n} (plan ci-dessus)",
 "rtAltFerry": "avec ferry",
 "rtAltNoFerry": "sans ferry",
 "rtAltFaresUnk": "plus tarifs inconnus",
 "rtAltNone": "Le calculateur n'a proposé aucun autre itinéraire pour ce trajet : il n'y a donc rien à comparer.",
 "rtAltNoBal": "Définissez une valeur du temps dans Hypothèses pour obtenir un choix Équilibré.",
 "rtAltNote": "Les arrêts sont supposés comme dans le plan ; la durée les inclut. Le coût exclut tout tarif marqué comme inconnu. Les alternatives plus lentes de plus de 60 minutes ne sont pas affichées.",
 "rtAltNoteBal": "L'option Équilibré ajoute votre valeur du temps ({v} par heure) au coût.",
 "rtAltDetail": "Détails par itinéraire",
 "rtFuelDiesel": "diesel",
 "rtFuelPetrol": "essence",
 "rtTankH": "Conseil frontière, de {a} à {b} :",
 "rtTankBefore": "Le {f} est environ {c} centimes par litre moins cher en {a}. Faites le plein là-bas avant la frontière : jusqu'à environ {l} L, environ {s} d'économie, par exemple à {n} ({p}).",
 "rtTankAfter": "Le {f} est environ {c} centimes par litre moins cher en {b}. Le plan s'arrête en {a} ; vous pourriez sauter cet arrêt et faire le plein en {b} : environ {l} L, environ {s} d'économie, par exemple à {n} ({p}). La réserve tient toujours en chemin.",
 "rtTankPlanned": "Le plan s'y arrête déjà.",
 "rtNoonHint": "En Allemagne et en Autriche, les prix ne peuvent augmenter qu'à 12 h 00 chaque jour. Faire le plein avant midi est généralement moins cher que juste après.",
 "rtNoonRisen": "Le prix a pu augmenter à 12 h 00.",
 "rtStripH": "Batterie et carburant pendant le trajet",
 "rtStripBatt": "La batterie est vide vers le km {x}.",
 "rtStripBattAll": "La batterie tient tout le trajet.",
 "rtStripLow": "Le niveau de carburant est le plus bas à environ {l} L, vers le km {k}.",
 "rtStripLowEnd": "Vous arrivez avec le moins de carburant, environ {l} L.",
 "rtStripFlat": "Le niveau de carburant reste à environ {l} L.",
 "rtStripFill": "Pleins : {x}.",
 "rtStripNoFill": "Aucun plein n'est prévu.",
 "rtStripMk": "{a} au km {k}, environ {l} L",
 "rtStripLegFuel": "Carburant",
 "rtStripLegBatt": "Batterie",
 "rtStripLegRes": "Réserve",
 "rtStripLegFill": "Plein",
 "rtNavH": "Envoyer le plan vers votre application de navigation",
 "rtNavWazeBtn": "Waze : premier arrêt",
 "rtNavGoogle": "Google Maps : tous les arrêts",
 "rtNavApple": "Apple Plans : tous les arrêts",
 "rtNavCopy": "Copier la liste des arrêts",
 "rtNavWazeNote": "Waze n'accepte qu'une destination à la fois et ne peut donc pas afficher les arrêts suivant le premier. Après chaque plein, touchez l'étape suivante ci-dessous, ou utilisez Google Maps ou Apple Plans pour tous les arrêts en un seul itinéraire.",
 "rtNavMax": "Les liens Google Maps et Apple Plans contiennent au plus {n} arrêts ; seules les étapes Waze sont donc affichées.",
 "rtNavLegs": "Étapes pour Waze",
 "rtNavLeg": "Waze : {l}, {n}",
 "rtNavFinal": "Waze : destination, {n}",
 "rtNavDest": "Destination",
 "rtNavPriv": "Ce sont de simples liens. Rien n'est envoyé depuis cette page ; les coordonnées sont transmises à l'application que vous choisissez lorsque vous touchez le lien.",
 "rtNavCopied": "Liste des arrêts copiée",
 "rtNavTxtH": "Arrêts carburant",
 "rtNavTxtLine": "{l}. {n}, {p}/L, environ {q} L",
 "rtNavTxtDest": "Destination : {n}",
 "rtBackup": "Si cette pompe est plus chère, la suivante se trouve à environ {k} km plus loin : {n}, {p}.",
 "rtDestChg": "Je peux recharger à destination ou à l'hôtel",
 "rtDestChgH": "Une hypothèse, non vérifiée. Utilisée uniquement pour le retour : la batterie repart alors pleine. Hybrides rechargeables uniquement.",
 "rtAsmDest": "recharge à destination supposée",
 "rtBack": "Au retour, avec une recharge à destination (votre hypothèse), la batterie repart pleine : environ {k} km sont parcourus à l'électricité, ce qui économise environ {l} L d'essence{e}. La recharge elle-même n'est pas comptée.",
 "rtBackE": " (environ {c} à la médiane de l'itinéraire)",
 "rtAcH": "Recharge en chemin :",
 "rtAcYes": "Un arrêt à une borne AC publique peut être rentable. {m} minutes sur une borne de {c} kW ajoutent environ {k} kWh, soit environ {d} km sur la batterie, et économisent environ {l} L d'essence ({s}). L'électricité coûte environ {e}, il reste donc environ {n} après l'arrêt ({x}, en tenant compte de votre temps).",
 "rtAcNo": "Recharger à une borne AC publique n'en vaut généralement pas la peine. {m} minutes sur une borne de {c} kW ajoutent environ {k} kWh, soit environ {d} km sur la batterie, et économisent environ {l} L d'essence ({s}). L'électricité coûte environ {e}, et l'arrêt coûte environ {x} en tenant compte de votre temps : il ne reste donc rien.",
 "rtAcDear": "Recharger à une borne AC publique n'est pas rentable ici : l'électricité pour {m} minutes ({e}) coûte plus cher que l'essence qu'elle remplace ({s}). Au kilomètre, l'électricité ne l'emporte que si l'AC public coûte moins de {b} par kWh.",
 "rtAcOwn": "Prix utilisé : {p} par kWh, votre propre réglage dans Ma voiture.",
 "rtAcDef": "Prix utilisé : {p} par kWh, une hypothèse (prix AC public typique en Suède). Modifiez-le dans Ma voiture, Réglages avancés.",
 "rtDep": "Faire le plein vers {d} en {c} coûte généralement moins cher : le {f} est alors environ {p} % sous son niveau habituel (nos propres relevés de prix, heure locale). Cela concerne le moment du plein, pas celui du départ. L'effet est faible et les stations diffèrent.",
 "carChg": "Puissance de charge en route, kW",
 "mcChgH": "Utilisé uniquement pour l'avis sur la recharge publique dans l'onglet Itinéraire. Le Santa Fe hybride rechargeable accepte 3.6 kW. Laissez vide en cas de doute.",
 "carAcp": "Prix de la recharge AC publique (par kWh, TVA incluse)",
 "mcAcpH": "Utilisé uniquement pour l'avis sur la recharge publique. En Suède, 3.50 kr par kWh est supposé tant que vous n'entrez pas votre propre prix.",
 "rtBeyond": "Sans refaire le plein, {n} pompes sont hors de votre autonomie et ne sont pas listées ci-dessous (le plan ci-dessus peut quand même les utiliser après un arrêt).",
 "rtPlanH": "Plan carburant",
 "rtOther": "Autres pompes bon marché le long de l'itinéraire",
 "rtPlan0": "Aucun arrêt carburant nécessaire : le trajet consomme environ {l} L d'essence{e}.",
 "rtPlan1": "Un arrêt carburant : environ {l} litres. Carburant acheté : environ {c}.",
 "rtPlanN": "{n} arrêts carburant : environ {l} litres au total. Carburant acheté : environ {c}.",
 "rtPlanArrive": "Vous arrivez avec environ {a} L (entre {lo} et {hi} L).",
 "rtPlanArriveOne": "Vous arrivez avec environ {a} L.",
 "rtPlan0E": "Aucun arrêt carburant nécessaire : le trajet se fait sur la batterie (environ {k} kWh{c}).",
 "rtPlanTime0": "Environ {h} de conduite.",
 "rtFrNoneArea": "Aucune des {n} pompes avec prix près de l'itinéraire n'a d'heure de relevé du prix.",
 "rtPlanNone": "Aucun plan sûr trouvé : votre carburant et votre réserve vous permettent de parcourir environ {r} km sur {d} km, et aucune pompe au prix fiable ne se trouve entre les deux. Ajoutez du carburant au départ, réduisez la réserve ou consultez les pompes ci-dessous.",
 "rtPlanTime": "Environ {h} arrêts compris (chaque arrêt compté pour environ {m} min).",
 "rtPlanRelaxed": "Le plein est plus petit que d'habitude, car c'est le seul moyen d'atteindre la destination.",
 "rtBuy": "Acheter environ {l} L, environ {c}",
 "rtTankLine": "Réservoir : environ {a} L à l'arrivée, environ {b} L après le plein.",
 "rtWhyCheap": "Pourquoi ici : environ {d} centimes par litre sous la médiane de l'itinéraire ({m}).",
 "rtWhyNeed": "Pourquoi ici : vous avez besoin de carburant à ce point, et c'est la pompe au meilleur rapport qualité-prix à portée du tronçon précédent.",
 "rtPlanLow": "Votre carburant au départ ({f} L) est inférieur à votre réserve ({r} L) : aucun plan ne peut donc conserver la réserve. Ajoutez du carburant au départ ou réduisez la réserve.",
 "rtPlanUndated": "Attention : aucune pompe avec un prix daté ne convient à ce trajet ; ce plan repose donc sur un prix sans horodatage. Vérifiez le prix à la pompe.",
 "rtWhyAge": "non vérifié : prix datant de plus de 2 jours",
 "rtWhyUndated": "Pourquoi ici : la meilleure option à portée, mais son prix n'a pas d'horodatage.",
 "rtUndated": "heure du prix inconnue, fourchette plus large",
 "rtFrOne": "datant d'environ {a} h",
 "rtFrRange": "datant de {a} à {b} h",
 "rtFrDated": "Les prix à la base de ce plan datent de {h}.",
 "rtFrArea": "Pompes près de l'itinéraire : {d} sur {n} ont une heure de relevé du prix ; {h}.",
 "rtFrUndated": "{u} arrêts sur {n} n'ont pas d'heure de relevé du prix, leur fourchette est donc plus large.",
 "rtFrUndatedArea": "{u} pompes sur {n} n'ont pas d'heure de relevé du prix.",
 "rtFrNone": "Aucun des prix à la base de ce plan n'a d'heure de relevé, la fourchette est donc large.",
 "rtEnBatt": "Batterie : environ {k} km à l'électricité ({kwh} kWh), vide vers le km {x}. Ensuite, environ {l} L d'essence.",
 "rtEnBattAll": "Batterie : couvre les {k} km à l'électricité (environ {kwh} kWh) ; il reste environ {b} % de la charge à l'arrivée.",
 "rtEnPetrol": "Essence : environ {l} L sur {d} km (environ {c} L aux 100 km sur cet itinéraire).",
 "rtNoSegs": "Pas de vitesses par tronçon cette fois (calculateur de secours) : l'énergie est calculée avec une moyenne unique pour tout l'itinéraire.",
 "hq_rtWhat": "Que fait ce plan ?",
 "ha_rtWhat": "Il part du carburant et de la batterie que vous avez définis, parcourt l'itinéraire tronçon par tronçon et choisit les arrêts carburant les moins nombreux et au meilleur rapport qualité-prix, qui conservent votre réserve à chaque pompe et à la destination.",
 "hq_rtRange": "Pourquoi une fourchette et pas un seul chiffre ?",
 "ha_rtRange": "Les prix à la pompe changent et certains n'ont pas d'heure de relevé. Plus un prix est ancien ou incertain, plus la fourchette autour de lui est large. La consommation d'énergie comporte aussi une marge de 10 pour cent. Ce sont des estimations ; nous affichons donc une fourchette.",
 "hq_rtMin": "Pourquoi ne pas s'arrêter pour quelques litres seulement ?",
 "ha_rtMin": "Un arrêt coûte du temps. Le plan ne s'arrête que lorsqu'il le faut ou lorsque cela fait réellement économiser de l'argent, et il achète alors au moins environ un tiers du réservoir. Il n'autorise moins que si un petit plein est le seul moyen d'atteindre la destination, et il le signale.",
 "rtHow": "Comment ce plan est calculé",
 "rtH1": "L'énergie est calculée par tronçon de l'itinéraire (à partir du serveur de calcul d'itinéraire), selon la vitesse sur chaque tronçon. La batterie est utilisée en premier, puis l'essence. Les ferries ne consomment pas d'énergie. Le relief n'est pas pris en compte.",
 "rtH2": "Le plan suppose {m} pour cent d'énergie de plus que l'estimation, afin que votre réserve tienne. L'autonomie à l'arrivée indiquée ci-dessus montre l'estimation avec et sans cette marge.",
 "rtH3": "Un arrêt achète au moins environ {l} L, sauf s'il est le seul moyen d'atteindre la destination. Chaque arrêt compte pour environ {m} minutes et {e} de désagrément, ce qui explique que le plan préfère moins d'arrêts. Au maximum 3 arrêts sont prévus.",
 "rtH4": "Effet de la vitesse : la part de la consommation d'énergie due à la résistance de l'air croît avec le carré de la vitesse, et {v} km/h sert de référence. C'est une règle empirique, non mesurée pour votre voiture. Les tronçons lents (circulation au pas) sont comptés comme parcourus à 70 km/h, car s'arrêter et redémarrer consomme aussi de l'énergie.",
 "rtH5": "Fourchette de prix : de plus ou moins {a} centime par litre pour un prix datant de quelques heures, jusqu'à plus ou moins {b} centimes lorsque le prix n'a pas d'heure de relevé. Ces écarts sont des estimations tant que les variations réelles de prix n'ont pas été mesurées. Les prix de plus de 48 heures ne sont pas utilisés pour le plan ni présentés comme les meilleurs.",
 "rtSegH": "Type de route",
 "rtSegSpd": "Vitesse moyenne",
 "rtSegShare": "Part de l'énergie",
 "rtSegFast": "Routes rapides (90 km/h et plus)",
 "rtSegMid": "60 à 90 km/h",
 "rtSegSlow": "Moins de 60 km/h",
 "rtSegFerry": "Ferry",
 "rtAsmIntro": "Modifiez ces valeurs pour voir comment le plan réagit. Ce sont vos propres choix ou estimations et ils restent dans votre navigateur.",
 "rtAsmFuel": "Départ avec {f} % de carburant",
 "rtAsmBatt": "et {b} % de batterie",
 "rtAsmSpd": "autoroutes à {s} km/h",
 "rtAsmSpdAuto": "vitesse selon l'itinéraire",
 "rtAsmVot": "votre temps {v}/h",
 "rtAsmVotNo": "temps non compté",
 "rtSpeed": "Vitesse de croisière sur autoroute",
 "rtSpeedAuto": "Selon l'itinéraire",
 "rtSpeedH": "Plus vite consomme plus d'énergie et fait gagner du temps. C'est une estimation fondée sur une règle empirique de physique (la résistance de l'air croît avec le carré de la vitesse), non mesurée pour votre voiture. Seuls les tronçons autoroutiers sont modifiés. Respectez les limitations de vitesse locales : les chiffres ne servent qu'à comparer.",
 "rtSpAuto": "Choisissez une vitesse pour voir ce qu'elle permet d'économiser ou ce qu'elle coûte par rapport aux vitesses de l'itinéraire.",
 "rtSpSlow": "À {s} km/h sur les tronçons autoroutiers : environ {m} min de plus et environ {e} de moins en coût d'énergie, soit environ {h} par heure de temps cédée (estimation).",
 "rtSpFast": "À {s} km/h sur les tronçons autoroutiers : environ {m} min de moins et environ {e} de plus en coût d'énergie, soit environ {h} par heure gagnée (estimation).",
 "rtSpVotYes": "Vous valorisez une heure à {v}, ce qui est moins que cela : rouler plus lentement est donc rentable.",
 "rtSpVotNo": "Vous valorisez une heure à {v}, ce qui est plus que cela : rouler plus lentement n'est donc pas rentable.",
 "rtSpVotYesF": "Vous valorisez une heure à {v}, ce qui est plus que cela : rouler plus vite est donc rentable.",
 "rtSpVotNoF": "Vous valorisez une heure à {v}, ce qui est moins que cela : rouler plus vite n'est donc pas rentable.",
 "rtSpNone": "Cet itinéraire ne comporte aucun tronçon autoroutier ; la vitesse ne change donc rien.",
 "rtSpNoSegs": "La simulation de vitesse nécessite l'itinéraire du serveur Valhalla, qui n'a pas répondu cette fois.",
 "rtVot": "Ce que vaut une heure de votre temps",
 "rtVotOff": "Non compté",
 "rtVotH": "Utilisé pour choisir les arrêts : un arrêt coûte environ 10 minutes plus le détour. Laissez sur Non compté si vous ne voulez que le plan le moins cher.",
 "tfFixed": "Sans données de prix spot, seule la partie fixe est connue : {v} par kWh TVA incluse, en plus de (spot + coûts variables) × TVA.",
 "tfFormula": "Prix d'un kWh supplémentaire = (spot + coûts variables) × (1 + TVA) + (majoration − remise + acheminement + taxe) × (1 + TVA). Les frais mensuels n'en font pas partie ; ils n'entrent que dans la moyenne tout compris.",
 "tfEnds": "La remise et l'exonération des frais du fournisseur prennent fin après {d} : les mois suivants de la projection sont chiffrés sans elles.",
 "opPart": "Partiellement connu : {k} jours sur {n} de ce mois sont déjà chiffrés et combinés avec l'estimation.",
 "opLoading": "Chargement des prix…",
 "opMonthsNo": "pas de données passées",
 "opDrive": "En roulant {d} km par jour : environ {c} par mois en {m}.",
 "opYear": "12 prochains mois : environ {c} pour {d} km par jour (batterie d'abord, puis essence).",
 "mxKm": "{k} km",
 "mxL": "{l} L",
 "mxH1": "L'autonomie électrique est prise à 75 % de la valeur officielle (WLTP) à 20 °C, la même hypothèse que dans le planificateur de trajet. Les km électriques sont le plus petit des deux : la longueur du trajet ou l'autonomie électrique à la température extérieure. Le reste est parcouru avec le moteur thermique à la consommation en mode maintien de charge. Le coût aux 100 km est toujours le mélange des deux, jamais purement électrique. L'électricité est comptée à la prise, pertes de recharge comprises.",
 "mxH2": "Température : par rapport à cette base, l'autonomie électrique est d'environ 80 % à 0 °C et 75 % à -10 °C (le moteur aide à chauffer l'habitacle et consomme un peu d'essence alors que la batterie est encore utilisée), et 100 % à 20 °C. Au-dessus de 25 °C, la climatisation coûte jusqu'à 18 % d'autonomie. Une fois la batterie vide, la consommation d'essence est jusqu'à 20 % plus élevée par grand froid.",
 "mxH3": "Incertitude : la courbe est une estimation d'ingénierie établie à partir d'essais de voitures électriques et hybrides rechargeables, non mesurée sur votre voiture. Comptez environ ±5 % d'autonomie par temps doux et ±15 % en dessous de -10 °C. La vitesse, le style de conduite, le préchauffage pendant la recharge et les sièges chauffants ne sont pas inclus. Le préchauffage sur le secteur est la plus grande économie en hiver.",
 "mxH4": "Journée type : si les distances quotidiennes varient et que vous rechargez chaque nuit, la part des km parcourus sur batterie est 1 − exp(−autonomie ÷ km par jour). Pour les mois à venir, chaque jour des 5 dernières années passe par la courbe, puis les jours sont moyennés. Sans historique disponible, une seule température est utilisée pour tous les mois.",
 "rtTemp": "Ajustement de température : {t} °C ({s}). L'autonomie électrique, les kWh et la consommation d'essence suivent la même courbe que dans Ma voiture.",
 "tabTrip": "Trajet",
 "tabCar": "Ma voiture",
 "segPrices": "Prix",
 "segBorder": "Plein frontalier",
 "moreFuels": "Plus",
 "locateMe": "Utiliser ma position",
 "zoomIn": "Zoom avant",
 "zoomOut": "Zoom arrière",
 "cheapView": "Le moins cher dans la vue",
 "lgBands": "Tranches de prix sur la carte",
 "startPromise": "Trouvez le carburant le moins cher près de chez vous.",
 "startNearby": "À proximité",
 "startSkip": "Passer",
 "fullMethod": "Méthodologie complète",
 "noPriceRep": "Aucun prix signalé",
 "vehSet": "Renseignez votre voiture pour obtenir des estimations de coût",
 "vehNoPrice": "Aucun prix pour votre carburant dans cette station.",
 "vehFuel": "100 km au carburant ici : {v}",
 "vehElec": "100 km à l'électricité : {v}",
 "vehMore": "Ajoutez la consommation dans Ma voiture pour obtenir des estimations de coût",
 "actReport": "Signaler",
 "nbTitle": "Autres options à proximité",
 "nbSame": "même prix",
 "facTitle": "Services à proximité",
 "facErr": "Impossible de charger les services : le service de données cartographiques est lent ou surchargé.",
 "facRetry": "Réessayer",
 "facNone": "Rien trouvé dans un rayon de 200 m.",
 "fac_food": "Restauration",
 "fac_shops": "Commerces",
 "fac_toilets": "Toilettes",
 "fk_cafe": "Café",
 "fk_restaurant": "Restaurant",
 "fk_fast_food": "Restauration rapide",
 "fk_convenience": "Supérette",
 "fk_supermarket": "Supermarché",
 "fk_kiosk": "Kiosque",
 "fk_toilets": "Toilettes",
 "vehNone": "Aucun résultat - effacez la recherche",
 "vehPetrol": "Meilleures ventes en Europe : essence (hybrides inclus)",
 "vehDiesel": "Meilleures ventes en Europe : diesel",
 "vehPhev": "Meilleures ventes en Europe : hybride rechargeable",
 "vehHyundai": "Hyundai (tous les modèles)",
 "vehApprox": "Certains chiffres sont approximatifs.",
 "mcSumAria": "Résumé",
 "mcS1": "Votre voiture",
 "mcS1i": "Choisissez votre modèle et nous renseignons les détails. Si votre voiture n'est pas dans la liste, saisissez les valeurs vous-même.",
 "mcS2": "Votre prix de l'électricité",
 "mcS2i": "C'est ce chiffre qui détermine le résultat. Vous le trouverez sur votre facture.",
 "mcS3": "Résultat : recharger ou faire le plein ?",
 "mcS3i": "Ce que coûtent 100 km à l'électricité et à l'essence, et ce que coûte un trajet.",
 "mcS3wait": "En attente des étapes 1 et 2.",
 "mcS4i": "Planifiez votre recharge : les heures les moins chères des prochains jours et une vue approximative sur 12 mois.",
 "mcTankH": "La plupart des voitures : 40 à 60 litres. Ou touchez un choix rapide :",
 "mcConsH": "Exemple : 7 signifie que la voiture consomme 7 litres d'essence pour parcourir 100 km. Pour un hybride rechargeable, utilisez la valeur batterie vide.",
 "mcBattH": "Le kWh est une unité d'énergie, comme le litre pour le carburant. Les hybrides rechargeables ont environ 10 à 25 kWh.",
 "mcRangeH": "La valeur officielle. En conduite quotidienne, vous obtenez moins, et nettement moins en hiver ; les résultats ci-dessous en tiennent compte.",
 "mcElecH": "Vous le trouverez sur votre facture d'électricité. En Suède, comptez environ 1.50 à 3.50 SEK par kWh, frais de réseau et taxes inclus. Pas sûr ? Calculez-le plus bas.",
 "mcEffH": "Par défaut : 87. Une partie de l'électricité est perdue en chaleur pendant la recharge ; 87 signifie donc qu'environ 13 pour cent sont perdus.",
 "vehFind": "Choisissez votre modèle de voiture",
 "vehSearch": "Saisissez une marque ou un modèle, p. ex. Santa Fe",
 "vehCustom": "Ma voiture n'est pas dans la liste",
 "vehExample": "Nous avons rempli les champs ci-dessous avec les valeurs officielles du constructeur. Comparez-les avec les papiers de votre voiture ; les valeurs officielles sont généralement un peu meilleures que la réalité.",
 "vehSrc": "Source : {s}.",
 "carType": "Quel est le carburant de votre voiture ?",
 "carNone": "Choisir...",
 "carPhev": "Hybride rechargeable (rechargeable)",
 "carTank": "Capacité du réservoir (litres)",
 "carCons": "Consommation d'essence (litres aux 100 km)",
 "carBatt": "Capacité de la batterie (kWh)",
 "carRange": "Autonomie avec une batterie pleine (km)",
 "carElec": "Votre prix de l'électricité à domicile, par kWh TVA incluse, en",
 "carEff": "Rendement de charge (%)",
 "mcMissBatt": "capacité de la batterie",
 "mcMissRange": "autonomie avec une batterie pleine",
 "mcMissCons": "consommation d'essence",
 "mcMissElec": "votre prix de l'électricité (étape 2)",
 "mcMissPub": "un prix de recharge publique",
 "mcMissFc": "prix prévisionnels",
 "mcMissPet": "prix de l'essence près de chez vous",
 "evMode": "Où rechargez-vous ?",
 "evHome": "À domicile",
 "evPub": "À une borne publique",
 "evFc": "À domicile, prix estimé",
 "evFcMonth": "Quel mois ?",
 "evPricePub": "Prix à la borne publique (par kWh, {c})",
 "evDist": "Longueur du trajet pour la comparaison (km)",
 "mcDefKm": "Par défaut : 100 km",
 "mcDefDkm": "Par défaut : 40 km",
 "mcReset": "Réinitialiser",
 "mcHomeUse": "Utilisation de votre prix à domicile de l'étape 2 : {p} par kWh.",
 "mcHomeNone": "Saisissez ce que vous payez à domicile dans le champ ci-dessus pour voir le résultat.",
 "evAssume": "Nous supposons {p} par kWh, un prix typique de recharge rapide publique en Suède ({d}). Remplacez-le par votre propre prix.",
 "evOld": "Cette référence date de plus de 90 jours.",
 "evNoRef": "Nous n'avons pas de prix typique pour {c}. Saisissez le vôtre.",
 "evFcNote": "Estimation pour {m} : {p} par kWh TVA incluse. Fondée sur la moyenne des 12 derniers mois, elle peut donc s'écarter d'environ 40 à 60 %.",
 "evFcNow": "Le prix de bourse d'aujourd'hui donnerait {p} par kWh.",
 "evNeeds": "Pour voir le résultat, ajoutez : {x}.",
 "mcVerE": "Recharger est moins cher. Sur 100 km, vous économisez environ {s}.",
 "mcVerP": "Faire le plein est moins cher en ce moment. Sur 100 km, l'essence vous fait économiser environ {s}.",
 "mcVerS": "Recharger et faire le plein coûtent à peu près la même chose.",
 "mcPer100": "aux 100 km",
 "evElec": "Électricité",
 "evPet": "Essence",
 "evAtT": "Ces chiffres valent pour {t} °C à l'extérieur.",
 "mcTripLine": "Un trajet de {k} km coûte environ {e} avec votre voiture (batterie d'abord, puis essence), contre {p} à l'essence seule.",
 "evTripMix": "La batterie dure environ {k} km du trajet ; le reste se fait à l'essence.",
 "evBreak": "Recharger reste moins cher tant que vous payez moins de {v} par kWh.",
 "mcYouPay": "Vous payez {u} par kWh.",
 "evStTitle": "Prix de l'essence comparé",
 "evAvg": "Moyenne des 5 stations les plus proches : {p} par litre",
 "evStFrom": "Mesuré depuis {w}. Déplacez la carte, ou touchez Utiliser ma position sur la carte, pour changer cela.",
 "evMyPos": "votre position",
 "evMapC": "le centre de la carte",
 "evSetAside": "{n} station(s) plus proche(s) ont été écartées, car leurs prix n'ont pas pu être vérifiés.",
 "evNoSt": "Aucun prix de l'essence à proximité en {c}. Déplacez la carte ou utilisez votre position.",
 "evFew": "Seulement {n} station(s) avec un prix trouvée(s) à proximité.",
 "evOwnNote": "Une estimation fondée sur les valeurs que vous avez saisies et sur les prix de l'essence à proximité.",
 "mxTitle": "Météo : le froid réduit l'autonomie électrique",
 "mxIntro": "Par temps froid, la batterie dure moins de km ; une plus grande part du trajet se fait donc à l'essence.",
 "mxTemp": "Quelle température utiliser ?",
 "mxAuto": "Météo près de chez moi",
 "mxManual": "Je saisis une température",
 "mxTempIn": "Température (°C)",
 "mxT": "Utilisation de {t} °C ({s}).",
 "mxSrc_forecast": "prévision du jour à votre position",
 "mxSrc_normal": "valeur typique pour ce mois à votre position",
 "mxSrc_manual": "saisie par vous",
 "mxSrc_none": "inconnue",
 "mxNone": "Pas encore de météo ; les chiffres supposent donc un temps doux (environ 20 degrés).",
 "mxNoneM": "Saisissez une température, sinon les chiffres supposent un temps doux (environ 20 degrés).",
 "mxPos": "Position utilisée : {p} (arrondie à 0.1 degré).",
 "mxPosUpd": "Utiliser ma position actuelle",
 "mxPrivShort": "Pour obtenir la météo, nous envoyons votre position, arrondie à 0.1 degré, au service météo Open-Meteo. Rien n'est envoyé tant que vous ne touchez pas le bouton.",
 "mxAllow": "Obtenir la météo du jour",
 "mxTripH": "Combien coûte un trajet ?",
 "mxTripI": "Les trajets courts se font surtout sur la batterie. Sur les trajets plus longs, le moteur thermique assure le reste.",
 "mxTrip": "Trajet",
 "mxEl": "Sur batterie",
 "mxPet": "Essence consommée",
 "mxCostT": "Coût",
 "mxCost100": "Coût de 100 km",
 "mxBand": "Pour 100 km, le coût probable est de {lo} à {hi}.",
 "mxDaily": "Combien de km parcourez-vous un jour normal ?",
 "mxDay": "À {d} km par jour, la batterie couvre environ {s} pour cent de vos trajets à {t} °C, et carburant et électricité réunis coûtent environ {m} par mois.",
 "mxDay0": "À {d} km par jour, la batterie couvre environ {s} pour cent de vos trajets, et carburant et électricité réunis coûtent environ {m} par mois.",
 "mxNeed": "Pour voir les coûts du trajet, ajoutez : {x}.",
 "mxHow": "Comment c'est calculé (technique)",
 "hq_kwh": "Qu'est-ce qu'un kWh ?",
 "ha_kwh": "Un kWh (kilowattheure) est l'unité dans laquelle l'électricité est vendue, comme le litre pour l'essence. Exemple : la batterie d'un Santa Fe contient environ 14 kWh. À 2.50 SEK le kWh, une charge complète coûte environ 35 SEK.",
 "hq_range": "Qu'est-ce que l'autonomie, et qu'est-ce que le WLTP ?",
 "ha_range": "L'autonomie est la distance que la voiture parcourt sur une batterie pleine avant que le moteur thermique n'intervienne. Le WLTP est l'essai officiel à l'origine de ce chiffre ; en réalité, c'est généralement un peu moins. Exemple : Santa Fe hybride rechargeable, 54 km officiellement, environ 41 km en usage quotidien.",
 "hq_price": "Où trouver mon prix de l'électricité ?",
 "ha_price": "Sur votre facture d'électricité, ou auprès de votre fournisseur. Utilisez le total par kWh, frais de réseau, taxes et TVA inclus. Si vous ne connaissez que le prix de l'électricité elle-même, ouvrez « Calculer mon vrai prix de l'électricité » ci-dessous. Exemple : 2.50 SEK par kWh.",
 "hq_loss": "Qu'est-ce que le rendement de charge ?",
 "ha_loss": "Une partie de l'électricité est perdue en chaleur pendant la recharge. Si vous achetez 10 kWh à la prise, environ 8.7 kWh arrivent dans la batterie avec la valeur par défaut de 87 pour cent.",
 "hq_break": "Qu'est-ce que le prix d'équilibre ?",
 "ha_break": "C'est le prix de l'électricité auquel recharger et faire le plein coûtent la même chose au km. En dessous, recharger est moins cher. Exemple : un Santa Fe avec de l'essence à environ 16 SEK le litre atteint l'équilibre à environ 5.4 SEK par kWh.",
 "hq_weather": "Quelles données sont envoyées ?",
 "hq_spot": "Qu'est-ce que le prix de bourse (prix spot) ?",
 "ha_spot": "Le prix spot est le prix horaire sur la bourse de l'électricité, avant frais de réseau, taxes et TVA. Les prix affichés ici ajoutent les frais de réseau, les taxes et la TVA de votre tarif (le tarif d'exemple tant que vous ne le modifiez pas à l'étape 2) ; ils peuvent donc être supérieurs au prix que vous avez saisi.",
 "hq_area": "Qu'est-ce qu'une zone de prix ?",
 "ha_area": "La Suède compte quatre zones de prix de l'électricité, de SE1 (nord) à SE4 (sud). Votre facture d'électricité indique la vôtre.",
 "hq_95": "Qu'est-ce que le SP95 ?",
 "ha_95": "L'essence normale à 95 octane, la qualité la plus courante. La comparaison utilise le prix de cette qualité.",
 "hq_cold": "Comment le froid modifie le coût",
 "hq_whatif": "Et si le prix de l'électricité change ?",
 "hq_formula": "Afficher la formule",
 "tfTitle": "Calculer mon vrai prix de l'électricité (facultatif)",
 "tfIntro": "Vous ne savez pas ce que vous payez par kWh ? Saisissez les montants de votre facture d'électricité et nous le calculons. Les champs contiennent un exemple ; modifiez ce qui diffère. Enregistré uniquement sur cet appareil.",
 "tfArea": "Votre zone de prix (SE1 à SE4)",
 "tfFieldsNote": "Les montants sont par kWh et hors TVA, sauf mention contraire.",
 "tfVar": "Coût supplémentaire par kWh de votre fournisseur d'électricité",
 "tfMarkup": "Majoration du fournisseur par kWh",
 "tfDisc": "Votre remise par kWh",
 "tfRetFee": "Abonnement mensuel du fournisseur (lorsqu'il n'est pas offert)",
 "tfDiscUntil": "Remise valable jusqu'au",
 "tfFeeUntil": "Abonnement mensuel offert jusqu'au",
 "tfTransfer": "Frais de réseau par kWh (acheminement de l'électricité)",
 "tfTax": "Taxe sur l'énergie par kWh",
 "tfGrid": "Abonnement au réseau par mois",
 "tfVat": "TVA (%)",
 "tfKwh": "Électricité consommée par mois (kWh)",
 "tfReset": "Rétablir l'exemple",
 "tfHead": "Votre prochain kWh coûte actuellement environ {v} TVA incluse.",
 "tfAll2": "En moyenne sur un mois, tous frais fixes compris (à {k} kWh par mois), vous payez environ {a} par kWh.",
 "tfUse": "Utiliser {v} comme mon prix",
 "tfMarg": "Fondé sur un prix spot de {s} hors TVA ({w}).",
 "tfEx": "Ces champs contiennent encore le tarif d'exemple ; ce prix est donc aussi un exemple.",
 "tfSpotNext": "la moyenne des jours publiés",
 "tfSpotMonth": "la moyenne de {m}",
 "spTitle": "Prix spot de l'électricité en {c}",
 "spIntro": "Prix de gros (veille pour le lendemain) de la bourse de l'électricité, par kWh. Il n'inclut ni TVA, ni frais de réseau, ni taxes ; votre facture est donc plus élevée. Le modèle de tarif « Calculer mon vrai prix » ne couvre que la Suède.",
 "spZone": "Zone de prix",
 "spNone": "Pas encore de données de prix pour cette zone.",
 "spDay": "moyenne {a} par kWh.",
 "spCheap": "{n} heures les moins chères : {a} à {b}, environ {p} par kWh.",
 "spMonths": "Ce que pourrait être à peu près le prix spot sur les 12 prochains mois",
 "spEst": "Une estimation fondée sur la moyenne des 12 derniers mois. Ce n'est ni une prévision ni une promesse ; la fourchette correspond à la dispersion habituelle.",
 "spNoHist": "L'estimation sur 12 mois apparaît dès qu'une année complète d'historique est chargée.",
 "spSrc": "Source : ENTSO-E Transparency Platform, zone {z}, mis à jour {d}.",
 "spIntroSe": "Prix de gros (veille pour le lendemain) de la bourse de l'électricité, par kWh, sans TVA, frais de réseau ni taxes. Choisissez ci-dessus une voiture électrique ou hybride rechargeable pour le convertir en votre vrai prix.",
 "opTitle": "Quand l'électricité est-elle bon marché ?",
 "opNone": "Pas encore de données de prix. Cette section se remplit lorsque le fichier des prix de l'électricité est publié.",
 "opNoArea": "Les données de prix ne contiennent rien pour la zone {a}. Choisissez une autre zone à l'étape 2.",
 "opDays": "Les prochains jours",
 "opDaysI": "Les prix des prochains jours proviennent de la bourse de l'électricité. Recharger aux heures les moins chères permet d'économiser.",
 "opWin": "le meilleur moment pour recharger est de {a} à {b}, environ {p} par kWh. Une charge complète (environ {k} kWh) coûte alors environ {c}.",
 "opMonths": "Ce que pourrait coûter à peu près l'électricité sur les 12 prochains mois",
 "opEst": "Une estimation approximative : la moyenne des 12 derniers mois, tirée vers le dernier mois pour les prochains mois, appliquée à votre tarif. Ce n'est pas une promesse. La ligne marque l'estimation ; la partie encadrée est une fourchette dans laquelle environ 9 mois passés sur 10 se situaient (seulement 3 ans d'historique, donc approximatif, et les mois d'hiver peuvent la dépasser largement). À partir du quatrième mois, seule la fourchette est affichée.",
 "opSel": "{a} par kWh TVA incluse (généralement {l} à {h}).",
 "opSpot": "Si le prix de bourse est de",
 "opPerKwh": "Vous payez par kWh",
 "opPer100": "100 km coûtent",
 "opBreak": "Avec l'essence à {p} le litre, rouler sur la batterie est moins cher que l'essence tant que le prix de bourse reste inférieur à {s} par kWh.",
 "opSrc": "Prix de bourse de {s}, zone {a}, mis à jour {d}.",
 "mcYour": "votre {m}",
 "mcYourCar": "votre voiture",
 "mcSum_nocar": "Commencez par choisir votre voiture. Cela prend environ une minute, puis nous pourrons vous dire s'il est moins cher de recharger ou de faire le plein.",
 "mcBtn_car": "Choisir ma voiture",
 "mcSum_needcar": "Votre voiture est presque prête. Il manque encore : {x}.",
 "mcBtn_fill": "Renseigner ce qui manque",
 "mcSum_needelec": "Votre voiture est prête. Il manque une chose : ce que vous payez l'électricité à domicile.",
 "mcBtn_elec": "Saisir le prix de l'électricité",
 "mcSum_needpet": "Nous ne voyons pas encore de prix de l'essence près de chez vous, nous ne pouvons donc pas comparer. Déplacez la carte vers un endroit avec des stations, ou touchez Utiliser ma position sur la carte.",
 "mcSum_petrolOnly": "Votre voiture à essence coûte environ {p} aux 100 km aux prix des environs.",
 "mcSum_e": "En ce moment, rouler avec {car} à l'électricité coûte environ {e} aux 100 km. À l'essence, cela coûte environ {p}. Recharger est moins cher tant que vous payez moins de {b} par kWh.",
 "mcSum_p": "En ce moment, l'essence est moins chère : environ {p} aux 100 km contre {e} à l'électricité. L'électricité gagnerait en dessous de {b} par kWh.",
 "mcSum_s": "En ce moment, l'électricité et l'essence coûtent à peu près la même chose pour {car} : environ {e} aux 100 km. Recharger est moins cher en dessous de {b} par kWh.",
 "mcSum_cold": "Ces chiffres valent pour {t} °C à l'extérieur : par temps froid, la batterie couvre moins de km.",
 "mcSum_trust": "Fondé sur les prix de l'essence des 5 stations les plus proches et sur le prix de recharge utilisé dans cette réponse.",
 "mcProg": "Étape {n} sur 4 : {x}",
 "mcProgX1": "choisissez votre voiture",
 "mcProgX2": "saisissez votre prix de l'électricité",
 "mcProgX3": "obtenez les prix de l'essence près de chez vous",
 "mcSt_done": "Terminé",
 "mcSt_todo": "À renseigner",
 "mcSt_wait": "En attente",
 "mcSt_ready": "Prêt",
 "mcAdv": "Réglages avancés",
 "mcAdvStd": "Tout est standard",
 "mcAdvChg": "Vous avez modifié : {x}",
 "mcNmKm": "longueur du trajet",
 "mcNmEff": "rendement de charge",
 "mcNmCard": "frais de carte",
 "mcApp": "Réglages de l'application",
 "trdLine": "Généralement le moins cher : {x}",
 "trd_night": "la nuit",
 "trd_morning": "le matin",
 "trd_afternoon": "l'après-midi",
 "trd_evening": "le soir",
 "stMore": "Plus",
 "stMoreS": "Coût du carburant pour votre voiture, services, intérêt du détour, sources et ancienneté",
 "mcDet": "Détails",
 "mcDetS": "Température, coût du trajet, prix à proximité, tarif d'électricité, réglages avancés",
 "mcAppS": "Langue, apparence, devise, application de navigation, suggestions d'adresses",
 "mcBev": "{m} fonctionne uniquement à l'électricité ou à l'hydrogène ; il n'y a donc pas d'essence à comparer. Cet onglet s'adresse aux hybrides rechargeables.",
 "mcSt_assumed": "Supposé",
 "mcPayPub": "Vous payez {u} par kWh à la borne publique.",
 "mcPayAssume": "Nous supposons {u} par kWh (recharge rapide publique typique). Saisissez votre propre prix à l'étape 2 pour une réponse précise.",
 "mcPayFc": "Estimation d'après les années passées : {u} par kWh. Le prix réel peut être plus élevé ou plus bas.",
 "opWhy": "Ces prix sont le prix de bourse de chaque heure plus les frais de réseau, taxes et TVA du tarif de l'étape 2 ; ils peuvent donc différer fortement du prix unique que vous avez saisi.",
 "opYouLess": "Votre propre prix est de {u} par kWh. Les heures les moins chères ci-dessus sont environ {d} par kWh moins chères.",
 "opYouMore": "Votre propre prix est de {u} par kWh. Les heures les moins chères ci-dessus sont environ {d} par kWh plus chères.",
 "opAbove": "Même aux heures les moins chères, recharger coûte plus que le prix d'équilibre de {b} par kWh ; l'essence est donc moins chère à ces heures.",
 "opEstWhy": "Calculé à partir du prix de bourse et du tarif de l'étape 2 ; les chiffres peuvent donc différer du prix que vous avez saisi.",
 "ha_formula": "Prix d'un kWh supplémentaire = (spot + coûts variables) × (1 + TVA) + (majoration − remise + acheminement + taxe) × (1 + TVA). Les frais mensuels n'en font pas partie ; ils n'entrent que dans la moyenne tout compris.",
 "chgChip": "Bornes de recharge (Type 2)",
 "chgZoom": "Zoomez davantage sur une ville pour voir les bornes de recharge.",
 "chgNoData": "Pas encore de données de bornes de recharge pour {c}.",
 "chgCap": "Affichage des {n} bornes les plus proches du centre de la carte. Zoomez pour en voir plus.",
 "chgLoadFail": "Impossible de charger les bornes de recharge. Réessayez plus tard.",
 "chgPost": "Borne de recharge",
 "chgOp": "Exploitant",
 "chgOpUnk": "Non indiqué",
 "chgPower": "Puissance",
 "chgKwVal": "{k} kW",
 "chgKwNone": "non indiquée",
 "chgKwLow": "jusqu'à 7 kW",
 "chgKwMid": "8 à 22 kW",
 "chgKwHigh": "plus de 22 kW",
 "chgPoints": "Points de charge",
 "chgParking": "Stationnement",
 "chgCar": "Votre voiture se recharge jusqu'à {c} kW.",
 "chgCarFast": "Une borne plus rapide ne la recharge pas plus vite.",
 "chgParkYes": "Frais de stationnement : la source indique qu'il y en a.",
 "chgParkHint": "Frais de stationnement : le texte de la source en laisse supposer (non vérifié).",
 "chgParkNone": "Frais de stationnement : non indiqués dans la source.",
 "chgTagFree": "Gratuit, selon le texte de la source",
 "chgTagCard": "Carte de recharge ou application nécessaire",
 "chgTagNotice": "Prévenir l'exploitant au préalable",
 "chgTagPay": "Paiement sur place",
 "chgTagTether": "Câble fixé à la borne",
 "chgTagH24": "Ouvert 24 h/24 et 7 j/7, selon la source",
 "chgListed": "Fiche à la date du {d}. La disponibilité en direct (libre ou occupée, hors service) n'est pas affichée ici.",
 "chgNote": "Remarque de la source (non vérifiée) : « {n} »",
 "chgVer": "Dernière vérification en {y}.",
 "chgStale": "Ces données datent d'il y a {d} jours et peuvent être périmées.",
 "chgPrFree": "Gratuit. Le texte de la source l'indique ; vérifiez le panneau à la borne.",
 "chgPrOwn": "Votre propre prix : {p} par kWh (depuis Ma voiture). Les frais de démarrage et de stationnement ne sont pas inclus.",
 "chgPrList": "Prix catalogue {f}environ {p} par kWh{s}. À vérifier auprès de l'exploitant. Vu {d}.",
 "chgPrStart": ", plus {s} de frais de démarrage",
 "chgPrNoStart": ", frais de démarrage non publiés",
 "chgPrOld": "Vu pour la dernière fois {d}, il y a plus de 90 jours : environ {p} par kWh. Non utilisé dans l'estimation. À vérifier auprès de l'exploitant.",
 "chgPrNone": "Prix non publié.",
 "chgFrom": "à partir de ",
 "chgMemSub": "Avec un abonnement : environ {p} par kWh (non utilisé dans l'estimation).",
 "chgMemReg": "Avec inscription ou l'application de l'exploitant : environ {p} par kWh (non utilisé dans l'estimation).",
 "chgIdleU": "Frais d'occupation : {a} après {m} min, par minute ou par session non précisé.",
 "chgIdleMin": "Frais d'occupation : {a} par minute après {m} min.",
 "chgIdleSes": "Frais d'occupation : {a} après {m} min.",
 "chgTime": "Une batterie pleine ({k} kWh) prend environ {h}.",
 "chgCostEst": "Coût estimé : environ {c}{x}.",
 "chgCostFree": "Coût estimé : gratuit, comme l'indique la source.",
 "chgCostNone": "Pas d'estimation de coût, car le prix n'est pas publié.",
 "chgCostOld": "Pas d'estimation de coût, car le prix catalogue est trop ancien.",
 "chgCostRange": "{a} à {b}",
 "chgCostStart": ", frais de démarrage inclus",
 "chgCostIdle": ", frais d'occupation inclus",
 "chgNoBatt": "Renseignez la capacité de votre batterie dans Ma voiture pour voir une estimation de coût.",
 "chgNoCarKw": "Renseignez la puissance de charge de votre voiture dans Ma voiture pour voir la durée de recharge.",
 "chgNav": "Naviguer",
 "chgDetails": "Détails",
 "chgSrc": "Données : {a}. Les prix ne font pas partie de ces données : ils proviennent de notre propre tableau daté de prix catalogue.",
 "acSet": "Suggestions d'adresses d'un service en ligne",
 "acOn": "Activées",
 "acOff": "Désactivées",
 "acPriv": "Les suggestions de lieux de vos propres données fonctionnent sans aucun service. Pour les adresses, ce que vous saisissez et la position arrondie de votre carte sont envoyés à photon.komoot.io (données OpenStreetMap). Désactivez pour tout garder sur votre appareil.",
 "acCity": "Lieu",
 "acStation": "Station",
 "acAddr": "Adresse",
 "acFoot": "Suggestions d'adresses : photon.komoot.io, données OpenStreetMap. Désactivez-les dans les Réglages.",
 "rtShBusy": "Une recherche d'itinéraire est en cours. Ouvrez à nouveau le lien lorsqu'elle sera terminée.",
 "mcElecW": "Cela semble élevé pour des euros. Si vous avez saisi des couronnes, changez la devise à côté du champ.",
 "chgSumN": "Votre batterie sera vide à l'arrivée. {n} bornes Type 2 publiques à moins de {r} km de la destination{b}. La liste se trouve sous Détails.",
 "chgSumN1": "Votre batterie sera vide à l'arrivée. Une borne Type 2 publique à moins de {r} km de la destination{b}. Les détails se trouvent sous Détails.",
 "chgSumNone": "Votre batterie sera vide à l'arrivée, et nos données ne contiennent aucune borne Type 2 publique à moins de {r} km de la destination. Vérifiez que votre hôtel ou votre destination dispose d'une recharge.",
 "chgSumFree": ", indiquée gratuite par sa source",
 "chgSumCost": ", la moins chère environ {c} pour une charge complète (estimation)",
 "chgNearH": "Recharge près de la destination",
 "chgNearN": "{n} bornes Type 2 publiques à moins de {r} km de la destination.",
 "chgNearN1": "Une borne Type 2 publique à moins de {r} km de la destination.",
 "chgNearNone": "Aucune borne Type 2 publique dans nos données à moins de {r} km de la destination.",
 "chgNearSort": "D'abord les moins chères connues, puis les gratuites, puis celles au prix non publié. {m} affichées sur {n}.",
 "chgNearKw": "Puissance : {x}.",
 "chgNearKwN": "{g} : {n}",
 "chgNearKwU": "non indiquée : {n}",
 "chgNearHotel": "Vous passez la nuit sur place ? Renseignez-vous d'abord auprès de l'hôtel sur la recharge. Une batterie pleine prend environ {h} à {c} kW.",
 "chgNearHotel0": "Vous passez la nuit sur place ? Renseignez-vous d'abord auprès de l'hôtel sur la recharge.",
 "chgNearAway": "à {d} de la destination",
 "chgShortFree": "gratuit",
 "chgShortNone": "prix non publié",
 "chgShortCost": "environ {c}",
 "chgShortOld": "prix trop ancien",
 "chgDestN": "Vous avez coché la recharge à destination. Dans nos données, {n} bornes Type 2 publiques se trouvent aussi à moins de {r} km, au cas où l'hôtel n'en aurait pas.",
 "chgDestN1": "Vous avez coché la recharge à destination. Dans nos données, une borne Type 2 publique se trouve aussi à moins de {r} km, au cas où l'hôtel n'en aurait pas.",
 "chgDestN0": "Vous avez coché la recharge à destination. Nous n'avons aucune borne Type 2 publique à moins de {r} km ; vérifiez donc que la destination dispose bien d'une recharge.",
 "hq_chgWhat": "Que montre cet écran ?",
 "ha_chgWhat": "Les bornes de recharge Type 2 publiques provenant de NOBIL, le registre officiel, en Suède et en Norvège, et de ChargeFinder (utilisé avec autorisation) au Danemark et en Allemagne. Une borne peut être hors service ou supprimée. Les prix ne figurent pas dans ces données. Nous affichons votre propre prix de Ma voiture si vous en avez défini un ; sinon, le prix catalogue AC publié par l'exploitant, tiré de notre propre tableau daté, marqué à vérifier auprès de l'exploitant. Si nous n'avons ni l'un ni l'autre, il est indiqué prix non publié. Gratuit n'est affiché que lorsque le texte de la source indique gratuit. Le coût est une estimation pour une batterie pleine à la puissance de charge de votre voiture.",
 "hq_chgWhat2": "Que montre cet écran ?",
 "ha_chgWhat2": "Les bornes de recharge Type 2 publiques près de la destination provenant de NOBIL, le registre officiel, en Suède et en Norvège, et de ChargeFinder (utilisé avec autorisation) au Danemark et en Allemagne. Une borne peut être hors service ou supprimée. Les prix ne figurent pas dans ces données. Nous utilisons votre propre prix de Ma voiture si vous en avez défini un ; sinon, le prix catalogue AC publié par l'exploitant, tiré de notre propre tableau daté (à vérifier auprès de l'exploitant). Si nous n'avons ni l'un ni l'autre, il est indiqué prix non publié. Votre voiture se recharge lentement : la vitesse d'une borne n'a donc pas d'importance ; le prix et les frais supplémentaires, si.",
 "mcIntro": "Parlez-nous de votre voiture : choisissez votre modèle et nous renseignons les détails.",
 "vehElec2": "Hyundai électrique",
 "mcTypeH": "Un hybride rechargeable fonctionne à l'essence et grâce à une batterie que vous rechargez sur une prise. Les hybrides rechargeables et les voitures électriques peuvent être comparés à l'essence.",
 "mcSum_notphev": "L'électricité peut être comparée pour les hybrides rechargeables et les voitures électriques. Choisissez l'un d'eux sous « Quel est le carburant de votre voiture ? » si c'est votre cas."
});
// I18N-FR-AUTO-END
// I18N-DE-AUTO-BEGIN (tools/i18n_apply.js)
Object.assign(I18N.de, {
 "rtCheaper": "{d}/L unter dem Median in der Nähe",
 "rtSame": "etwa beim Median in der Nähe",
 "evElec": "Strom",
 "evPet": "Benzin",
 "evTripMix": "Der Akku reicht für etwa {k} km der Fahrt; den Rest fährst du mit Benzin.",
 "evBreak": "Laden bleibt günstiger, solange du weniger als {v} pro kWh zahlst.",
 "evMode": "Wo lädst du?",
 "evHome": "Zu Hause",
 "evPub": "An einer öffentlichen Ladesäule",
 "evPricePub": "Preis an der öffentlichen Ladesäule (pro kWh, {c})",
 "evLoss": "Ladeverlust-Faktor (1,15 = 15 % gehen verloren)",
 "evDist": "Fahrtlänge für den Vergleich (km)",
 "evStTitle": "Benzinpreis, mit dem wir verglichen haben",
 "evStFrom": "Gemessen von {w}. Verschiebe die Karte oder tippe auf der Karte auf „Meinen Standort verwenden“, um das zu ändern.",
 "evMyPos": "deinem Standort",
 "evMapC": "der Kartenmitte",
 "evAvg": "Durchschnitt der 5 nächsten Tankstellen: {p} pro Liter",
 "evSetAside": "{n} näher gelegene Tankstelle(n) wurden übersprungen, weil ihre Preise nicht überprüft werden konnten.",
 "evNoSt": "Keine Benzinpreise in der Nähe in {c}. Verschiebe die Karte oder nutze deinen Standort.",
 "evFew": "In der Nähe wurden nur {n} Tankstelle(n) mit Preis gefunden.",
 "evAssume": "Wir nehmen {p} pro kWh an, einen typischen Preis für öffentliches Schnellladen in Schweden ({d}). Ändere ihn auf deinen eigenen Preis.",
 "evOld": "Dieser Wert ist älter als 90 Tage.",
 "evNoRef": "Für {c} haben wir keinen typischen Preis. Gib deinen eigenen ein.",
 "evNeeds": "Für das Ergebnis fehlt noch: {x}.",
 "evOwnNote": "Eine Schätzung aus deinen Angaben und den Benzinpreisen in der Nähe.",
 "carType": "Womit fährt dein Auto?",
 "carNone": "Auswählen...",
 "carPetrol": "Benzin",
 "carPhev": "Plug-in-Hybrid (aufladbar)",
 "carTank": "Tankgröße (Liter)",
 "carCons": "Benzinverbrauch (Liter pro 100 km)",
 "carBatt": "Akkugröße (kWh)",
 "carRange": "Reichweite bei vollem Akku (km)",
 "carElec": "Dein Strompreis zu Hause, pro kWh inkl. MwSt., in",
 "carEff": "Ladewirkungsgrad (%)",
 "no95": "Für diese Tankstelle wurde kein Preis für Super 95 gemeldet",
 "no95Near": "Nächste Tankstelle mit Preis für Super 95: {n}, {d} entfernt, {p}",
 "gapLine": "Bei {f} ({n} Tankstellen) unterscheiden sich die Quellen {o} und {p} im Median um {x}",
 "gapP95": "Super 95",
 "gapDiesel": "Diesel",
 "deVerified": "Deutschland: inoffizielle Quelle, mit dem amtlichen Feed abgeglichen: {p} % von {n} Prüfungen auf 1 Cent genau (letzte {d} Tage). Die Quellennote bleibt C.",
 "staleCty": "Die Preise für {c} wurden zuletzt {d} aktualisiert (Quelle vorübergehend nicht verfügbar)",
 "rtFuelNow": "Kraftstoff im Tank beim Start",
 "rtBattNow": "Akku beim Start",
 "rtReserve": "Reserve behalten",
 "rtAndKwh": " und {k} kWh Strom",
 "rtBest": "Der beste Stopp auf der Route spart nach dem Umweg etwa {s}.",
 "rtNoBest": "Kein Stopp mit Preis spart nach dem Umweg mehr als {s}.",
 "rtNetSave": "spart nach dem Umweg etwa {s}",
 "rtNetCost": "kostet nach dem Umweg etwa {s} mehr",
 "rtNetNone": "keine Ersparnis nach dem Umweg",
 "rtBelow": "Unter dem Strich: Alter unbekannt oder nicht überprüft. Diese gelten nie als beste Wahl.",
 "rtWhyPs": "nicht überprüft: Preis seit mehr als 2 Tagen unverändert",
 "rtWhySus": "nicht überprüft: deutlich unter den anderen Preisen hier",
 "rtWhyCty": "nicht überprüft: die Daten dieses Landes sind nicht aktuell",
 "rtStaleCty": "Preise nicht aktuell: {c}.",
 "rtBeyond": "Ohne Tanken liegen {n} Zapfsäulen außerhalb deiner Reichweite und werden unten nicht aufgeführt (der Plan oben kann sie nach einem Stopp trotzdem nutzen).",
 "rtNoCar": "Es wird der Standardverbrauch ({c} L/100 km) verwendet. Trage unter „Mein Auto“ deine Daten ein, damit der Plan zu deinem Auto passt.",
 "rtAbout": "etwa",
 "rtCostHead": "Fahrt insgesamt: etwa {c}.",
 "rtCostHeadU": "Fahrt insgesamt: etwa {c}, ohne die unten als unbekannt markierten Gebühren.",
 "rtCostNoFuel": "Fahrtkosten: Keine Zapfsäulenpreise in der Nähe dieser Route, daher lässt sich der Kraftstoff nicht berechnen. Die Gebühren stehen unten.",
 "rtCostFuel": "Kraftstoff etwa {c}",
 "rtCostElec": "Strom etwa {c}",
 "rtCostFares": "Überfahrts- und Mautgebühren etwa {c} (beim Betreiber prüfen)",
 "rtCostNote": "Kraftstoff ist das Benzin, das die Fahrt verbraucht, bewertet zum Literpreis aus dem Plan oben (oder zum Median der Route, wenn kein Stopp nötig ist). Für den Strom gilt dein Preis aus „Mein Auto“.",
 "rtFareItem": "{n}: {p}{e}, {b}. Der Preis wurde von Hand erfasst: beim Betreiber prüfen (gesehen {d}).",
 "rtFareUnk": "{n}: Preis unbekannt, beim Betreiber prüfen.",
 "rtFareOld": "{n}: Der zuletzt gesehene Preis ({d}) ist älter als 90 Tage und wird nicht berücksichtigt. Beim Betreiber prüfen.",
 "rtFareUnkGen": "Maut- oder Fährpreis unbekannt, beim Betreiber prüfen.",
 "rtFareOsrm": "Der Ersatz-Routenplaner meldet keine Fähren oder Mautstellen. Falls die Fahrt welche hat, beim Betreiber prüfen.",
 "rtFareNone": "Der Routenplaner hat auf dieser Route weder Fähre noch Maut gefunden.",
 "rtFaresAll": "Alle Überfahrten und Mautstellen",
 "rtFaresH": "Überfahrten und Maut",
 "rtFaresIntro": "Preise, die von Hand von den Seiten der Betreiber übernommen wurden. Sie können veraltet sein: immer beim Betreiber prüfen. Einträge, die zuletzt vor mehr als 90 Tagen gesehen wurden, sind ausgegraut und fließen nie in eine Kostenrechnung ein.",
 "rtFaresNoTrip": "Kein Fahrtpreis erfasst",
 "rtFaresSeen": "Gesehen {d}",
 "rtFaresOld": "älter als 90 Tage, nicht verwendet",
 "rtFaresSrc": "Seite des Betreibers",
 "rtFaresCond": "Bedingungen",
 "rtFaresChk": "beim Betreiber prüfen",
 "rtFaresLoading": "Preisliste wird geladen...",
 "rtFaresFail": "Die Preisliste konnte nicht geladen werden.",
 "rtAltsH": "Routen vergleichen",
 "rtMore": "Details",
 "rtMoreS": "Kostenaufstellung, weitere Tankstellen, Routenvergleich, Energie, Laden, Tipps, Annahmen",
 "rtCostNoElec": "Strom wird nicht berücksichtigt: In „Mein Auto“ ist kein Preis festgelegt.",
 "rtAltSkip": "„Günstigste“ und „Ausgewogen“ vergleichen nur Routen, bei denen alle Gebühren bekannt sind.",
 "rtAltCheap": "Günstigste",
 "rtAltBal": "Ausgewogen",
 "rtAltFast": "Schnellste",
 "rtAltColPick": "Wahl",
 "rtAltColRoute": "Route",
 "rtAltColTime": "Zeit",
 "rtAltColCost": "Kosten",
 "rtAltName": "Route {n}",
 "rtAltPlan": "Route {n} (Plan oben)",
 "rtAltFerry": "mit Fähre",
 "rtAltNoFerry": "ohne Fähre",
 "rtAltFaresUnk": "zuzüglich unbekannter Gebühren",
 "rtAltNone": "Der Routenplaner hat für diese Fahrt keine andere Route angeboten, es gibt also nichts zu vergleichen.",
 "rtAltNoBal": "Lege unter „Annahmen“ einen Wert für deine Zeit fest, um eine ausgewogene Empfehlung zu erhalten.",
 "rtAltNote": "Stopps werden wie im Plan angenommen; die Zeit schließt sie ein. Bei den Kosten fehlen Gebühren, die als unbekannt markiert sind. Alternativen, die mehr als 60 Minuten langsamer sind, werden nicht angezeigt.",
 "rtAltNoteBal": "„Ausgewogen“ rechnet deinen Zeitwert ({v} pro Stunde) zu den Kosten hinzu.",
 "rtAltDetail": "Details pro Route",
 "rtFuelDiesel": "Diesel",
 "rtFuelPetrol": "Benzin",
 "rtTankH": "Grenztipp, {a} nach {b}:",
 "rtTankBefore": "{f} ist in {a} etwa {c} Cent pro Liter günstiger. Tanke dort vor der Grenze: bis zu etwa {l} L, etwa {s} gespart, zum Beispiel bei {n} ({p}).",
 "rtTankAfter": "{f} ist in {b} etwa {c} Cent pro Liter günstiger. Der Plan hält in {a}; du könntest diesen Stopp auslassen und stattdessen in {b} tanken: etwa {l} L, etwa {s} gespart, zum Beispiel bei {n} ({p}). Die Reserve reicht auf dem Weg weiterhin.",
 "rtTankPlanned": "Der Plan hält dort bereits an.",
 "rtNoonHint": "Die Preise in Deutschland und Österreich dürfen nur um 12:00 Uhr steigen. Vor Mittag zu tanken ist meist günstiger als kurz danach.",
 "rtNoonRisen": "Der Preis ist um 12:00 Uhr womöglich gestiegen.",
 "rtStripH": "Akku und Kraftstoff auf der Fahrt",
 "rtStripBatt": "Der Akku ist bei etwa km {x} leer.",
 "rtStripBattAll": "Der Akku reicht für die ganze Fahrt.",
 "rtStripLow": "Der Kraftstoffstand ist bei etwa {l} L am niedrigsten, um km {k}.",
 "rtStripLowEnd": "Du kommst mit dem wenigsten Kraftstoff an, etwa {l} L.",
 "rtStripFlat": "Der Kraftstoffstand bleibt bei etwa {l} L.",
 "rtStripFill": "Tankstopps: {x}.",
 "rtStripNoFill": "Es ist kein Tankstopp geplant.",
 "rtStripMk": "{a} bei km {k}, etwa {l} L",
 "rtStripLegFuel": "Kraftstoff",
 "rtStripLegBatt": "Akku",
 "rtStripLegRes": "Reserve",
 "rtStripLegFill": "Tankstopp",
 "rtNavH": "Plan an deine Navigations-App senden",
 "rtNavWazeBtn": "Waze: erster Stopp",
 "rtNavGoogle": "Google Maps: alle Stopps",
 "rtNavApple": "Apple Maps: alle Stopps",
 "rtNavCopy": "Stoppliste kopieren",
 "rtNavWazeNote": "Waze nimmt immer nur ein Ziel entgegen und kann die Stopps nach dem ersten daher nicht anzeigen. Tippe nach jedem Tankstopp unten auf die nächste Etappe, oder nutze Google Maps oder Apple Maps für alle Stopps in einer Route.",
 "rtNavMax": "Links für Google Maps und Apple Maps enthalten höchstens {n} Stopps, daher werden nur die Waze-Etappen angezeigt.",
 "rtNavLegs": "Etappen für Waze",
 "rtNavLeg": "Waze: {l}, {n}",
 "rtNavFinal": "Waze: Ziel, {n}",
 "rtNavDest": "Ziel",
 "rtNavPriv": "Das sind einfache Links. Von dieser Seite wird nichts gesendet; die Koordinaten gehen erst beim Tippen an die App, die du wählst.",
 "rtNavCopied": "Stoppliste kopiert",
 "rtNavTxtH": "Tankstopps",
 "rtNavTxtLine": "{l}. {n}, {p}/L, etwa {q} L",
 "rtNavTxtDest": "Ziel: {n}",
 "rtBackup": "Falls diese Zapfsäule teurer ist, folgt die nächste etwa {k} km weiter: {n}, {p}.",
 "rtDestChg": "Ich kann am Ziel oder im Hotel laden",
 "rtDestChgH": "Eine Annahme, nicht überprüft. Wird nur für die Rückfahrt verwendet: Der Akku ist dann wieder voll. Nur für Plug-in-Hybride.",
 "rtAsmDest": "Laden am Ziel angenommen",
 "rtBack": "Bei der Rückfahrt ist der Akku mit Laden am Ziel (deine Annahme) wieder voll: etwa {k} km fährst du elektrisch und sparst damit etwa {l} L Benzin{e}. Das Laden selbst wird nicht eingerechnet.",
 "rtBackE": " (etwa {c} zum Median der Route)",
 "rtAcH": "Laden unterwegs:",
 "rtAcYes": "Ein öffentlicher AC-Stopp kann sich lohnen. {m} Minuten an einem {c}-kW-Anschluss bringen etwa {k} kWh, etwa {d} km Akkureichweite, und sparen etwa {l} L Benzin ({s}). Der Strom kostet etwa {e}, nach dem Stopp bleiben also etwa {n} übrig ({x}, mit deiner Zeit).",
 "rtAcNo": "Laden an einem öffentlichen AC-Anschluss lohnt sich meist nicht. {m} Minuten an einem {c}-kW-Anschluss bringen etwa {k} kWh, etwa {d} km Akkureichweite, und sparen etwa {l} L Benzin ({s}). Der Strom kostet etwa {e}, und der Stopp kostet mit deiner Zeit etwa {x}, es bleibt also nichts übrig.",
 "rtAcDear": "Laden an einem öffentlichen AC-Anschluss lohnt sich hier nicht: Der Strom für {m} Minuten ({e}) kostet mehr als das Benzin, das er ersetzt ({s}). Pro Kilometer gewinnt Strom nur, wenn öffentliches AC-Laden weniger als {b} pro kWh kostet.",
 "rtAcOwn": "Verwendeter Preis: {p} pro kWh, deine eigene Einstellung in „Mein Auto“.",
 "rtAcDef": "Verwendeter Preis: {p} pro kWh, eine Annahme (typischer Preis für öffentliches AC-Laden in Schweden). Ändere ihn unter „Mein Auto“, Erweiterte Einstellungen.",
 "rtDep": "Gegen {d} Uhr in {c} zu tanken ist meist günstiger: {f} lag dann etwa {p} % unter dem üblichen Niveau (unsere eigenen Preisaufzeichnungen, Ortszeit). Es geht um den Zeitpunkt des Tankens, nicht der Abfahrt. Der Effekt ist klein, und die Tankstellen unterscheiden sich.",
 "carChg": "Ladeleistung unterwegs, kW",
 "mcChgH": "Wird nur für die Bewertung des öffentlichen Ladens im Tab „Route“ verwendet. Der Santa Fe Plug-in-Hybrid lädt mit 3,6 kW. Leer lassen, wenn du unsicher bist.",
 "carAcp": "Preis für öffentliches AC-Laden (pro kWh, inkl. MwSt.)",
 "mcAcpH": "Wird nur für die Bewertung des öffentlichen Ladens verwendet. In Schweden werden 3,50 kr pro kWh angenommen, bis du deinen eigenen Preis eingibst.",
 "rtPlanH": "Tankplan",
 "rtOther": "Weitere günstige Zapfsäulen entlang der Route",
 "rtPlan0": "Kein Tankstopp nötig: Die Fahrt verbraucht etwa {l} L Benzin{e}.",
 "rtPlan1": "Ein Tankstopp: etwa {l} Liter. Kraftstoff, den du kaufst: etwa {c}.",
 "rtPlanN": "{n} Tankstopps: insgesamt etwa {l} Liter. Kraftstoff, den du kaufst: etwa {c}.",
 "rtPlanArrive": "Du kommst mit etwa {a} L an (zwischen {lo} und {hi} L).",
 "rtPlanArriveOne": "Du kommst mit etwa {a} L an.",
 "rtPlan0E": "Kein Tankstopp nötig: Die Fahrt läuft mit dem Akku (etwa {k} kWh{c}).",
 "rtPlanTime0": "Etwa {h} Fahrzeit.",
 "rtFrNoneArea": "Keine der {n} Zapfsäulen mit Preis in der Nähe der Route hat eine Preiszeit.",
 "rtPlanNone": "Kein sicherer Plan gefunden: Dein Kraftstoff und deine Reserve reichen für etwa {r} km der {d} km, und dazwischen liegt keine Zapfsäule mit vertrauenswürdigem Preis. Erhöhe den Kraftstoff beim Start, senke die Reserve oder prüfe die Zapfsäulen unten.",
 "rtPlanTime": "Etwa {h} einschließlich Stopps (jeder Stopp mit etwa {m} Min. angenommen).",
 "rtPlanRelaxed": "Die Füllmenge ist kleiner als üblich, weil das die einzige Möglichkeit ist, das Ziel zu erreichen.",
 "rtBuy": "Etwa {l} L kaufen, etwa {c}",
 "rtTankLine": "Tank: etwa {a} L bei Ankunft, etwa {b} L nach dem Tanken.",
 "rtWhyCheap": "Warum hier: etwa {d} Cent pro Liter unter dem Median der Route ({m}).",
 "rtWhyNeed": "Warum hier: Du brauchst an dieser Stelle Kraftstoff, und dies ist die günstigste Zapfsäule in Reichweite der Strecke davor.",
 "rtPlanLow": "Dein Kraftstoff beim Start ({f} L) liegt unter deiner Reserve ({r} L), daher kann kein Plan die Reserve einhalten. Erhöhe den Kraftstoff beim Start oder senke die Reserve.",
 "rtPlanUndated": "Achtung: Keine Zapfsäule mit datiertem Preis passt zu dieser Fahrt, daher stützt sich der Plan auf einen Preis ohne Zeitangabe. Prüfe den Preis an der Zapfsäule.",
 "rtWhyAge": "nicht überprüft: Preis älter als 2 Tage",
 "rtWhyUndated": "Warum hier: die beste Möglichkeit in Reichweite, aber ihr Preis hat keine Zeitangabe.",
 "rtUndated": "Preiszeit unbekannt, größere Spanne",
 "rtFrOne": "etwa {a} Std. alt",
 "rtFrRange": "{a} bis {b} Std. alt",
 "rtFrDated": "Die Preise hinter diesem Plan sind {h}.",
 "rtFrArea": "Zapfsäulen in der Nähe der Route: {d} von {n} haben eine Preiszeit; {h}.",
 "rtFrUndated": "{u} von {n} Stopps haben keine Preiszeit, daher ist ihre Spanne größer.",
 "rtFrUndatedArea": "{u} von {n} Zapfsäulen haben keine Preiszeit.",
 "rtFrNone": "Für keinen der Preise hinter diesem Plan gibt es eine Zeitangabe, daher ist die Spanne groß.",
 "rtEnBatt": "Akku: etwa {k} km elektrisch ({kwh} kWh), leer etwa bei km {x}. Danach etwa {l} L Benzin.",
 "rtEnBattAll": "Akku: deckt die gesamten {k} km elektrisch ab (etwa {kwh} kWh); bei Ankunft sind noch etwa {b} % der Ladung übrig.",
 "rtEnPetrol": "Benzin: etwa {l} L auf {d} km (etwa {c} L pro 100 km auf dieser Route).",
 "rtNoSegs": "Diesmal keine Geschwindigkeiten pro Abschnitt (Ersatz-Routenplaner): Die Energie wird mit einem Durchschnitt für die ganze Route berechnet.",
 "hq_rtWhat": "Was macht dieser Plan?",
 "ha_rtWhat": "Er startet mit dem Kraftstoff und dem Akkustand, die du eingestellt hast, fährt die Route Abschnitt für Abschnitt ab und wählt die wenigsten und günstigsten Tankstopps, bei denen deine Reserve an jeder Zapfsäule und am Ziel erhalten bleibt.",
 "hq_rtRange": "Warum eine Spanne und nicht eine einzelne Zahl?",
 "ha_rtRange": "Zapfsäulenpreise ändern sich, und manche haben keine Zeitangabe. Je älter oder unsicherer ein Preis ist, desto größer ist die Spanne darum. Auch beim Energieverbrauch gibt es einen Puffer von 10 Prozent. Das sind Schätzungen, deshalb zeigen wir eine Spanne.",
 "hq_rtMin": "Warum nicht für nur wenige Liter anhalten?",
 "ha_rtMin": "Ein Stopp kostet Zeit. Der Plan hält nur an, wenn es nötig ist oder wenn er echtes Geld spart, und kauft dann mindestens etwa ein Drittel des Tanks. Nur wenn eine kleine Füllmenge die einzige Möglichkeit ist, das Ziel zu erreichen, erlaubt er weniger und weist darauf hin.",
 "rtHow": "So wird dieser Plan berechnet",
 "rtH1": "Die Energie wird für jeden Abschnitt der Route berechnet (vom Routing-Server), anhand der Geschwindigkeit auf dem jeweiligen Abschnitt. Zuerst wird der Akku genutzt, danach Benzin. Fähren verbrauchen keine Energie. Steigungen sind nicht berücksichtigt.",
 "rtH2": "Der Plan geht von {m} Prozent mehr Energieverbrauch aus als in der Schätzung, damit deine Reserve reicht. Die Ankunftsreichweite oben zeigt die Schätzung mit und ohne diesen Puffer.",
 "rtH3": "Ein Stopp kauft mindestens etwa {l} L, außer er ist die einzige Möglichkeit, das Ziel zu erreichen. Jeder Stopp zählt als etwa {m} Minuten und {e} Aufwand, deshalb bevorzugt der Plan weniger Stopps. Es werden höchstens 3 Stopps geplant.",
 "rtH4": "Einfluss der Geschwindigkeit: Der Teil des Energieverbrauchs, der durch den Luftwiderstand entsteht, wächst mit dem Quadrat der Geschwindigkeit; {v} km/h ist der Bezugswert. Das ist eine Faustregel und nicht für dein Auto gemessen. Langsame Abschnitte (Stop-and-go) werden so gerechnet, als wären sie mit 70 km/h gefahren, denn auch Anhalten und Anfahren kostet Energie.",
 "rtH5": "Preisspanne: von plus/minus {a} Cent pro Liter bei einem Preis, der wenige Stunden alt ist, bis zu plus/minus {b} Cent, wenn der Preis keine Zeitangabe hat. Diese Spannen sind Schätzungen, bis echte Preisänderungen gemessen wurden. Preise, die älter als 48 Stunden sind, werden für den Plan nicht verwendet und gelten nie als beste Wahl.",
 "rtSegH": "Straßenart",
 "rtSegSpd": "Durchschnittsgeschwindigkeit",
 "rtSegShare": "Anteil an der Energie",
 "rtSegFast": "Schnelle Straßen (ab 90 km/h)",
 "rtSegMid": "60 bis 90 km/h",
 "rtSegSlow": "Unter 60 km/h",
 "rtSegFerry": "Fähre",
 
 "rtAsmIntro": "Ändere diese Werte, um zu sehen, wie der Plan reagiert. Es sind deine eigenen Entscheidungen oder Schätzungen, und sie bleiben in deinem Browser.",
 "rtAsmFuel": "Start mit {f} % Kraftstoff",
 "rtAsmBatt": "und {b} % Akku",
 "rtAsmSpd": "Autobahn mit {s} km/h",
 "rtAsmSpdAuto": "Geschwindigkeit laut Route",
 "rtAsmVot": "deine Zeit {v}/Std.",
 "rtAsmVotNo": "Zeit nicht berücksichtigt",
 "rtSpeed": "Reisegeschwindigkeit auf der Autobahn",
 "rtSpeedAuto": "Laut Route",
 "rtSpeedH": "Schneller fahren verbraucht mehr Energie und spart Zeit. Das ist eine Schätzung nach einer physikalischen Faustregel (der Luftwiderstand wächst mit dem Quadrat der Geschwindigkeit), nicht für dein Auto gemessen. Sie ändert nur Autobahnabschnitte. Halte dich an die örtlichen Geschwindigkeitsbegrenzungen: Die Zahlen dienen nur zum Vergleich.",
 "rtSpAuto": "Wähle eine Geschwindigkeit, um zu sehen, was sie im Vergleich zu den Geschwindigkeiten auf der Route spart oder kostet.",
 "rtSpSlow": "Mit {s} km/h auf Autobahnabschnitten: etwa {m} Min. länger und etwa {e} weniger Energiekosten, das sind etwa {h} pro eingesetzter Stunde Zeit (Schätzung).",
 "rtSpFast": "Mit {s} km/h auf Autobahnabschnitten: etwa {m} Min. kürzer und etwa {e} mehr Energiekosten, das sind etwa {h} pro gesparter Stunde (Schätzung).",
 "rtSpVotYes": "Du bewertest eine Stunde mit {v}, das ist weniger, daher lohnt sich langsameres Fahren.",
 "rtSpVotNo": "Du bewertest eine Stunde mit {v}, das ist mehr, daher lohnt sich langsameres Fahren nicht.",
 "rtSpVotYesF": "Du bewertest eine Stunde mit {v}, das ist mehr, daher lohnt sich schnelleres Fahren.",
 "rtSpVotNoF": "Du bewertest eine Stunde mit {v}, das ist weniger, daher lohnt sich schnelleres Fahren nicht.",
 "rtSpNone": "Diese Route hat keinen Autobahnabschnitt, daher macht die Geschwindigkeit keinen Unterschied.",
 "rtSpNoSegs": "Für den Geschwindigkeitsvergleich wird die Route vom Valhalla-Server benötigt, der diesmal nicht geantwortet hat.",
 "rtVot": "Was eine Stunde deiner Zeit wert ist",
 "rtVotOff": "Nicht berücksichtigt",
 "rtVotH": "Wird bei der Wahl der Stopps verwendet: Ein Stopp kostet etwa 10 Minuten plus den Umweg. Lass „Nicht berücksichtigt“ eingestellt, wenn du nur den günstigsten Plan willst.",
 "tfTitle": "Meinen echten Strompreis berechnen (optional)",
 "tfIntro": "Du weißt nicht, was du pro kWh zahlst? Trage die Beträge aus deiner Stromrechnung ein, dann berechnen wir ihn. Die Felder enthalten ein Beispiel; ändere, was abweicht. Nur auf diesem Gerät gespeichert.",
 "tfArea": "Dein Preisgebiet (SE1 bis SE4)",
 "tfVar": "Zusätzliche Kosten pro kWh von deinem Stromanbieter",
 "tfMarkup": "Aufschlag des Stromanbieters pro kWh",
 "tfDisc": "Dein Rabatt pro kWh",
 "tfRetFee": "Monatsgebühr des Stromanbieters (wenn nicht erlassen)",
 "tfDiscUntil": "Rabatt gültig bis",
 "tfFeeUntil": "Monatsgebühr erlassen bis",
 "tfTransfer": "Netzentgelt pro kWh (Stromübertragung)",
 "tfTax": "Energiesteuer pro kWh",
 "tfGrid": "Netzabonnement pro Monat",
 "tfVat": "MwSt. (%)",
 "tfKwh": "Stromverbrauch pro Monat (kWh)",
 "tfReset": "Auf Beispiel zurücksetzen",
 "tfMarg": "Basiert auf einem Spotpreis von {s} ohne MwSt. ({w}).",
 "tfFixed": "Ohne Spotpreisdaten ist nur der feste Teil bekannt: {v} pro kWh inkl. MwSt. zusätzlich zu (Spot + variable Kosten) × MwSt.",
 "tfFormula": "Preis einer weiteren kWh = (Spot + variable Kosten) × (1 + MwSt.) + (Aufschlag − Rabatt + Netzentgelt + Steuer) × (1 + MwSt.). Monatsgebühren sind darin nicht enthalten; sie fließen nur in den Durchschnitt mit allen Kosten ein.",
 "tfSpotNext": "der Durchschnitt der veröffentlichten Tage",
 "tfSpotMonth": "der Durchschnitt von {m}",
 "tfEnds": "Der Rabatt und die erlassene Gebühr des Stromanbieters enden nach {d}: Spätere Monate in der Vorschau werden ohne sie berechnet.",
 "opPart": "Teilweise bekannt: {k} von {n} Tagen dieses Monats haben schon Preise und werden mit der Schätzung gemischt.",
 "evAtT": "Diese Werte gelten für {t} °C Außentemperatur.",
 "spTitle": "Strom-Börsenpreis in {c}",
 "spIntro": "Großhandelspreis (Day-ahead) von der Strombörse, pro kWh. Er enthält weder Mehrwertsteuer noch Netzentgelte oder Steuern, deine Rechnung ist also höher. Das Tarifmodell „Meinen echten Strompreis berechnen“ gilt nur für Schweden.",
 "spZone": "Preiszone",
 "spNone": "Für diese Zone gibt es noch keine Preisdaten.",
 "spDay": "Durchschnitt {a} pro kWh.",
 "spCheap": "Günstigste {n} Stunden: {a} bis {b}, etwa {p} pro kWh.",
 "spMonths": "Ungefähr, wie sich der Börsenpreis in den nächsten 12 Monaten entwickeln kann",
 "spEst": "Eine Schätzung aus dem Durchschnitt der letzten 12 Monate. Keine Prognose und kein Versprechen; die Spanne ist die übliche Streuung.",
 "spNoHist": "Die 12-Monats-Schätzung erscheint, sobald ein volles Jahr Verlauf geladen ist.",
 "spSrc": "Quelle: ENTSO-E Transparency Platform, Zone {z}, aktualisiert {d}.",
 "spIntroSe": "Großhandelspreis (Day-ahead) von der Strombörse, pro kWh, ohne Mehrwertsteuer, Netzentgelte und Steuern. Wähle oben ein Elektro- oder Plug-in-Auto, um daraus deinen echten Preis zu berechnen.",
 "opTitle": "Wann ist Strom günstig?",
 "opNone": "Noch keine Preisdaten. Dieser Bereich füllt sich, sobald die Strompreisdatei veröffentlicht wird.",
 "opNoArea": "Die Preisdaten enthalten nichts für das Gebiet {a}. Wähle in Schritt 2 ein anderes Gebiet.",
 "opLoading": "Preise werden geladen…",
 "opDays": "Die nächsten Tage",
 "opMonths": "Was Strom in den nächsten 12 Monaten ungefähr kosten kann",
 "opEst": "Eine grobe Schätzung: der Durchschnitt der letzten 12 Monate, für die nächsten Monate zum jüngsten Monat hin gezogen, mit deinem Tarif gerechnet. Es ist kein Versprechen. Die Linie zeigt die Schätzung; der umrahmte Teil ist eine Spanne, in der etwa 9 von 10 vergangenen Monaten lagen (nur 3 Jahre Daten, also grob, und Wintermonate können weit darüber liegen). Ab dem vierten Monat wird nur die Spanne gezeigt.",
 "opMonthsNo": "keine früheren Daten",
 "opSrc": "Börsenpreise von {s}, Gebiet {a}, aktualisiert {d}.",
 "opSpot": "Wenn der Börsenpreis beträgt",
 "opPerKwh": "Du zahlst pro kWh",
 "opPer100": "100 km kosten",
 "opBreak": "Bei einem Benzinpreis von {p} pro Liter ist das Fahren mit dem Akku günstiger als mit Benzin, solange der Börsenpreis unter {s} pro kWh bleibt.",
 "opDrive": "Bei {d} km pro Tag: etwa {c} pro Monat im {m}.",
 "opYear": "Nächste 12 Monate: etwa {c} bei {d} km pro Tag (zuerst Akku, dann Benzin).",
 "evFc": "Zu Hause, geschätzter Preis",
 "evFcMonth": "Welcher Monat?",
 "evFcNote": "Schätzung für {m}: {p} pro kWh inkl. MwSt. Basiert auf dem Durchschnitt der letzten 12 Monate und kann deshalb um etwa 40 bis 60 % danebenliegen.",
 "evFcNow": "Der heutige Börsenpreis ergäbe {p} pro kWh.",
 "mxTitle": "Wetter: Kälte verkürzt die elektrische Reichweite",
 "mxTemp": "Welche Temperatur sollen wir verwenden?",
 "mxAuto": "Wetter in meiner Nähe",
 "mxManual": "Ich gebe eine Temperatur ein",
 "mxTempIn": "Temperatur (°C)",
 "mxT": "Verwendet werden {t} °C ({s}).",
 "mxSrc_forecast": "heutige Vorhersage an deinem Standort",
 "mxSrc_normal": "typisch für diesen Monat an deinem Standort",
 "mxSrc_manual": "von dir eingegeben",
 "mxSrc_none": "unbekannt",
 "mxNone": "Noch kein Wetter, daher gehen die Werte von mildem Wetter aus (etwa 20 Grad).",
 "mxPos": "Verwendeter Standort: {p} (auf 0,1 Grad gerundet).",
 "mxPosUpd": "Meinen aktuellen Standort verwenden",
 "mxPrivShort": "Für das Wetter senden wir deinen Standort, auf 0,1 Grad gerundet, an den Wetterdienst Open-Meteo. Es wird nichts gesendet, bevor du auf die Schaltfläche tippst.",
 "mxAllow": "Heutiges Wetter abrufen",
 "mxTrip": "Fahrt",
 "mxEl": "Mit Akku",
 "mxPet": "Benzinverbrauch",
 "mxKm": "{k} km",
 "mxL": "{l} L",
 "mxBand": "Für 100 km liegen die wahrscheinlichen Kosten bei {lo} bis {hi}.",
 "mxDaily": "Wie weit fährst du an einem normalen Tag (km)?",
 "mxDay": "Bei {d} km pro Tag deckt der Akku bei {t} °C etwa {s} Prozent deiner Fahrten ab, und Kraftstoff und Strom zusammen kosten etwa {m} pro Monat.",
 "mxNeed": "Für die Fahrtkosten fehlt noch: {x}.",
 "mxHow": "So wird das berechnet (technisch)",
 "mxH1": "Die elektrische Reichweite wird mit 75 % des offiziellen Werts (WLTP) bei 20 °C angesetzt, wie auch im Fahrtplaner. Elektrische km sind der kleinere Wert aus Fahrtlänge und elektrischer Reichweite bei der Außentemperatur. Den Rest fährt der Verbrennungsmotor mit dem Verbrauch im Ladungserhaltungsbetrieb. Die Kosten pro 100 km sind immer die Mischung aus beidem, nie rein elektrisch. Der Strom wird an der Steckdose gerechnet, einschließlich Ladeverlust.",
 "mxH2": "Temperatur: Im Verhältnis dazu beträgt die elektrische Reichweite etwa 80 % bei 0 °C und 75 % bei -10 °C (der Motor hilft beim Heizen des Innenraums und verbrennt etwas Benzin, während der Akku noch genutzt wird) sowie 100 % bei 20 °C. Über 25 °C kostet die Klimaanlage bis zu 18 % der Reichweite. Sobald der Akku leer ist, liegt der Benzinverbrauch bei starker Kälte bis zu 20 % höher.",
 "mxH3": "Unsicherheit: Die Kurve ist eine technische Schätzung aus Tests von Elektroautos und Plug-in-Hybriden, nicht an deinem Auto gemessen. Rechne bei mildem Wetter mit etwa ±5 % Reichweite und unter -10 °C mit ±15 %. Geschwindigkeit, Fahrstil, Vorheizen am Ladekabel und Sitzheizung sind nicht enthalten. Das Vorheizen aus dem Netz spart im Winter am meisten.",
 "mxH4": "Typischer Tag: Wenn die Tagesstrecken schwanken und du jede Nacht lädst, beträgt der Anteil der mit Akku gefahrenen km 1 − exp(−Reichweite ÷ km pro Tag). Für die kommenden Monate wird jeder Tag der letzten 5 Jahre durch die Kurve gerechnet und dann der Durchschnitt gebildet. Wo keine Historie vorliegt, wird für alle Monate eine einzige Temperatur verwendet.",
 "rtTemp": "Temperaturanpassung: {t} °C ({s}). Elektrische Reichweite, kWh und Benzinverbrauch folgen derselben Kurve wie unter „Mein Auto“.",
 "tabTrip": "Fahrt",
 "tabCar": "Mein Auto",
 "segPrices": "Preise",
 "segBorder": "Grenztanken",
 "moreFuels": "Mehr",
 "locateMe": "Meinen Standort verwenden",
 "zoomIn": "Vergrößern",
 "zoomOut": "Verkleinern",
 "cheapView": "Günstigste im Ausschnitt",
 "lgBands": "Preisklassen auf der Karte",
 "startPromise": "Finde den günstigsten Kraftstoff in deiner Nähe.",
 "startNearby": "In der Nähe",
 "startSkip": "Überspringen",
 "fullMethod": "Vollständige Methodik",
 "noPriceRep": "Kein Preis gemeldet",
 "vehSet": "Stelle dein Auto für Kostenschätzungen ein",
 "vehNoPrice": "Kein Preis für deinen Kraftstoff an dieser Tankstelle.",
 "vehFuel": "100 km mit Kraftstoff hier: {v}",
 "vehElec": "100 km elektrisch: {v}",
 "vehMore": "Trage unter „Mein Auto“ den Verbrauch ein, um Kosten zu schätzen",
 "actReport": "Melden",
 "nbTitle": "Weitere Möglichkeiten in der Nähe",
 "nbSame": "gleicher Preis",
 "facTitle": "Einrichtungen in der Nähe",
 "facErr": "Einrichtungen konnten nicht geladen werden: Der Kartendatendienst ist langsam oder ausgelastet.",
 "facRetry": "Erneut versuchen",
 "facNone": "Im Umkreis von 200 m wurde nichts gefunden.",
 "fac_food": "Essen & Trinken",
 "fac_shops": "Geschäfte",
 "fac_toilets": "Toiletten",
 "fk_cafe": "Café",
 "fk_restaurant": "Restaurant",
 "fk_fast_food": "Fast Food",
 "fk_convenience": "Kiosk-Shop",
 "fk_supermarket": "Supermarkt",
 "fk_kiosk": "Kiosk",
 "fk_toilets": "Toiletten",
 "vehFind": "Wähle dein Automodell",
 "vehSearch": "Marke oder Modell eingeben, z. B. Santa Fe",
 "vehCustom": "Mein Auto ist nicht aufgeführt",
 "vehNone": "Kein Treffer - Suche löschen",
 "vehPetrol": "Meistverkauft in Europa: Benzin (inkl. Hybride)",
 "vehDiesel": "Meistverkauft in Europa: Diesel",
 "vehPhev": "Meistverkauft in Europa: Plug-in-Hybrid",
 "vehHyundai": "Hyundai (alle Modelle)",
 
 "vehExample": "Wir haben die Felder unten mit den offiziellen Herstellerangaben ausgefüllt. Prüfe sie anhand der Papiere deines Autos; offizielle Werte sind meist etwas besser als im Alltag.",
 "vehApprox": "Einige Werte sind ungefähr.",
 
 "mcSumAria": "Zusammenfassung",
 "mcS1": "Dein Auto",
 "mcS1i": "Wähle dein Modell, dann füllen wir die Details aus. Wenn dein Auto nicht aufgeführt ist, gib die Werte selbst ein.",
 "mcS2": "Dein Strompreis",
 "mcS2i": "Diese Zahl entscheidet über das Ergebnis. Du findest sie auf deiner Rechnung.",
 "mcS3": "Ergebnis: Laden oder Tanken?",
 "mcS3i": "Was 100 km mit Strom und mit Benzin kosten und was eine Fahrt kostet.",
 "mcS3wait": "Warten auf Schritt 1 und 2.",
 "mcS4i": "Plane dein Laden: die günstigsten Stunden in den nächsten Tagen und ein grober Überblick über 12 Monate.",
 
 "mcTankH": "Die meisten Autos: 40 bis 60 Liter. Oder tippe auf eine Schnellauswahl:",
 "mcConsH": "Beispiel: 7 bedeutet, dass das Auto 7 Liter Benzin für 100 km braucht. Bei einem Plug-in-Hybrid nimm den Wert für leeren Akku.",
 "mcBattH": "kWh ist eine Energieeinheit, wie Liter beim Kraftstoff. Plug-in-Hybride haben etwa 10 bis 25 kWh.",
 "mcRangeH": "Der offizielle Wert. Im Alltag erreichst du weniger, im Winter deutlich weniger; die Ergebnisse unten berücksichtigen das.",
 "mcElecH": "Du findest ihn auf deiner Stromrechnung. In Schweden liegt er bei etwa 1,50 bis 3,50 SEK pro kWh inkl. Netzentgelt und Steuer. Unsicher? Berechne ihn unten.",
 "mcEffH": "Standard: 87. Beim Laden geht etwas Strom als Wärme verloren; 87 bedeutet, dass etwa 13 Prozent verloren gehen.",
 "vehSrc": "Quelle: {s}.",
 "mcMissBatt": "Akkugröße",
 "mcMissRange": "Reichweite bei vollem Akku",
 "mcMissCons": "Benzinverbrauch",
 "mcMissElec": "dein Strompreis (Schritt 2)",
 "mcMissPub": "ein Preis für öffentliches Laden",
 "mcMissFc": "Prognosepreise",
 "mcMissPet": "Benzinpreise in deiner Nähe",
 "mcDefKm": "Standard: 100 km",
 "mcDefDkm": "Standard: 40 km",
 "mcReset": "Zurücksetzen",
 "mcHomeUse": "Es gilt dein Preis zu Hause aus Schritt 2: {p} pro kWh.",
 "mcHomeNone": "Gib oben in das Feld ein, was du zu Hause zahlst, um das Ergebnis zu sehen.",
 "mcVerE": "Laden ist günstiger. Auf 100 km sparst du etwa {s}.",
 "mcVerP": "Tanken ist gerade günstiger. Auf 100 km spart dir Benzin etwa {s}.",
 "mcVerS": "Laden und Tanken kosten etwa gleich viel.",
 "mcPer100": "pro 100 km",
 "mcTripLine": "Eine Fahrt von {k} km kostet mit deinem Auto etwa {e} (zuerst Akku, dann Benzin), gegenüber {p} nur mit Benzin.",
 "mcYouPay": "Du zahlst {u} pro kWh.",
 "mxIntro": "Bei Kälte hält der Akku weniger km, daher läuft ein größerer Teil der Fahrt mit Benzin.",
 "mxNoneM": "Gib eine Temperatur ein, sonst gehen die Werte von mildem Wetter aus (etwa 20 Grad).",
 "mxTripH": "Was kostet eine Fahrt?",
 "mxTripI": "Kurze Fahrten laufen meist mit dem Akku. Auf längeren Fahrten übernimmt der Benzinmotor den Rest.",
 "mxCostT": "Kosten",
 "mxCost100": "Kosten für 100 km",
 "mxDay0": "Bei {d} km pro Tag deckt der Akku etwa {s} Prozent deiner Fahrten ab, und Kraftstoff und Strom zusammen kosten etwa {m} pro Monat.",
 "hq_kwh": "Was ist eine kWh?",
 "ha_kwh": "Eine kWh (Kilowattstunde) ist die Einheit, in der Strom verkauft wird, wie ein Liter Benzin. Beispiel: Der Akku eines Santa Fe fasst etwa 14 kWh. Bei 2,50 SEK pro kWh kostet eine volle Ladung etwa 35 SEK.",
 "hq_range": "Was ist die Reichweite, und was ist WLTP?",
 "ha_range": "Die Reichweite gibt an, wie weit das Auto mit vollem Akku fährt, bevor der Benzinmotor hilft. WLTP ist der offizielle Test hinter dem Wert; im Alltag ist es meist etwas weniger. Beispiel: Santa Fe Plug-in-Hybrid, offiziell 54 km, im Alltag etwa 41 km.",
 "hq_price": "Wo finde ich meinen Strompreis?",
 "ha_price": "Auf deiner Stromrechnung oder bei deinem Stromanbieter. Nimm den Gesamtpreis pro kWh inkl. Netzentgelt, Steuer und MwSt. Wenn du nur den Preis des Stroms selbst kennst, öffne unten „Meinen echten Strompreis berechnen“. Beispiel: 2,50 SEK pro kWh.",
 "hq_loss": "Was ist der Ladewirkungsgrad?",
 "ha_loss": "Beim Laden geht etwas Strom als Wärme verloren. Wenn du 10 kWh aus der Steckdose beziehst, kommen beim Standardwert von 87 Prozent etwa 8,7 kWh im Akku an.",
 "hq_break": "Was ist der Break-even-Preis?",
 "ha_break": "Das ist der Strompreis, bei dem Laden und Tanken pro km gleich viel kosten. Darunter ist Laden günstiger. Beispiel: Ein Santa Fe mit Benzin zu etwa 16 SEK pro Liter erreicht den Break-even bei etwa 5,4 SEK pro kWh.",
 "hq_weather": "Welche Daten werden gesendet?",
 "hq_spot": "Was ist der Börsenpreis (Spotpreis)?",
 "ha_spot": "Der Spotpreis ist der Stundenpreis an der Strombörse, vor Netzentgelt, Steuer und MwSt. Die hier gezeigten Preise enthalten zusätzlich Netzentgelt, Steuer und MwSt. aus deinem Tarif (dem Beispieltarif, bis du ihn in Schritt 2 änderst), daher können sie höher sein als der Preis, den du eingegeben hast.",
 "hq_area": "Was ist ein Preisgebiet?",
 "ha_area": "Schweden hat vier Strompreisgebiete, SE1 (Norden) bis SE4 (Süden). Auf deiner Stromrechnung steht deines.",
 "hq_95": "Was ist Super 95?",
 "ha_95": "Normales Benzin mit 95 Oktan, die häufigste Sorte. Der Vergleich nutzt den Preis dieser Sorte.",
 "hq_cold": "Wie Kälte die Kosten verändert",
 "hq_whatif": "Was, wenn sich der Strompreis ändert?",
 "hq_formula": "Formel anzeigen",
 "tfFieldsNote": "Beträge gelten pro kWh und ohne MwSt., sofern nichts anderes angegeben ist.",
 "tfHead": "Deine nächste kWh kostet gerade etwa {v} inkl. MwSt.",
 "tfAll2": "Über einen Monat mit allen Fixkosten gemittelt (bei {k} kWh im Monat) zahlst du etwa {a} pro kWh.",
 "tfUse": "{v} als meinen Preis verwenden",
 "tfEx": "Diese Felder enthalten noch den Beispieltarif, daher ist auch dieser Preis nur ein Beispiel.",
 "opDaysI": "Die Preise für die nächsten Tage stammen von der Strombörse. Wer in den günstigsten Stunden lädt, spart Geld.",
 "opWin": "die günstigste Zeit zum Laden ist {a} bis {b}, etwa {p} pro kWh. Eine volle Ladung (etwa {k} kWh) kostet dann etwa {c}.",
 "opSel": "{a} pro kWh inkl. MwSt. (meist {l} bis {h}).",
 "mcYour": "dein {m}",
 "mcYourCar": "dein Auto",
 "mcSum_nocar": "Wähle zuerst dein Auto. Das dauert etwa eine Minute, dann können wir dir sagen, ob Laden oder Tanken günstiger ist.",
 "mcBtn_car": "Mein Auto wählen",
 "mcSum_needcar": "Dein Auto ist fast eingestellt. Es fehlt noch: {x}.",
 "mcBtn_fill": "Fehlendes ausfüllen",
 "mcSum_needelec": "Dein Auto ist eingestellt. Eine Angabe fehlt: was du zu Hause für Strom zahlst.",
 "mcBtn_elec": "Strompreis eingeben",
 "mcSum_needpet": "Wir sehen noch keine Benzinpreise in deiner Nähe und können deshalb nicht vergleichen. Verschiebe die Karte an einen Ort mit Tankstellen oder tippe auf der Karte auf „Meinen Standort verwenden“.",
 
 "mcSum_petrolOnly": "Dein Benzin-Auto kostet bei den Preisen in der Nähe etwa {p} pro 100 km.",
 "mcSum_e": "Mit Strom kostet {car} gerade etwa {e} pro 100 km. Mit Benzin kostet es etwa {p}. Laden ist günstiger, solange du weniger als {b} pro kWh zahlst.",
 "mcSum_p": "Gerade ist Benzin günstiger: etwa {p} pro 100 km gegenüber {e} mit Strom. Strom wäre unter {b} pro kWh im Vorteil.",
 "mcSum_s": "Gerade kosten Strom und Benzin für {car} etwa gleich viel: etwa {e} pro 100 km. Laden ist unter {b} pro kWh günstiger.",
 "mcSum_cold": "Diese Werte gelten für {t} °C Außentemperatur: Bei Kälte schafft der Akku weniger km.",
 "mcSum_trust": "Basiert auf den Benzinpreisen der 5 nächsten Tankstellen und dem Ladepreis, der in dieser Antwort verwendet wurde.",
 "mcProg": "Schritt {n} von 4: {x}",
 "mcProgX1": "Auto wählen",
 "mcProgX2": "Strompreis eingeben",
 "mcProgX3": "Benzinpreise in deiner Nähe abrufen",
 "mcSt_done": "Erledigt",
 "mcSt_todo": "Eingabe nötig",
 "mcSt_wait": "Wartet",
 "mcSt_ready": "Bereit",
 "mcAdv": "Erweiterte Einstellungen",
 "mcAdvStd": "Alles ist Standard",
 "mcAdvChg": "Du hast geändert: {x}",
 "mcNmKm": "Fahrtlänge",
 "mcNmEff": "Ladewirkungsgrad",
 "mcNmCard": "Kartengebühr",
 "mcApp": "App-Einstellungen",
 "trdLine": "Meist am günstigsten: {x}",
 "trd_night": "nachts",
 "trd_morning": "morgens",
 "trd_afternoon": "nachmittags",
 "trd_evening": "abends",
 "stMore": "Mehr",
 "stMoreS": "Kraftstoffkosten für dein Auto, Einrichtungen, lohnt sich die Fahrt, Quellen und Alter",
 "mcDet": "Details",
 "mcDetS": "Temperatur, Fahrtkosten, Preise in der Nähe, Stromtarif, erweiterte Einstellungen",
 "mcAppS": "Sprache, Darstellung, Währung, Navigations-App, Adressvorschläge",
 "mcBev": "{m} fährt nur mit Strom oder Wasserstoff, daher gibt es kein Benzin zum Vergleichen. Dieser Tab ist für Plug-in-Hybride.",
 "mcSt_assumed": "Angenommen",
 "mcPayPub": "Du zahlst {u} pro kWh an der öffentlichen Ladesäule.",
 "mcPayAssume": "Wir nehmen {u} pro kWh an (typisches öffentliches Schnellladen). Gib in Schritt 2 deinen eigenen Preis ein, um eine genaue Antwort zu erhalten.",
 "mcPayFc": "Schätzung nach früheren Jahren: {u} pro kWh. Der echte Preis kann höher oder niedriger sein.",
 "opWhy": "Diese Preise sind der Börsenpreis der jeweiligen Stunde plus Netzentgelt, Steuer und MwSt. aus dem Tarif in Schritt 2, daher können sie stark von dem einzelnen Preis abweichen, den du eingegeben hast.",
 "opYouLess": "Dein eigener Preis beträgt {u} pro kWh. Die günstigsten Stunden oben liegen etwa {d} pro kWh darunter.",
 "opYouMore": "Dein eigener Preis beträgt {u} pro kWh. Die günstigsten Stunden oben liegen etwa {d} pro kWh darüber.",
 "opAbove": "Selbst in den günstigsten Stunden kostet Laden mehr als den Break-even-Preis von {b} pro kWh, daher ist Benzin in diesen Stunden günstiger.",
 "opEstWhy": "Berechnet aus dem Börsenpreis und dem Tarif in Schritt 2, daher können die Werte vom eingegebenen Preis abweichen.",
 "ha_formula": "Preis einer weiteren kWh = (Spot + variable Kosten) × (1 + MwSt.) + (Aufschlag − Rabatt + Netzentgelt + Steuer) × (1 + MwSt.). Monatsgebühren sind darin nicht enthalten; sie fließen nur in den Durchschnitt mit allen Kosten ein.",
 "chgChip": "Ladesäulen (Typ 2)",
 "chgZoom": "Zoome näher an eine Stadt heran, um Ladesäulen zu sehen.",
 "chgNoData": "Für {c} gibt es noch keine Daten zu Ladesäulen.",
 "chgCap": "Angezeigt werden die {n} Ladesäulen, die der Kartenmitte am nächsten sind. Zoome hinein, um mehr zu sehen.",
 "chgLoadFail": "Ladesäulen konnten nicht geladen werden. Bitte später erneut versuchen.",
 "chgPost": "Ladesäule",
 "chgOp": "Betreiber",
 "chgOpUnk": "Nicht angegeben",
 "chgPower": "Leistung",
 "chgKwVal": "{k} kW",
 "chgKwNone": "nicht angegeben",
 "chgKwLow": "bis 7 kW",
 "chgKwMid": "8 bis 22 kW",
 "chgKwHigh": "über 22 kW",
 "chgPoints": "Anschlüsse",
 "chgParking": "Parken",
 "chgCar": "Dein Auto lädt mit bis zu {c} kW.",
 "chgCarFast": "Eine schnellere Ladesäule lädt es nicht schneller.",
 "chgParkYes": "Parkgebühr: Laut Quelle gibt es eine.",
 "chgParkHint": "Parkgebühr: Der Text der Quelle deutet eine an (nicht überprüft).",
 "chgParkNone": "Parkgebühr: in der Quelle nicht angegeben.",
 "chgTagFree": "Kostenlos, laut Text der Quelle",
 "chgTagCard": "Ladekarte oder App nötig",
 "chgTagNotice": "Betreiber vorher informieren",
 "chgTagPay": "Vor Ort bezahlen",
 "chgTagTether": "Kabel fest an der Ladesäule",
 "chgTagH24": "Rund um die Uhr geöffnet, laut Quelle",
 "chgListed": "Stand der Angaben: {d}. Die aktuelle Verfügbarkeit (frei, belegt, defekt) wird hier nicht angezeigt.",
 "chgNote": "Hinweis der Quelle (nicht überprüft): „{n}“",
 "chgVer": "Zuletzt überprüft {y}.",
 "chgStale": "Diese Daten sind {d} Tage alt und möglicherweise veraltet.",
 "chgPrFree": "Kostenlos. Das steht im Text der Quelle; prüfe das Schild an der Ladesäule.",
 "chgPrOwn": "Dein eigener Preis: {p} pro kWh (aus „Mein Auto“). Start- und Parkgebühren sind nicht enthalten.",
 "chgPrList": "Listenpreis {f}etwa {p} pro kWh{s}. Beim Betreiber prüfen. Gesehen {d}.",
 "chgPrStart": ", zuzüglich {s} Startgebühr",
 "chgPrNoStart": ", Startgebühr nicht veröffentlicht",
 "chgPrOld": "Zuletzt gesehen {d}, vor mehr als 90 Tagen: etwa {p} pro kWh. Wird in der Schätzung nicht verwendet. Beim Betreiber prüfen.",
 "chgPrNone": "Preis nicht veröffentlicht.",
 "chgFrom": "ab ",
 "chgMemSub": "Mit Abonnement: etwa {p} pro kWh (nicht in der Schätzung verwendet).",
 "chgMemReg": "Mit Registrierung oder der App des Betreibers: etwa {p} pro kWh (nicht in der Schätzung verwendet).",
 "chgIdleU": "Blockiergebühr: {a} nach {m} Min., pro Minute oder pro Ladevorgang nicht angegeben.",
 "chgIdleMin": "Blockiergebühr: {a} pro Minute nach {m} Min.",
 "chgIdleSes": "Blockiergebühr: {a} nach {m} Min.",
 "chgTime": "Ein voller Akku ({k} kWh) braucht etwa {h}.",
 "chgCostEst": "Geschätzte Kosten: etwa {c}{x}.",
 "chgCostFree": "Geschätzte Kosten: kostenlos, laut Quelle.",
 "chgCostNone": "Keine Kostenschätzung, weil der Preis nicht veröffentlicht ist.",
 "chgCostOld": "Keine Kostenschätzung, weil der Listenpreis zu alt ist.",
 "chgCostRange": "{a} bis {b}",
 "chgCostStart": ", einschließlich Startgebühr",
 "chgCostIdle": ", einschließlich Blockiergebühr",
 "chgNoBatt": "Lege unter „Mein Auto“ deine Akkugröße fest, um eine Kostenschätzung zu sehen.",
 "chgNoCarKw": "Lege unter „Mein Auto“ die Ladeleistung deines Autos fest, um die Ladezeit zu sehen.",
 "chgNav": "Navigieren",
 "chgDetails": "Details",
 "chgSrc": "Daten: {a}. Preise gehören nicht zu diesen Daten: Sie stammen aus unserer eigenen, datierten Tabelle mit Listenpreisen.",
 "acSet": "Adressvorschläge von einem Online-Dienst",
 "acOn": "An",
 "acOff": "Aus",
 "acPriv": "Vorschläge für Orte aus deinen eigenen Daten funktionieren ohne Dienst. Für Adressen werden deine Eingabe und deine gerundete Kartenposition an photon.komoot.io (OpenStreetMap-Daten) gesendet. Schalte die Funktion aus, damit alles auf deinem Gerät bleibt.",
 "acCity": "Ort",
 "acStation": "Tankstelle",
 "acAddr": "Adresse",
 "acFoot": "Adressvorschläge: photon.komoot.io, OpenStreetMap-Daten. In den Einstellungen abschaltbar.",
 "rtShBusy": "Eine Routensuche läuft gerade. Öffne den Link erneut, wenn sie beendet ist.",
 "mcElecW": "Das wirkt für Euro hoch. Wenn du Kronen eingegeben hast, ändere die Währung neben dem Feld.",
 "chgSumN": "Dein Akku ist bei Ankunft leer. {n} öffentliche Typ-2-Ladesäulen im Umkreis von {r} km um das Ziel{b}. Die Liste steht unter „Mehr Details“.",
 "chgSumN1": "Dein Akku ist bei Ankunft leer. Eine öffentliche Typ-2-Ladesäule im Umkreis von {r} km um das Ziel{b}. Details stehen unter „Mehr Details“.",
 "chgSumNone": "Dein Akku ist bei Ankunft leer, und in unseren Daten gibt es im Umkreis von {r} km um das Ziel keine öffentliche Typ-2-Ladesäule. Prüfe, ob dein Hotel oder Ziel Lademöglichkeiten hat.",
 "chgSumFree": ", von der Quelle als kostenlos markiert",
 "chgSumCost": ", die günstigste kostet etwa {c} für eine volle Ladung (Schätzung)",
 "chgNearH": "Laden in der Nähe des Ziels",
 "chgNearN": "{n} öffentliche Typ-2-Ladesäulen im Umkreis von {r} km um das Ziel.",
 "chgNearN1": "Eine öffentliche Typ-2-Ladesäule im Umkreis von {r} km um das Ziel.",
 "chgNearNone": "Keine öffentliche Typ-2-Ladesäule in unseren Daten im Umkreis von {r} km um das Ziel.",
 "chgNearSort": "Zuerst die günstigsten bekannten, dann kostenlose, dann solche ohne veröffentlichten Preis. Angezeigt werden {m} von {n}.",
 "chgNearKw": "Leistung: {x}.",
 "chgNearKwN": "{g}: {n}",
 "chgNearKwU": "nicht angegeben: {n}",
 "chgNearHotel": "Übernachtest du dort? Frag zuerst im Hotel nach Lademöglichkeiten. Ein voller Akku braucht bei {c} kW etwa {h}.",
 "chgNearHotel0": "Übernachtest du dort? Frag zuerst im Hotel nach Lademöglichkeiten.",
 "chgNearAway": "{d} vom Ziel entfernt",
 "chgShortFree": "kostenlos",
 "chgShortNone": "Preis nicht veröffentlicht",
 "chgShortCost": "etwa {c}",
 "chgShortOld": "Preis zu alt",
 "chgDestN": "Du hast Laden am Ziel angekreuzt. In unseren Daten gibt es außerdem {n} öffentliche Typ-2-Ladesäulen im Umkreis von {r} km, falls das Hotel keine hat.",
 "chgDestN1": "Du hast Laden am Ziel angekreuzt. In unseren Daten gibt es außerdem eine öffentliche Typ-2-Ladesäule im Umkreis von {r} km, falls das Hotel keine hat.",
 "chgDestN0": "Du hast Laden am Ziel angekreuzt. Wir haben keine öffentliche Typ-2-Ladesäule im Umkreis von {r} km, prüfe also, ob das Ziel wirklich Lademöglichkeiten hat.",
 "hq_chgWhat": "Was zeigt das?",
 "ha_chgWhat": "Öffentliche Typ-2-Ladesäulen von NOBIL, dem offiziellen Register, in Schweden und Norwegen und von ChargeFinder (mit Genehmigung verwendet) in Dänemark und Deutschland. Eine Ladesäule kann defekt oder entfernt sein. Preise sind in diesen Daten nicht enthalten. Wir zeigen deinen eigenen Preis aus „Mein Auto“, wenn du einen festgelegt hast, sonst den veröffentlichten AC-Listenpreis des Betreibers aus unserer eigenen, datierten Tabelle, markiert mit „beim Betreiber prüfen“. Haben wir beides nicht, steht dort „Preis nicht veröffentlicht“. „Kostenlos“ wird nur angezeigt, wenn der Text der Quelle das sagt. Die Kosten sind eine Schätzung für einen vollen Akku bei der Ladeleistung deines Autos.",
 "hq_chgWhat2": "Was zeigt das?",
 "ha_chgWhat2": "Öffentliche Typ-2-Ladesäulen in der Nähe des Ziels von NOBIL, dem offiziellen Register, in Schweden und Norwegen und von ChargeFinder (mit Genehmigung verwendet) in Dänemark und Deutschland. Eine Ladesäule kann defekt oder entfernt sein. Preise sind in diesen Daten nicht enthalten. Wir verwenden deinen eigenen Preis aus „Mein Auto“, wenn du einen festgelegt hast, sonst den veröffentlichten AC-Listenpreis des Betreibers aus unserer eigenen, datierten Tabelle (beim Betreiber prüfen). Haben wir beides nicht, steht dort „Preis nicht veröffentlicht“. Dein Auto lädt langsam, daher spielt die Geschwindigkeit einer Ladesäule keine Rolle; Preis und Zusatzgebühren schon."
});
// I18N-DE-AUTO-END
// I18N-DE-AUTO-BEGIN (tools/i18n_apply.js)
Object.assign(I18N.de, {
 "noonIn": "Die Preise hier dürfen nur um 12:00 Uhr steigen. Nächster möglicher Anstieg in {t}: davor zu tanken ist meist günstiger als kurz danach.",
 "noonPast": "Die Preise hier dürfen heute um 12:00 Uhr steigen. Vor Mittag zu tanken ist meist günstiger als kurz danach."
});
// I18N-DE-AUTO-END
// I18N-FR-AUTO-BEGIN (tools/i18n_apply.js)
Object.assign(I18N.fr, {
 "noonIn": "Ici, les prix ne peuvent augmenter qu’à 12:00. Prochaine hausse possible dans {t} : faire le plein avant est généralement moins cher que juste après.",
 "noonPast": "Ici, les prix ont pu augmenter à 12:00 aujourd’hui. Faire le plein avant midi est généralement moins cher que juste après."
});
// I18N-FR-AUTO-END
// I18N-ES-AUTO-BEGIN (tools/i18n_apply.js)
Object.assign(I18N.es, {
 "noonIn": "Aquí los precios solo pueden subir a las 12:00. Próxima subida posible en {t}: repostar antes suele ser más barato que justo después.",
 "noonPast": "Aquí los precios pudieron subir hoy a las 12:00. Repostar antes del mediodía suele ser más barato que justo después."
});
// I18N-ES-AUTO-END
// I18N-DE-AUTO-BEGIN (tools/i18n_apply.js)
Object.assign(I18N.de, {
 "covLow": "Nur {p} % der {n} Stationen hier haben einen Preis; die übrigen zeigen keinen Preis."
});
// I18N-DE-AUTO-END
// I18N-FR-AUTO-BEGIN (tools/i18n_apply.js)
Object.assign(I18N.fr, {
 "covLow": "Seulement {p} % des {n} stations ici ont un prix ; les autres n’en affichent pas."
});
// I18N-FR-AUTO-END
// I18N-ES-AUTO-BEGIN (tools/i18n_apply.js)
Object.assign(I18N.es, {
 "covLow": "Solo el {p} % de las {n} estaciones de aquí tiene precio; el resto no muestra ninguno."
});
// I18N-ES-AUTO-END
// I18N-NL-AUTO-BEGIN (tools/i18n_apply.js)
Object.assign(I18N.nl, {
 "fuelAll": "Alle brandstoffen",
 "tabMap": "Kaart",
 "tabSearch": "Zoeken",
 "tabList": "Lijst",
 "tabListCount": "Lijst ({n})",
 "tabFilter": "Filter",
 "nearbyTitle": "Goedkoopst bij jou in de buurt",
 "bestPriceNearby": "Beste prijs in de buurt",
 "noStationsNearby": "Nog geen tankstations binnen {r} km in {c}.",
 "panMore": "Verschuif de kaart of probeer het opnieuw zodra er meer gegevens zijn geladen.",
 "bestWithinDetail": "Beste binnen {d} · {n} tankstations binnen {r} km in {c}",
 "yourCountry": "jouw land",
 "searchPhAddr": "Plaats, adres of tankstation…",
 "searchPhName": "Naam of merk van tankstation…",
 "tabAddress": "Adres",
 "tabStationName": "Naam tankstation",
 "enterSearchQuery": "Voer hierboven een zoekopdracht in",
 "enterLocationOrStation": "Voer een locatie of naam van een tankstation in",
 "searching": "Zoeken…",
 "locating": "Locatie bepalen…",
 "nothingFoundFor": "Niets gevonden voor \"{q}\"",
 "searchErrorPrefix": "Zoekfout: ",
 "stationsHeader": "Tankstations",
 "sortDefault": "Standaard",
 "sortPrice": "Op prijs ↑",
 "sortDistance": "Op afstand",
 "loadingEllipsis": "Laden…",
 "loadingData": "Gegevens laden…",
 "noMatch": "Geen tankstations gevonden. Pas de filters aan.",
 "loadMore": "Laad nog {n}  ({rem} resterend)",
 "labelCountry": "Land",
 "labelFuelType": "Brandstofsoort",
 "labelLanguage": "Taal",
 "resetFilters": "Alle filters wissen",
 "allCountries": "Alle landen",
 "fuelOpt95": "95 octaan",
 "fuelOpt98": "98+ octaan",
 "fuelOptDiesel": "Diesel",
 "fuelOptLPG": "LPG",
 "fuelOptCNG": "CNG",
 "grade_A": "Officiële feed · tankstations moeten prijswijzigingen melden",
 "grade_B": "Officiële feed · periodieke / gereguleerde prijzen",
 "grade_C": "Gegevens van derden · tijdstip van prijs onbekend",
 "grade_D": "Door gebruikers gemelde prijzen",
 "grade_L": "Alleen locatie",
 "justNow": "zojuist",
 "minAgo": "{m} min geleden",
 "hAgo": "{h} uur geleden",
 "daysAgo": "{d} dagen geleden",
 "priceTimeUnknown": "tijdstip van prijs onbekend",
 "checkedAt": " · opgehaald {t}",
 "pulledNoTime": "geen tijdstempel van de bron · door ons opgehaald {t}",
 "priceSetAt": "tijdstempel van de bron: bijgewerkt {t}",
 "staleNote": "Bron tijdelijk niet beschikbaar — gegevens van {t} worden getoond",
 "noPricesShort": "Geen prijzen",
 "noGpsTitle": "Geen GPS",
 "go": "Ga",
 "youAreHere": "Je bent hier",
 "e10ok": "E10-geschikt",
 "geoNotSupported": "Geolocatie wordt niet ondersteund.",
 "locErrorPrefix": "Locatiefout: ",
 "permDenied": "Toestemming geweigerd.",
 "posUnavailable": "Positie niet beschikbaar.",
 "timedOut": "Time-out.",
 "statsStations": "{n} tankstations",
 "installApp": "App installeren",
 "trustTitle": "Zo beoordelen we bronnen",
 "trustIntro": "Bij elke prijs zie je waar die vandaan komt en hoe oud die is. We beoordelen de gegevensbron van elk land, zodat je weet hoeveel vertrouwen je erin kunt hebben:",
 "trustLinkLabel": "Zo beoordelen we bronnen",
 "trustDismiss": "Begrepen",
 "reportedAgo": "gemeld {t}",
 "ageUnknown": "leeftijd onbekend",
 "srcLabel": "Bron: {s}",
 "otherSources": "andere bronnen ({n})",
 "sourcesDiffer": "bronnen wijken af",
 "regulatedMax": "gereguleerd maximum — geen prijs van een tankstation",
 "convertedEur": "omgerekend vanuit EUR",
 "routeTab": "Route",
 "rtPreview": "Voorvertoning",
 "rtFrom": "Van",
 "rtTo": "Naar",
 "rtPh": "Adres of plaats",
 "rtMyLoc": "Mijn locatie",
 "rtPickMap": "Kies op kaart",
 "rtTapMap": "Tik op de kaart om de {w} in te stellen",
 "rtStart": "start",
 "rtEnd": "bestemming",
 "rtWidth": "Breedte van de zoekstrook",
 "rtHideUnknown": "Prijzen van onbekende leeftijd verbergen",
 "rtSearching": "Plaatsen zoeken…",
 "rtRouting": "Route berekenen…",
 "rtLoading": "Prijzen laden: {c}…",
 "rtNoPlace": "Kon “{q}” niet vinden",
 "rtFail": "Kon geen route berekenen — de gratis routeserver is mogelijk druk. Probeer het zo opnieuw.",
 "rtNone": "Geen pompen met prijs binnen {w} km van de route.",
 "rtSummary": "{d} km · ongeveer {h} · {n} pompen met prijs binnen {w} km",
 "rtMedian": "Mediaan van de route {p} per liter",
 "rtAlong": "km {k} van {n}",
 "rtDetour": "+{k} km omweg (geschat)",
 "rtVia": "Route via hier",
 "rtClear": "Route wissen",
 "worthYes": "Het rijden waard — bespaart {s}",
 "worthNo": "Het rijden niet waard — kost {s} extra",
 "worthSame": "≈ Ongeveer gelijk (binnen {s})",
 "worthClosest": "Dit is de dichtstbijzijnde pomp met een prijs.",
 "worthVs": "{d} van {w} · vs. {n} ({a}) voor {p}",
 "worthBreak": "de moeite waard tot {k} km verderop",
 "worthYou": "jou",
 "worthMap": "het midden van de kaart",
 "worthMapNote": "Afstanden vanaf het midden van de kaart — tik op de locatieknop om je positie te gebruiken.",
 "updAgo": "Bijgewerkt {t}",
 "updOld": "Bijgewerkt {t} — tik om te vernieuwen",
 "updDone": "Bijgewerkt — {n} landen vernieuwd",
 "updNone": "Al up-to-date",
 "updFail": "Server niet bereikbaar — opgeslagen gegevens worden getoond",
 "tripBorder": "Grensrit: is het de moeite waard?",
 "tripFrom": "Hier tanken",
 "tripTo": "…of rijden naar",
 "tripExtra": "Extra rijden, heen en terug: {k} km",
 "tripCons": "Verbruik",
 "tripLper": "L / 100 km",
 "tripWorth": "De moeite waard — je bespaart {s}",
 "tripNot": "Niet de moeite waard — het kost {s} extra",
 "tripBreak": "Break-even bij ongeveer {k} km extra (heen en terug). Tankbeurt: {l} L, rijkosten inbegrepen.",
 "tripRoad": "Roadtrip: waar tanken?",
 "tripDist": "Afstand (km)",
 "tripVia": "Landen onderweg",
 "tripNeed": "{l} L nodig · {n} tankbeurt(en) met een tank van {t} L",
 "tripBest": "Goedkoopst: {c} — {s} minder dan {w}",
 "tripAll": "Brandstof voor de hele reis, als je tankt in…",
 "tripPick": "Kies minstens twee landen",
 "tripNote": "Gebruikt de mediaanprijs per tankstation van elk land (EUR). Echte tankstations verschillen — gebruik de kaart \"Goedkoopst in beeld\" voor het goedkoopste bij jou in de buurt.",
 "sortView": "In beeld",
 "navTitle": "Navigeer met",
 "navRemember": "Deze app de volgende keer gebruiken",
 "cancel": "Annuleren",
 "navCopy": "Adres kopiëren",
 "navCopied": "Adres gekopieerd",
 "navOther": "Andere app…",
 "navPrefLabel": "Navigatie-app",
 "navAsk": "Elke keer vragen",
 "installApp2": "Zet op beginscherm",
 "iosInstall": "Tik op de knop Deel en kies daarna “Zet op beginscherm”.",
 "cheapNone": "Geen tankstations met prijs in beeld — zoom in of verschuif de kaart.",
 "cheapFar": "Zoom eerst in op een land.",
 "cheapResult": "{p} bij {n} — goedkoopst van {c} tankstations in beeld",
 "saved": "Opgeslagen",
 "allSt": "Alle",
 "noFavs": "Tik op de ster bij een tankstation om het hier op te slaan.",
 "share": "Delen",
 "copied": "Link gekopieerd",
 "fillLine": "{l} L ≈ {c}",
 "nearGo": "Navigeer naar de goedkoopste",
 "nearSave": "{d}/L onder het gemiddelde in de buurt ({a}) — bespaart {s} op {l} L",
 "bbAbout": "Over",
 "bbSources": "Bronnen",
 "brandTag": "Actuele brandstofprijzen bij elk tankstation in Europa.",
 "cmpCheapest": "Goedkoopst",
 "cmpPriciest": "Duurst",
 "cmpSpread": "{p}% boven de goedkoopste",
 "cmpMedian": "mediaan",
 "cmpRange": "middelste 80% van de tankstations",
 "cmpNoData": "Landstatistieken verschijnen na de volgende gegevensvernieuwing.",
 "cmpNote": "Goedkoopste prijs voor 95 octaan / diesel per tankstation, omgerekend naar EUR tegen de ECB-koers. Vervaagde rijen hebben weinig tankstations met prijs. De datakwaliteit verschilt per land — zie de bronbeoordelingen.",
 "cmpStations": "{n} tankstations met prijs",
 "lgPrice": "Prijs t.o.v. land",
 "lgSource": "Bronbeoordeling",
 "lgCheap": "goedkoper",
 "lgDear": "duurder",
 "retry": "Opnieuw proberen",
 "loadFail": "Kon {c} niet laden",
 "offlineNote": "Je bent offline — opgeslagen gegevens worden getoond waar beschikbaar",
 "mapBackup": "Overgeschakeld naar een reservekaart",
 "mapDown": "De kaart is momenteel niet beschikbaar — prijzen werken nog wel in de lijst.",
 "lgToggle": "Kleuren wisselen: prijs / bronbeoordeling",
 "gradeInfo": "Zo beoordelen we bronnen",
 "poll_use": "Waar gebruik je deze app vooral voor?",
 "poll_use_cheapest": "Goedkoopste brandstof in de buurt",
 "poll_use_route": "Routeplanning",
 "poll_use_ev": "Een elektrische auto laden",
 "poll_use_compare": "Landen vergelijken",
 "poll_use_other": "Iets anders",
 "poll_next": "Wat moeten we hierna bouwen?",
 "poll_next_alerts": "Prijsmeldingen",
 "poll_next_countries": "Meer landen",
 "poll_next_ev": "Betere laadinformatie",
 "poll_next_route": "Betere routeplanner",
 "poll_next_speed": "Snellere app",
 "poll_later": "Niet nu",
 "poll_thanks": "Bedankt, dat helpt ons.",
 "fb_h": "Dagelijkse prijzen op Facebook",
 "fb_sub": "Volg ons, reageer met je woonplaats en wij antwoorden met de goedkoopste pompen bij jou in de buurt.",
 "fb_btn": "Volg op Facebook",
 "fb_later": "Niet nu",
 "notPlausible": "Niet aannemelijk",
 "npExcluded": "Niet gebruikt voor ranglijsten, kleuren of gemiddelden.",
 "np_far_from_country": "ver af van de gebruikelijke prijzen in dit land",
 "np_octane_order": "deze 98-prijs ligt onder de 95-prijs bij hetzelfde tankstation of voor dezelfde bron",
 "np_outside_eur_band": "buiten elke realistische prijsrange",
 "np_inconsistent_fuels": "past niet bij de andere brandstofprijzen van dit tankstation",
 "np_stale_low": "lage prijs die ook oud is: niet gebruikt",
 "labelTheme": "Weergave",
 "themeAuto": "Automatisch",
 "themeLight": "Licht",
 "themeDark": "Donker",
 "lgUnverified": "niet-geverifieerde prijs",
 "suspectNote": "Niet geverifieerd — ruim onder de geverifieerde prijzen in dit land",
 "close": "Sluiten",
 "locHelp": "Sta locatie toe voor deze site in de instellingen van je browser, of zoek in plaats daarvan een plaats.",
 "cheapZooming": "Goedkoopste in {c} zoeken…",
 "cheapSkipped": "niet-geverifieerde lagere prijzen genegeerd: {n}",
 "loadFailShort": "Laden mislukt — tik om opnieuw te proberen",
 "statsLoaded": "{n} van {tot} tankstations",
 "evLoss": "Laadverliesfactor (1,15 = 15% verlies)",
 "carPetrol": "Benzine",
 "no95": "Voor dit tankstation is geen prijs voor benzine 95 gemeld",
 "no95Near": "Dichtstbijzijnde tankstation met een prijs voor benzine 95: {n}, {d} verderop, {p}",
 "gapLine": "Voor {f} ({n} tankstations) verschillen de bronnen {o} en {p} gemiddeld (mediaan) {x}",
 "gapP95": "benzine 95",
 "gapDiesel": "diesel",
 "deVerified": "Duitsland: onofficiële bron, gecontroleerd tegen de officiële feed: {p} % van {n} controles binnen 1 cent (laatste {d} dagen). Bronbeoordeling blijft C.",
 "staleCty": "Prijzen voor {c} zijn voor het laatst bijgewerkt {d} (bron tijdelijk niet beschikbaar)",
 "covLow": "Slechts {p} % van de {n} tankstations hier heeft een prijs; de andere tonen geen prijs.",
 "rtStopN": "Stop onderweg {n}",
 "rtStopAdd": "Stop onderweg toevoegen",
 "rtStopDel": "Deze stop verwijderen",
 "rtSwap": "Start en bestemming omwisselen",
 "rtRecent": "Recente routes",
 "rtViaUp": "Deze stop omhoog verplaatsen",
 "rtGpx": "GPX-bestand",
 "rtSum0": "Geen tankstop nodig",
 "rtSumStops1": "1 stop",
 "rtSumStopsN": "{n} stops",
 "rtSumSave": "bespaart ongeveer {s}",
 "rtLitresLbl": "Liters bij deze stop",
 "rtAdjNote": "Je hebt dit plan gewijzigd, dus het is niet meer het geoptimaliseerde plan.",
 "rtAdjLow": "Aankomst of een stop ligt onder je reserve.",
 "rtAdjReset": "Terug naar het geoptimaliseerde plan",
 "rtChange": "Stop wijzigen",
 "rtChangeH": "Andere pompen bij deze stop",
 "rtChangeNone": "Geen andere pomp met prijs binnen 40 km op dit traject.",
 "rtCtyH": "Brandstofprijs per land",
 "rtCtyCheap": "Hier goedkoopst: {c}.",
 "rtDayH": "Welke dag tanken?",
 "rtDayLine": "Tanken op {a} in plaats van {b} is voor dit plan doorgaans ongeveer {e} goedkoper (gemiddeld patroon over de dag).",
 "rtDayFlat": "De dag van de week verandert de prijs op deze route nauwelijks (minder dan {e}).",
 "rtDayNote": "Gebaseerd op eerdere prijspatronen in {c}; geen gegevens voor de andere stops.",
 "rtDayHrs": "Langste rijdag",
 "rtDayOff": "Geen limiet",
 "rtNightH": "Dag voor dag",
 "rtNightDay": "Dag {n}: {a} → {b} · {k} km · {t}",
 "rtNightFuel": "tanken {c}",
 "rtNightNear": "bij {c}",
 "rtNightKmAt": "bij km {k}",
 "rtNightNote": "Rijtijd plus ongeveer {m} min per tankstop. Overnachtingsplaatsen zijn slechts een richtlijn; geen hotelprijzen.",
 "rtPrev": "De vorige keer dat je deze route plande ({a}) kostte de brandstof ongeveer {o}; nu {n} ({d}).",
 "rtPrevSame": "De vorige keer dat je deze route plande ({a}) kostte de brandstof ongeveer evenveel als nu ({n}).",
 "rtTerrSet": "Terrein en weer",
 "rtTerrOnL": "Aan",
 "rtTerrOffL": "Uit",
 "rtTerrHint": "Voegt hoogteverschillen, temperatuur en wind toe aan het verbruik. Hoogte van de OpenStreetMap-routeserver, weer van de voorspelling van Open-Meteo. Vereist een verbinding; als dat mislukt, wordt het eenvoudige model gebruikt.",
 "rtTerrNone": "Terrein en weer konden niet worden geladen, dus het plan gebruikt het eenvoudige model.",
 "rtTerrH": "Terrein en weer",
 "rtTerrLine": "Het brandstofverbruik verandert met ongeveer {p} %:",
 "rtTerrClimb": "stijgingen {a} m, dalingen {d} m",
 "rtTerrHead": "tegenwind {k} km/u",
 "rtTerrTail": "rugwind {k} km/u",
 "rtTerrCalm": "weinig wind",
 "rtFiltH": "Tankstationfilters",
 "rtFiltOnly": "Alleen deze merken (gescheiden door komma's)",
 "rtFiltSkip": "Deze merken overslaan (gescheiden door komma's)",
 "rtFiltDet": "Grootste omweg naar een pomp (heen en terug)",
 "rtFiltOff": "Geen limiet",
 "rtFiltNote": "{n} pompen bij de route zijn verborgen door je filters.",
 "rtLoadH": "Extra belasting van de auto",
 "rtLoad_box": "Dakkoffer",
 "rtLoad_trailer": "Aanhanger",
 "rtLoad_winter": "Winterse omstandigheden",
 "rtLoad_ac": "Airconditioning",
 "rtLoadHint": "Vuistregels voor extra verbruik; jouw werkelijke waarden kunnen afwijken.",
 "rtLoadOn": "Nu in totaal +{p} %.",
 "rtDiscH": "Jouw tankpassen",
 "rtDiscBrand": "Merk (bijv. Circle K)",
 "rtDiscAmt": "Korting per liter",
 "rtDiscAdd": "Pas toevoegen",
 "rtDiscDel": "Deze pas verwijderen",
 "rtDiscHint": "Korting per liter in honderdsten van de pompvaluta (25 = 25 öre of 25 cent). Het plan gebruikt de prijs na korting; prijzen bij de pomp blijven zoals vermeld. Alleen op dit apparaat opgeslagen.",
 "rtDiscTag": "jouw pas −{c} per liter",
 "rtVarH": "Andere manieren om deze reis te plannen",
 "rtVar_cheap": "Goedkoopste brandstof",
 "rtVar_fewest": "Minste stops",
 "rtVar_near": "Minste omweg",
 "rtVarKm": "{k} km omweg",
 "rtVarUse": "Dit plan gebruiken",
 "rtVarOn": "In gebruik",
 "rtVarSame": "De andere doelen (minste stops, minste omweg) geven op deze route hetzelfde plan.",
 "rtFuelNow": "Brandstof in de tank bij vertrek",
 "rtBattNow": "Accu bij vertrek",
 "rtReserve": "In reserve houden",
 "rtAndKwh": " en {k} kWh elektriciteit",
 "rtBest": "De beste stop op de route bespaart ongeveer {s} na de omweg.",
 "rtNoBest": "Geen stop met prijs bespaart meer dan {s} na de omweg.",
 "rtNetSave": "bespaart ongeveer {s} na de omweg",
 "rtNetCost": "kost ongeveer {s} meer na de omweg",
 "rtNetNone": "geen besparing na de omweg",
 "rtCheaper": "{d}/L onder de mediaan in de buurt",
 "rtSame": "rond de mediaan in de buurt",
 "rtBelow": "Onder de lijn: leeftijd onbekend of niet geverifieerd. Deze worden nooit als beste aangemerkt.",
 "rtWhyPs": "niet geverifieerd: prijs 2+ dagen ongewijzigd",
 "rtWhySus": "niet geverifieerd: ruim onder andere prijzen hier",
 "rtWhyCty": "niet geverifieerd: de gegevens van dit land zijn niet actueel",
 "rtStaleCty": "Prijzen niet actueel: {c}.",
 "rtNoCar": "Standaardverbruik wordt gebruikt ({c} L/100 km). Vul Mijn auto in voor een plan dat bij jouw auto past.",
 "curSwitch": "Prijzen tonen in",
 "cAbout": "ongeveer {v}",
 "fxFoot": "Wisselkoers: referentiekoers van {s}, {d} (1 EUR = {r} {c}).",
 "fxFootCard": " Bedragen in euro bevatten {p}% voor je pas op prijzen in vreemde valuta (geschatte kosten van de pas).",
 "fxDerived": "Wisselkoers afgeleid van gepubliceerde landmedianen (op basis van ECB).",
 "fxSrcLine": "Valutaomrekening: euroreferentiekoersen van {s}, {d}.",
 "cmpAxisNote": "(balken: ECB-koers)",
 "rtProvVal": "Valhalla (FOSSGIS; auto; veerboten inbegrepen)",
 "rtProvOsrm": "de OSRM-demoserver (auto; veerboten niet meegenomen)",
 "rtUsed": "Route door {r}.",
 "rtUsedFb": "Route door {r}. De Valhalla-server antwoordde niet, dus de terugvaloptie is gebruikt.",
 "rtFerryNote": "Route bevat een veerboot; controleer dienstregeling en tarief.",
 "rtNote": "Voorvertoning. Alleen schattingen: omwegen zijn hemelsbreed × 1,3, het elektrische bereik wordt op 75% van de officiële waarde gesteld en de besparing is ten opzichte van de mediaan van pompen in de buurt. Prijzen veranderen, controleer bij de pomp. De plaatsnamen die je typt worden naar OpenStreetMap (Nominatim) gestuurd om de adressen te vinden. De coördinaten van start en bestemming worden naar valhalla1.openstreetmap.de (FOSSGIS) gestuurd om de route en maximaal twee alternatieven te berekenen; als die server niet antwoordt, in plaats daarvan naar router.project-osrm.org (OSRM-demoserver). Er wordt niets anders verzonden: je autoprofiel en deze instellingen blijven in je browser en worden niet naar ons gestuurd. Een gedeelde planlink bevat de start- en eindplaatsen met hun coördinaten en de aannames van het plan; er wordt niets op een server opgeslagen.",
 "rtAbout": "ongeveer",
 "rtCostHead": "Totaal van de reis: ongeveer {c}.",
 "rtCostHeadU": "Totaal van de reis: ongeveer {c}, exclusief de hieronder als onbekend gemarkeerde tarieven.",
 "rtCostNoFuel": "Reiskosten: geen pompprijzen in de buurt van deze route, dus de brandstof kan niet worden geprijsd. Tarieven staan hieronder.",
 "rtCostFuel": "brandstof ongeveer {c}",
 "rtCostElec": "elektriciteit ongeveer {c}",
 "rtCostFares": "overtocht- en tolkosten ongeveer {c} (controleer bij de exploitant)",
 "rtCostNote": "Brandstof is de benzine die de reis verbruikt, geprijsd tegen wat het plan hierboven per liter betaalt (of tegen de routemediaan als er geen stop nodig is). Elektriciteit gebruikt jouw prijs uit Mijn auto.",
 "rtFareItem": "{n}: {p}{e}, {b}. Tarief is een handmatig bijgehouden bedrag: controleer bij de exploitant (gezien {d}).",
 "rtFareUnk": "{n}: tarief onbekend, controleer bij de exploitant.",
 "rtFareOld": "{n}: het laatst geziene tarief ({d}) is ouder dan 90 dagen en wordt niet meegeteld. Controleer bij de exploitant.",
 "rtFareUnkGen": "Tol- of veertarief onbekend, controleer bij de exploitant.",
 "rtFareOsrm": "De terugvalrouter meldt geen veerboten of tol. Als de reis die bevat, controleer dan bij de exploitant.",
 "rtFareNone": "De router vond geen veerboot of tol op deze route.",
 "rtFaresAll": "Alle overtochten en tol",
 "rtFaresH": "Overtochten en tol",
 "rtFaresIntro": "Tarieven handmatig afgelezen van de pagina's van exploitanten. Ze kunnen verouderd zijn: controleer altijd bij de exploitant. Items die langer dan 90 dagen geleden zijn gezien, worden grijs weergegeven en nooit in een kostenberekening gebruikt.",
 "rtFaresNoTrip": "Geen reistarief afgelezen",
 "rtFaresSeen": "Gezien {d}",
 "rtFaresOld": "ouder dan 90 dagen, niet gebruikt",
 "rtFaresSrc": "Pagina van exploitant",
 "rtFaresCond": "Voorwaarden",
 "rtFaresChk": "controleer bij de exploitant",
 "rtFaresLoading": "Tarievenlijst laden...",
 "rtFaresFail": "De tarievenlijst kon niet worden geladen.",
 "rtAltsH": "Routes vergelijken",
 "rtMore": "Details",
 "rtMoreS": "Kostenopbouw, andere tankstations, routevergelijking, energie, laden, tips, aannames",
 "rtCostNoElec": "Elektriciteit wordt niet meegeteld: in Mijn auto is geen prijs ingesteld.",
 "rtAltSkip": "Goedkoopst en Gebalanceerd vergelijken alleen routes waarvan alle tarieven bekend zijn.",
 "rtAltCheap": "Goedkoopst",
 "rtAltBal": "Gebalanceerd",
 "rtAltFast": "Snelst",
 "rtAltColPick": "Keuze",
 "rtAltColRoute": "Route",
 "rtAltColTime": "Tijd",
 "rtAltColCost": "Kosten",
 "rtAltName": "Route {n}",
 "rtAltPlan": "Route {n} (plan hierboven)",
 "rtAltFerry": "met veerboot",
 "rtAltNoFerry": "geen veerboot",
 "rtAltFaresUnk": "plus onbekende tarieven",
 "rtAltNone": "De router bood geen andere route voor deze reis, dus er valt niets te vergelijken.",
 "rtAltNoBal": "Stel onder Aannames een waarde van tijd in om een Gebalanceerde keuze te krijgen.",
 "rtAltNote": "Stops worden aangenomen zoals in het plan; de tijd omvat ze. Bij de kosten zijn tarieven die als onbekend zijn gemarkeerd weggelaten. Alternatieven die meer dan 60 minuten langzamer zijn, worden niet getoond.",
 "rtAltNoteBal": "Gebalanceerd telt jouw waarde van tijd ({v} per uur) bij de kosten op.",
 "rtAltDetail": "Details per route",
 "rtFuelDiesel": "diesel",
 "rtFuelPetrol": "benzine",
 "rtTankH": "Granstip, {a} naar {b}:",
 "rtTankBefore": "{f} is in {a} ongeveer {c} cent per liter goedkoper. Tank daar vóór de grens bij: tot ongeveer {l} L, ongeveer {s} bespaard, bijvoorbeeld bij {n} ({p}).",
 "rtTankAfter": "{f} is in {b} ongeveer {c} cent per liter goedkoper. Het plan stopt in {a}; je kunt die stop overslaan en in plaats daarvan in {b} tanken: ongeveer {l} L, ongeveer {s} bespaard, bijvoorbeeld bij {n} ({p}). De reserve blijft onderweg behouden.",
 "rtTankPlanned": "Het plan stopt daar al.",
 "rtNoonHint": "Prijzen in Duitsland en Oostenrijk mogen elke dag alleen om 12:00 uur stijgen. Tanken vóór het middaguur is meestal goedkoper dan net daarna.",
 "rtNoonRisen": "Prijs kan om 12:00 uur zijn gestegen.",
 "rtStripH": "Accu en brandstof onderweg",
 "rtStripBatt": "De accu is leeg bij ongeveer km {x}.",
 "rtStripBattAll": "De accu gaat de hele reis mee.",
 "rtStripLow": "Het brandstofpeil is het laagst bij ongeveer {l} L, rond km {k}.",
 "rtStripLowEnd": "Je komt aan met de minste brandstof, ongeveer {l} L.",
 "rtStripFlat": "Het brandstofpeil blijft op ongeveer {l} L.",
 "rtStripFill": "Tankbeurten: {x}.",
 "rtStripNoFill": "Er is geen tankbeurt gepland.",
 "rtStripMk": "{a} bij km {k}, ongeveer {l} L",
 "rtStripLegFuel": "Brandstof",
 "rtStripLegBatt": "Accu",
 "rtStripLegRes": "Reserve",
 "rtStripLegFill": "Tankbeurt",
 "rtNavH": "Stuur het plan naar je navigatie-app",
 "rtNavWazeBtn": "Waze: eerste stop",
 "rtNavGoogle": "Google Maps: alle stops",
 "rtNavApple": "Apple Maps: alle stops",
 "rtNavCopy": "Stoplijst kopiëren",
 "rtNavWazeNote": "Waze neemt één bestemming tegelijk, dus de stops na de eerste kunnen niet worden getoond. Tik na elke tankbeurt op het volgende traject hieronder, of gebruik Google Maps of Apple Maps voor alle stops in één route.",
 "rtNavMax": "Links voor Google Maps en Apple Maps bevatten maximaal {n} stops, dus alleen de Waze-trajecten worden getoond.",
 "rtNavLegs": "Trajecten voor Waze",
 "rtNavLeg": "Waze: {l}, {n}",
 "rtNavFinal": "Waze: bestemming, {n}",
 "rtNavDest": "Bestemming",
 "rtNavPriv": "Dit zijn gewone links. Vanaf deze pagina wordt niets verzonden; de coördinaten gaan naar de app die je kiest wanneer je tikt.",
 "rtNavCopied": "Stoplijst gekopieerd",
 "rtNavTxtH": "Tankstops",
 "rtNavTxtLine": "{l}. {n}, {p}/L, ongeveer {q} L",
 "rtNavTxtDest": "Bestemming: {n}",
 "rtBackup": "Als deze pomp duurder is, ligt de volgende ongeveer {k} km verderop: {n}, {p}.",
 "rtDestChg": "Ik kan laden op de bestemming of in het hotel",
 "rtDestChgH": "Een aanname, niet gecontroleerd. Alleen gebruikt voor de terugweg: de accu begint dan weer vol. Alleen plug-in hybrides.",
 "rtAsmDest": "laden op bestemming aangenomen",
 "rtBack": "Op de terugweg, met laden op de bestemming (jouw aanname), begint de accu vol: ongeveer {k} km op elektriciteit, wat ongeveer {l} L benzine bespaart{e}. Het laden zelf wordt niet meegeteld.",
 "rtBackE": " (ongeveer {c} tegen de routemediaan)",
 "rtAcH": "Laden onderweg:",
 "rtAcYes": "Een openbare AC-stop kan lonen. {m} minuten aan een laadpunt van {c} kW voegt ongeveer {k} kWh toe, ongeveer {d} km op de accu, en bespaart ongeveer {l} L benzine ({s}). De elektriciteit kost ongeveer {e}, dus er blijft na de stop ongeveer {n} over ({x}, met je tijd).",
 "rtAcNo": "Laden bij een openbaar AC-punt loont meestal niet. {m} minuten aan een laadpunt van {c} kW voegt ongeveer {k} kWh toe, ongeveer {d} km op de accu, en bespaart ongeveer {l} L benzine ({s}). De elektriciteit kost ongeveer {e}, en de stop kost ongeveer {x} met je tijd, dus er blijft niets over.",
 "rtAcDear": "Laden bij een openbaar AC-punt loont hier niet: de elektriciteit voor {m} minuten ({e}) kost meer dan de benzine die ze vervangt ({s}). Per kilometer wint elektriciteit alleen als openbaar AC minder dan {b} per kWh kost.",
 "rtAcOwn": "Gebruikte prijs: {p} per kWh, je eigen instelling in Mijn auto.",
 "rtAcDef": "Gebruikte prijs: {p} per kWh, een aanname (gangbare openbare AC-prijs in Zweden). Wijzig dit in Mijn auto, Geavanceerde instellingen.",
 "rtDep": "Tanken rond {d} in {c} kost meestal minder: {f} was dan ongeveer {p} % onder het gebruikelijke niveau (onze eigen prijsregistraties, lokale tijd). Dit gaat over wanneer je tankt, niet wanneer je vertrekt. Het effect is klein en tankstations verschillen.",
 "carChg": "Laadvermogen onderweg, kW",
 "mcChgH": "Alleen gebruikt voor het oordeel over openbaar laden op het tabblad Route. De Santa Fe Plug-in Hybrid laadt met 3,6 kW. Laat leeg als je het niet zeker weet.",
 "carAcp": "Prijs voor openbaar AC-laden (per kWh, incl. btw)",
 "mcAcpH": "Alleen gebruikt voor het oordeel over openbaar laden. In Zweden wordt 3,50 kr per kWh aangenomen totdat je je eigen prijs invoert.",
 "rtBeyond": "Zonder tanken liggen {n} pompen buiten je bereik en staan ze hieronder niet vermeld (het plan hierboven kan ze na een stop nog wel gebruiken).",
 "rtGo": "Plan mijn tankstops",
 "rtPlanH": "Tankplan",
 "rtOther": "Andere goedkope pompen langs de route",
 "rtPlan0": "Geen tankstop nodig: de reis verbruikt ongeveer {l} L benzine{e}.",
 "rtPlan1": "Eén tankstop: ongeveer {l} liter. Brandstof die je koopt: ongeveer {c}.",
 "rtPlanN": "{n} tankstops: in totaal ongeveer {l} liter. Brandstof die je koopt: ongeveer {c}.",
 "rtPlanArrive": "Je komt aan met ongeveer {a} L (tussen {lo} en {hi} L).",
 "rtPlanArriveOne": "Je komt aan met ongeveer {a} L.",
 "rtPlan0E": "Geen tankstop nodig: de reis gaat op de accu (ongeveer {k} kWh{c}).",
 "rtPlanTime0": "Ongeveer {h} rijtijd.",
 "rtFrNoneArea": "Geen van de {n} pompen met prijs bij de route heeft een tijdstip van de prijs.",
 "rtPlanNone": "Geen veilig plan gevonden: met je brandstof en reserve kom je ongeveer {r} km van de {d} km, en er past geen pomp met een betrouwbare prijs tussenin. Voeg startbrandstof toe, verlaag de reserve of controleer de pompen hieronder.",
 "rtPlanTime": "Ongeveer {h} inclusief stops (elke stop wordt gerekend op ongeveer {m} min).",
 "rtPlanRelaxed": "De tankbeurt is kleiner dan normaal, omdat dit de enige manier is om de bestemming te bereiken.",
 "rtBuy": "Koop ongeveer {l} L, ongeveer {c}",
 "rtTankLine": "Tank: ongeveer {a} L bij aankomst, ongeveer {b} L na het tanken.",
 "rtWhyCheap": "Waarom hier: ongeveer {d} cent per liter onder de routemediaan ({m}).",
 "rtWhyNeed": "Waarom hier: je hebt op dit punt brandstof nodig, en dit is de voordeligste pomp binnen bereik van het traject ervoor.",
 "rtPlanLow": "Je startbrandstof ({f} L) ligt onder je reserve ({r} L), dus geen enkel plan kan de reserve behouden. Voeg startbrandstof toe of verlaag de reserve.",
 "rtPlanUndated": "Let op: geen enkele pomp met een gedateerde prijs past bij deze reis, dus dit plan leunt op een prijs zonder tijdstempel. Controleer de prijs bij de pomp.",
 "rtWhyAge": "niet geverifieerd: prijs ouder dan 2 dagen",
 "rtWhyUndated": "Waarom hier: de beste optie binnen bereik, maar de prijs heeft geen tijdstempel.",
 "rtUndated": "tijdstip van prijs onbekend, bredere marge",
 "rtFrOne": "ongeveer {a} uur oud",
 "rtFrRange": "{a} tot {b} uur oud",
 "rtFrDated": "De prijzen achter dit plan zijn {h}.",
 "rtFrArea": "Pompen bij de route: {d} van {n} hebben een tijdstip van de prijs; {h}.",
 "rtFrUndated": "{u} van {n} stops hebben geen tijdstip van de prijs, dus hun marge is breder.",
 "rtFrUndatedArea": "{u} van {n} pompen hebben geen tijdstip van de prijs.",
 "rtFrNone": "Geen van de prijzen achter dit plan heeft een tijdstip, dus de marge is breed.",
 "rtEnBatt": "Accu: ongeveer {k} km op elektriciteit ({kwh} kWh), leeg rond km {x}. Daarna ongeveer {l} L benzine.",
 "rtEnBattAll": "Accu: dekt de hele {k} km op elektriciteit (ongeveer {kwh} kWh); bij aankomst is nog ongeveer {b} % van de lading over.",
 "rtEnPetrol": "Benzine: ongeveer {l} L over {d} km (ongeveer {c} L per 100 km op deze route).",
 "rtNoSegs": "Dit keer geen snelheden per traject (terugvalrouter): het energieverbruik wordt berekend met één gemiddelde voor de hele route.",
 "hq_rtWhat": "Wat doet dit plan?",
 "ha_rtWhat": "Het begint met de brandstof en accu die je hebt ingesteld, rijdt de route traject voor traject en kiest de minste, voordeligste tankstops die je reserve bij elke pomp en op de bestemming behouden.",
 "hq_rtRange": "Waarom een marge en niet één getal?",
 "ha_rtRange": "Pompprijzen veranderen en sommige hebben geen tijdstip. Hoe ouder of onzekerder een prijs, hoe breder de marge eromheen. Ook het energieverbruik heeft een marge van 10 procent. Dit zijn schattingen, daarom tonen we een marge.",
 "hq_rtMin": "Waarom niet voor een paar liter stoppen?",
 "ha_rtMin": "Een stop kost tijd. Het plan stopt alleen als het moet of als het echt geld bespaart, en koopt dan minstens ongeveer een derde van de tank. Alleen als een kleine tankbeurt de enige manier is om de bestemming te bereiken, staat het minder toe, en het zegt dat erbij.",
 "rtHow": "Zo wordt dit plan berekend",
 "rtH1": "Energie wordt per traject van de route berekend (van de routeserver), met de snelheid op elk traject. Eerst wordt de accu gebruikt, daarna benzine. Veerboten gebruiken geen energie. Heuvels zijn niet meegenomen.",
 "rtH2": "Het plan gaat uit van {m} procent meer energieverbruik dan de schatting, zodat je reserve standhoudt. Het aankomstbereik hierboven toont de schatting met en zonder deze marge.",
 "rtH3": "Een stop koopt minstens ongeveer {l} L, tenzij het de enige manier is om de bestemming te bereiken. Elke stop telt voor ongeveer {m} minuten en {e} aan gedoe, daarom geeft het plan de voorkeur aan minder stops. Er worden maximaal 3 stops gepland.",
 "rtH4": "Snelheidseffect: het deel van het energieverbruik dat door luchtweerstand komt, groeit met het kwadraat van de snelheid, en {v} km/u is de referentie. Dit is een vuistregel, niet gemeten voor jouw auto. Langzame trajecten (stop-and-go) worden gerekend alsof ze met 70 km/u zijn gereden, omdat stoppen en optrekken ook energie kost.",
 "rtH5": "Prijsmarge: van plus of min {a} cent per liter voor een prijs van een paar uur oud, tot plus of min {b} cent als de prijs geen tijdstip heeft. Deze breedtes zijn schattingen totdat echte prijswijzigingen zijn gemeten. Prijzen ouder dan 48 uur worden niet voor het plan gebruikt en nooit als beste aangemerkt.",
 "rtSegH": "Wegtype",
 "rtSegSpd": "Gemiddelde snelheid",
 "rtSegShare": "Aandeel in energie",
 "rtSegFast": "Snelle wegen (90 km/u en hoger)",
 "rtSegMid": "60 tot 90 km/u",
 "rtSegSlow": "Onder 60 km/u",
 "rtSegFerry": "Veerboot",
 "rtAsmIntro": "Wijzig deze om te zien hoe het plan reageert. Het zijn je eigen keuzes of schattingen en ze blijven in je browser.",
 "rtAsmFuel": "Start met {f} % brandstof",
 "rtAsmBatt": "en {b} % accu",
 "rtAsmSpd": "snelwegen met {s} km/u",
 "rtAsmSpdAuto": "snelheid zoals gerouteerd",
 "rtAsmVot": "jouw tijd {v}/u",
 "rtAsmVotNo": "tijd niet meegeteld",
 "rtSpeed": "Kruissnelheid op snelwegen",
 "rtSpeedAuto": "Zoals gerouteerd",
 "rtSpeedH": "Sneller verbruikt meer energie en bespaart tijd. Dit is een schatting op basis van een natuurkundige vuistregel (luchtweerstand groeit met het kwadraat van de snelheid), niet gemeten voor jouw auto. Het verandert alleen snelwegtrajecten. Houd je aan de plaatselijke maximumsnelheden: de cijfers dienen alleen ter vergelijking.",
 "rtSpAuto": "Kies een snelheid om te zien wat die bespaart of kost in vergelijking met de snelheden op de route.",
 "rtSpSlow": "Bij {s} km/u op snelwegtrajecten: ongeveer {m} min langer en ongeveer {e} lagere energiekosten, dat is ongeveer {h} per uur tijd die je opgeeft (schatting).",
 "rtSpFast": "Bij {s} km/u op snelwegtrajecten: ongeveer {m} min korter en ongeveer {e} hogere energiekosten, dat is ongeveer {h} per bespaard uur (schatting).",
 "rtSpVotYes": "Je waardeert een uur op {v}, dat is minder dan dit, dus langzamer rijden loont.",
 "rtSpVotNo": "Je waardeert een uur op {v}, dat is meer dan dit, dus langzamer rijden loont niet.",
 "rtSpVotYesF": "Je waardeert een uur op {v}, dat is meer dan dit, dus sneller rijden loont.",
 "rtSpVotNoF": "Je waardeert een uur op {v}, dat is minder dan dit, dus sneller rijden loont niet.",
 "rtSpNone": "Deze route heeft geen snelwegtraject, dus de snelheid maakt geen verschil.",
 "rtSpNoSegs": "Voor de snelheidsberekening is de route van de Valhalla-server nodig, die dit keer niet antwoordde.",
 "rtVot": "Wat een uur van je tijd waard is",
 "rtVotOff": "Niet meegeteld",
 "rtVotH": "Gebruikt bij het kiezen van stops: een stop kost ongeveer 10 minuten plus de omweg. Laat op Niet meegeteld staan als je alleen het goedkoopste plan wilt.",
 "tfFixed": "Zonder spotprijsgegevens is alleen het vaste deel bekend: {v} per kWh incl. btw bovenop (spot + variabele kosten) × btw.",
 "tfFormula": "Prijs van één extra kWh = (spot + variabele kosten) × (1 + btw) + (opslag − korting + transport + belasting) × (1 + btw). Maandelijkse kosten maken er geen deel van uit; ze komen alleen in het all-in gemiddelde.",
 "tfEnds": "De korting en de kwijtgescholden leveranciersvergoeding eindigen na {d}: latere maanden in de vooruitblik worden zonder deze geprijsd.",
 "opPart": "Deels bekend: {k} van {n} dagen van deze maand zijn al geprijsd en worden gecombineerd met de schatting.",
 "opLoading": "Prijzen laden…",
 "opMonthsNo": "geen eerdere gegevens",
 "opDrive": "{d} km per dag rijden: ongeveer {c} per maand in {m}.",
 "opYear": "Komende 12 maanden: ongeveer {c} bij {d} km per dag rijden (eerst accu, dan benzine).",
 "mxKm": "{k} km",
 "mxL": "{l} L",
 "mxH1": "Het elektrische bereik wordt gesteld op 75 % van de officiële (WLTP) waarde bij 20 °C, dezelfde aanname als in de reisplanner. Elektrische km zijn de kleinste van de reislengte en het elektrische bereik bij de buitentemperatuur. De rest wordt met de motor gereden op het verbruik bij ladingbehoud. De kosten per 100 km zijn altijd het mengsel van beide, nooit puur elektrisch. Elektriciteit wordt geteld aan het stopcontact, inclusief laadverlies.",
 "mxH2": "Temperatuur: relatief daaraan is het elektrische bereik ongeveer 80 % bij 0 °C en 75 % bij -10 °C (de motor helpt de cabine te verwarmen en verbrandt wat benzine terwijl de accu nog in gebruik is), en 100 % bij 20 °C. Boven 25 °C kost de airconditioning tot 18 % van het bereik. Zodra de accu leeg is, ligt het benzineverbruik bij strenge kou tot 20 % hoger.",
 "mxH3": "Onzekerheid: de curve is een technische schatting op basis van tests met elektrische auto's en plug-ins, niet gemeten op jouw auto. Verwacht ongeveer ±5 % bereik bij mild weer en ±15 % onder -10 °C. Snelheid, rijstijl, voorverwarmen tijdens het laden en stoelverwarming zijn niet meegenomen. Voorverwarmen via het net is in de winter de grootste besparing.",
 "mxH4": "Typische dag: als de dagelijkse afstanden variëren en je elke nacht laadt, is het aandeel gereden km op de accu 1 − exp(−bereik ÷ km per dag). Voor de komende maanden gaat elke dag van de afgelopen 5 jaar door de curve en worden de dagen daarna gemiddeld. Waar geen historie beschikbaar is, wordt voor alle maanden één temperatuur gebruikt.",
 "rtTemp": "Temperatuuraanpassing: {t} °C ({s}). Elektrisch bereik, kWh en benzineverbruik volgen dezelfde curve als bij Mijn auto.",
 "mxPriv": "De buitentemperatuur komt van Open-Meteo (open-meteo.com, CC BY 4.0). We sturen alleen je positie, afgerond op 0,1 graad (ongeveer 11 km); als je positie niet wordt gedeeld, gebruiken we het midden van de kaart. Zoals bij elk webverzoek ziet Open-Meteo ook je IP-adres en browsertype, dus de afronding verbergt niet waar je bent voor hen. Er wordt niets opgehaald totdat je op Weer van vandaag ophalen tikt; kies Ik typ een temperatuur en er wordt niets verstuurd. De afgeronde positie blijft op dit apparaat tot je op Huidige positie gebruiken tikt. Resultaten worden op dit apparaat bewaard. Elektriciteitsprijzen komen uit ons eigen databestand, zonder je positie.",
 "tabTrip": "Reis",
 "tabCar": "Mijn auto",
 "segPrices": "Prijzen",
 "segBorder": "Grensrit",
 "moreFuels": "Meer",
 "locateMe": "Mijn locatie gebruiken",
 "zoomIn": "Inzoomen",
 "zoomOut": "Uitzoomen",
 "cheapView": "Goedkoopste in beeld",
 "lgBands": "Prijsklassen op de kaart",
 "startPromise": "Vind de goedkoopste brandstof bij je in de buurt.",
 "startNearby": "In de buurt",
 "startSkip": "Overslaan",
 "fullMethod": "Volledige methodiek",
 "noPriceRep": "Geen prijs gemeld",
 "vehSet": "Stel je auto in voor kostenramingen",
 "vehNoPrice": "Geen prijs voor jouw brandstof bij dit tankstation.",
 "vehFuel": "100 km op brandstof hier: {v}",
 "vehElec": "100 km elektrisch: {v}",
 "vehMore": "Voeg verbruik toe bij Mijn auto voor kostenramingen",
 "actReport": "Melden",
 "nbTitle": "Andere opties in de buurt",
 "nbSame": "dezelfde prijs",
 "facTitle": "Voorzieningen in de buurt",
 "facErr": "Voorzieningen konden niet worden geladen: de kaartgegevensdienst is traag of druk.",
 "facRetry": "Opnieuw proberen",
 "facNone": "Niets gevonden binnen 200 m.",
 "fac_food": "Eten en drinken",
 "fac_shops": "Winkels",
 "fac_toilets": "Toiletten",
 "fk_cafe": "Café",
 "fk_restaurant": "Restaurant",
 "fk_fast_food": "Fastfood",
 "fk_convenience": "Gemakswinkel",
 "fk_supermarket": "Supermarkt",
 "fk_kiosk": "Kiosk",
 "fk_toilets": "Toiletten",
 "vehNone": "Geen resultaat - wis de zoekopdracht",
 "vehPetrol": "Bestsellers in Europa: benzine (incl. hybrides)",
 "vehDiesel": "Bestsellers in Europa: diesel",
 "vehPhev": "Bestsellers in Europa: plug-in hybride",
 "vehHyundai": "Hyundai (alle modellen)",
 "vehApprox": "Sommige cijfers zijn bij benadering.",
 "vehEP": "Top 100 in Europa 2024 (EER): benzine",
 "vehEH": "Top 100 in Europa 2024 (EER): hybride (HEV, incl. mild)",
 "vehED": "Top 100 in Europa 2024 (EER): diesel",
 "vehEPh": "Top 100 in Europa 2024 (EER): plug-in hybride",
 "vehEea": "Gemiddeld officieel WLTP-verbruik van dit model in het EU-register van nieuwe auto's 2024 (EER). De tankinhoud staat niet in het register: controleer die voor je auto.",
 "vehEeaPh": "Voor plug-in hybrides bevat het register alleen een gewogen cijfer, dus vul je eigen verbruik met lege accu en het elektrische bereik in.",
 "mcSumAria": "Samenvatting",
 "mcS1": "Je auto",
 "mcS1i": "Kies je model en wij vullen de gegevens in. Staat je auto er niet bij, vul dan zelf de waarden in.",
 "mcS2": "Jouw elektriciteitsprijs",
 "mcS2i": "Dit getal bepaalt de uitkomst. Je vindt het op je rekening.",
 "mcS3": "Uitkomst: laden of tanken?",
 "mcS3i": "Wat 100 km kost op elektriciteit en op benzine, en wat een reis kost.",
 "mcS3wait": "Wacht op stap 1 en 2.",
 "mcS4i": "Plan je laden: de goedkoopste uren van de komende dagen en een grove blik op 12 maanden.",
 "mcTankH": "Meeste auto's: 40 tot 60 liter. Of tik op een snelkeuze:",
 "mcConsH": "Voorbeeld: 7 betekent dat de auto 7 liter benzine gebruikt voor 100 km. Gebruik bij een plug-in hybride het cijfer voor een lege accu.",
 "mcBattH": "kWh is een eenheid van energie, zoals liters bij brandstof. Plug-in hybrides hebben ongeveer 10 tot 25 kWh.",
 "mcRangeH": "Het officiële cijfer. In het dagelijks gebruik haal je minder, en in de winter veel minder; de resultaten hieronder houden daar rekening mee.",
 "mcElecH": "Je vindt het op je energierekening. In Zweden is het ongeveer 1,50 tot 3,50 SEK per kWh inclusief netkosten en belasting. Weet je het niet? Reken het hieronder uit.",
 "mcEffH": "Standaard: 87. Bij het laden gaat wat elektriciteit als warmte verloren, dus 87 betekent dat ongeveer 13 procent verloren gaat.",
 "vehFind": "Kies je automodel",
 "vehSearch": "Typ een merk of model, bijv. Santa Fe",
 "vehCustom": "Mijn auto staat er niet bij",
 "vehExample": "We hebben de velden hieronder ingevuld met de officiële cijfers van de fabrikant. Controleer ze aan de hand van de papieren van je auto; officiële cijfers zijn meestal wat gunstiger dan de praktijk.",
 "vehSrc": "Bron: {s}.",
 "carType": "Waarop rijdt je auto?",
 "carNone": "Kies...",
 "carPhev": "Plug-in hybride (oplaadbaar)",
 "carTank": "Tankinhoud (liter)",
 "carCons": "Benzineverbruik (liter per 100 km)",
 "carBatt": "Accucapaciteit (kWh)",
 "carRange": "Bereik met een volle accu (km)",
 "carElec": "Jouw elektriciteitsprijs thuis, per kWh inclusief btw, in",
 "carEff": "Laadrendement (%)",
 "cardLbl": "Valutakosten pinpas (%)",
 "cardHint": "Alleen van belang als je in het buitenland betaalt. Vraag het je bank; 0 tot 3 procent is gebruikelijk. Wordt alleen op dit apparaat bewaard.",
 "curLocal": "Lokale valuta",
 "mcMissBatt": "accucapaciteit",
 "mcMissRange": "bereik met een volle accu",
 "mcMissCons": "benzineverbruik",
 "mcMissElec": "je elektriciteitsprijs (stap 2)",
 "mcMissPub": "een openbare laadprijs",
 "mcMissFc": "prijsprognoses",
 "mcMissPet": "benzineprijzen bij je in de buurt",
 "evMode": "Waar laad je?",
 "evHome": "Thuis",
 "evPub": "Bij een openbare lader",
 "evFc": "Thuis, geschatte prijs",
 "evFcMonth": "Welke maand?",
 "evPricePub": "Prijs bij de openbare lader (per kWh, {c})",
 "evDist": "Reisafstand voor de vergelijking (km)",
 "mcDefKm": "Standaard: 100 km",
 "mcDefDkm": "Standaard: 40 km",
 "mcReset": "Resetten",
 "mcHomeUse": "Je thuisprijs uit stap 2 wordt gebruikt: {p} per kWh.",
 "mcHomeNone": "Vul in het veld hierboven in wat je thuis betaalt om het resultaat te zien.",
 "evAssume": "We gaan uit van {p} per kWh, een gangbare openbare snellaadprijs in Zweden ({d}). Pas die aan naar je eigen prijs.",
 "evOld": "Deze referentie is ouder dan 90 dagen.",
 "evNoRef": "We hebben geen gangbare prijs voor {c}. Vul je eigen prijs in.",
 "evFcNote": "Schatting voor {m}: {p} per kWh inclusief btw. Gebaseerd op het gemiddelde van de afgelopen 12 maanden, dus het kan er ongeveer 40 tot 60 % naast zitten.",
 "evFcNow": "De huidige beursprijs zou {p} per kWh geven.",
 "evNeeds": "Voeg toe om het resultaat te zien: {x}.",
 "mcVerE": "Laden is goedkoper. Over 100 km bespaar je ongeveer {s}.",
 "mcVerP": "Tanken is nu goedkoper. Over 100 km bespaart benzine je ongeveer {s}.",
 "mcVerS": "Laden en tanken kosten ongeveer evenveel.",
 "mcPer100": "per 100 km",
 "evElec": "Elektriciteit",
 "evPet": "Benzine",
 "evAtT": "Deze cijfers gelden voor {t} °C buiten.",
 "mcTripLine": "Een reis van {k} km kost ongeveer {e} in jouw auto (eerst de accu, daarna benzine), tegen {p} met alleen benzine.",
 "evTripMix": "De accu gaat ongeveer {k} km van de reis mee; de rest rijd je op benzine.",
 "evBreak": "Laden blijft goedkoper zolang je minder dan {v} per kWh betaalt.",
 "mcYouPay": "Je betaalt {u} per kWh.",
 "evStTitle": "Benzineprijs waarmee we vergeleken",
 "evAvg": "Gemiddelde van de 5 dichtstbijzijnde tankstations: {p} per liter",
 "evStFrom": "Gemeten vanaf {w}. Verschuif de kaart, of tik op Mijn locatie gebruiken op de kaart, om dit te wijzigen.",
 "evMyPos": "je positie",
 "evMapC": "het midden van de kaart",
 "evSetAside": "{n} dichterbij gelegen tankstation(s) zijn overgeslagen omdat hun prijzen niet konden worden geverifieerd.",
 "evNoSt": "Geen benzineprijzen in de buurt in {c}. Verschuif de kaart of gebruik je positie.",
 "evFew": "Er zijn in de buurt slechts {n} tankstation(s) met een prijs gevonden.",
 "evOwnNote": "Een schatting op basis van de cijfers die je hebt ingevoerd en benzineprijzen in de buurt.",
 "mxTitle": "Weer: kou maakt elektrisch rijden korter",
 "mxIntro": "Bij koud weer gaat de accu minder km mee, dus een groter deel van de reis rijd je op benzine.",
 "mxTemp": "Welke temperatuur moeten we gebruiken?",
 "mxAuto": "Weer bij mij in de buurt",
 "mxManual": "Ik typ een temperatuur",
 "mxTempIn": "Temperatuur (°C)",
 "mxT": "We gebruiken {t} °C ({s}).",
 "mxSrc_forecast": "de weersverwachting van vandaag op je positie",
 "mxSrc_normal": "gebruikelijk voor deze maand op je positie",
 "mxSrc_manual": "door jou getypt",
 "mxSrc_none": "onbekend",
 "mxNone": "Nog geen weergegevens, dus de cijfers gaan uit van mild weer (ongeveer 20 graden).",
 "mxNoneM": "Typ een temperatuur, anders gaan de cijfers uit van mild weer (ongeveer 20 graden).",
 "mxPos": "Gebruikte positie: {p} (afgerond op 0,1 graad).",
 "mxPosUpd": "Mijn huidige positie gebruiken",
 "mxPrivShort": "Om het weer op te halen sturen we je positie, afgerond op 0,1 graad, naar de weerdienst Open-Meteo. Er wordt niets verstuurd totdat je op de knop tikt.",
 "mxAllow": "Weer van vandaag ophalen",
 "mxTripH": "Wat kost een reis?",
 "mxTripI": "Korte ritten rijd je grotendeels op de accu. Op langere ritten neemt de benzinemotor de rest over.",
 "mxTrip": "Reis",
 "mxEl": "Op de accu",
 "mxPet": "Benzine verbruikt",
 "mxCostT": "Kosten",
 "mxCost100": "Kosten van 100 km",
 "mxBand": "Voor 100 km liggen de kosten waarschijnlijk tussen {lo} en {hi}.",
 "mxDaily": "Hoeveel km rijd je op een gewone dag?",
 "mxDay": "Bij {d} km per dag dekt de accu ongeveer {s} procent van je ritten bij {t} °C, en brandstof en elektriciteit samen kosten ongeveer {m} per maand.",
 "mxDay0": "Bij {d} km per dag dekt de accu ongeveer {s} procent van je ritten, en brandstof en elektriciteit samen kosten ongeveer {m} per maand.",
 "mxNeed": "Voeg toe om de reiskosten te zien: {x}.",
 "mxHow": "Hoe dit wordt berekend (technisch)",
 "hq_kwh": "Wat is een kWh?",
 "ha_kwh": "Een kWh (kilowattuur) is de eenheid waarin elektriciteit wordt verkocht, zoals een liter benzine. Voorbeeld: de accu van een Santa Fe bevat ongeveer 14 kWh. Bij 2,50 SEK per kWh kost een volle lading ongeveer 35 SEK.",
 "hq_range": "Wat is het bereik, en wat is WLTP?",
 "ha_range": "Het bereik is hoe ver de auto op een volle accu rijdt voordat de benzinemotor bijspringt. WLTP is de officiële test achter dit cijfer; in de praktijk is het meestal wat minder. Voorbeeld: Santa Fe plug-in hybride, officieel 54 km, ongeveer 41 km in het dagelijks gebruik.",
 "hq_price": "Waar vind ik mijn elektriciteitsprijs?",
 "ha_price": "Op je energierekening, of bij je energiebedrijf. Gebruik het totaal per kWh inclusief netkosten, belasting en btw. Ken je alleen de prijs van de elektriciteit zelf, open dan hieronder \"Mijn echte elektriciteitsprijs uitrekenen\". Voorbeeld: 2,50 SEK per kWh.",
 "hq_loss": "Wat is laadrendement?",
 "ha_loss": "Bij het laden gaat wat elektriciteit als warmte verloren. Als je 10 kWh uit het stopcontact afneemt, komt bij de standaard van 87 procent ongeveer 8,7 kWh in de accu.",
 "hq_break": "Wat is de break-evenprijs?",
 "ha_break": "Dit is de elektriciteitsprijs waarbij laden en tanken per km evenveel kosten. Eronder is laden goedkoper. Voorbeeld: een Santa Fe met benzine van ongeveer 16 SEK per liter komt uit op ongeveer 5,4 SEK per kWh.",
 "hq_weather": "Welke gegevens worden verstuurd?",
 "hq_spot": "Wat is de beursprijs (spotprijs)?",
 "ha_spot": "De spotprijs is de uurprijs op de energiebeurs, vóór netkosten, belasting en btw. De prijzen die hier staan, tellen de netkosten, belasting en btw uit je tarief erbij op (het voorbeeldtarief tot je het wijzigt in stap 2), dus ze kunnen hoger zijn dan de prijs die je hebt ingevoerd.",
 "hq_area": "Wat is een prijsgebied?",
 "ha_area": "Zweden heeft vier elektriciteitsprijsgebieden, SE1 (noord) tot SE4 (zuid). Op je energierekening staat het jouwe.",
 "hq_95": "Wat is benzine 95?",
 "ha_95": "Gewone benzine met octaangetal 95, de meest gebruikte soort. De vergelijking gebruikt de prijs van deze soort.",
 "hq_cold": "Hoe koud weer de kosten verandert",
 "hq_whatif": "Wat als de elektriciteitsprijs verandert?",
 "hq_formula": "Formule tonen",
 "tfTitle": "Mijn echte elektriciteitsprijs uitrekenen (optioneel)",
 "tfIntro": "Weet je niet wat je per kWh betaalt? Vul de bedragen van je energierekening in en wij rekenen het uit. De velden bevatten een voorbeeld; wijzig wat afwijkt. Wordt alleen op dit apparaat bewaard.",
 "tfArea": "Jouw prijsgebied (SE1 tot SE4)",
 "tfFieldsNote": "Bedragen zijn per kWh en exclusief btw, tenzij anders vermeld.",
 "tfVar": "Extra kosten per kWh van je energiebedrijf",
 "tfMarkup": "Opslag van het energiebedrijf per kWh",
 "tfDisc": "Jouw korting per kWh",
 "tfRetFee": "Maandelijkse kosten energiebedrijf (indien niet kwijtgescholden)",
 "tfDiscUntil": "Korting geldig tot",
 "tfFeeUntil": "Maandelijkse kosten kwijtgescholden tot",
 "tfTransfer": "Netkosten per kWh (transport van elektriciteit)",
 "tfTax": "Energiebelasting per kWh",
 "tfGrid": "Netabonnement per maand",
 "tfVat": "Btw (%)",
 "tfKwh": "Elektriciteitsverbruik per maand (kWh)",
 "tfReset": "Terug naar voorbeeld",
 "tfHead": "Je volgende kWh kost nu ongeveer {v} inclusief btw.",
 "tfAll2": "Gemiddeld over een maand met alle vaste kosten (bij {k} kWh per maand) betaal je ongeveer {a} per kWh.",
 "tfUse": "{v} als mijn prijs gebruiken",
 "tfMarg": "Gebaseerd op een spotprijs van {s} exclusief btw ({w}).",
 "tfEx": "Deze velden bevatten nog het voorbeeldtarief, dus deze prijs is ook een voorbeeld.",
 "tfSpotNext": "het gemiddelde van de gepubliceerde dagen",
 "tfSpotMonth": "het gemiddelde van {m}",
 "spTitle": "Elektriciteitsspotprijs in {c}",
 "spIntro": "Groothandelsprijs (day-ahead) van de energiebeurs, per kWh. Excl. btw, netkosten en belastingen, dus je rekening is hoger. Het tariefmodel \"Mijn echte prijs uitrekenen\" geldt alleen voor Zweden.",
 "spZone": "Prijszone",
 "spNone": "Nog geen prijsgegevens voor deze zone.",
 "spDay": "gemiddeld {a} per kWh.",
 "spCheap": "Goedkoopste {n} uren: {a} tot {b}, ongeveer {p} per kWh.",
 "spMonths": "Wat de spotprijs de komende 12 maanden ongeveer kan zijn",
 "spEst": "Een schatting op basis van het gemiddelde van de afgelopen 12 maanden. Het is geen prognose en geen belofte; de bandbreedte is de gebruikelijke spreiding.",
 "spNoHist": "De schatting voor 12 maanden verschijnt zodra een vol jaar aan historie is geladen.",
 "spSrc": "Bron: ENTSO-E Transparency Platform, zone {z}, bijgewerkt {d}.",
 "spIntroSe": "Groothandelsprijs (day-ahead) van de energiebeurs, per kWh, zonder btw, netkosten of belastingen. Kies hierboven een elektrische auto of plug-in hybride om er je echte prijs van te maken.",
 "opTitle": "Wanneer is elektriciteit goedkoop?",
 "opNone": "Nog geen prijsgegevens. Dit onderdeel wordt gevuld zodra het bestand met elektriciteitsprijzen is gepubliceerd.",
 "opNoArea": "De prijsgegevens bevatten niets voor gebied {a}. Kies in stap 2 een ander gebied.",
 "opDays": "De komende dagen",
 "opDaysI": "De prijzen voor de komende dagen komen van de energiebeurs. Laden in de goedkoopste uren bespaart geld.",
 "opWin": "het goedkoopste moment om te laden is {a} tot {b}, ongeveer {p} per kWh. Een volle lading (ongeveer {k} kWh) kost dan ongeveer {c}.",
 "opMonths": "Wat elektriciteit de komende 12 maanden ongeveer kan kosten",
 "opEst": "Een ruwe schatting: het gemiddelde van de afgelopen 12 maanden, voor de komende maanden naar de laatste maand getrokken, doorgerekend met jouw tarief. Het is geen belofte. De lijn markeert de schatting; het omlijste deel is een bereik waarbinnen ongeveer 9 van de 10 voorbije maanden vielen (slechts 3 jaar historie, dus ruw, en wintermaanden kunnen er ver boven liggen). Vanaf de vierde maand wordt alleen het bereik getoond.",
 "opSel": "{a} per kWh inclusief btw (meestal {l} tot {h}).",
 "opSpot": "Als de beursprijs",
 "opPerKwh": "Je betaalt per kWh",
 "opPer100": "100 km kost",
 "opBreak": "Bij benzine van {p} per liter is rijden op de accu goedkoper dan benzine zolang de beursprijs onder {s} per kWh blijft.",
 "opSrc": "Beursprijzen van {s}, gebied {a}, bijgewerkt {d}.",
 "mcYour": "jouw {m}",
 "mcYourCar": "je auto",
 "mcSum_nocar": "Begin met het kiezen van je auto. Dat duurt ongeveer een minuut, daarna kunnen we je vertellen of laden of tanken goedkoper is.",
 "mcBtn_car": "Mijn auto kiezen",
 "mcSum_needcar": "Je auto is bijna ingesteld. Nog ontbrekend: {x}.",
 "mcBtn_fill": "Vul in wat ontbreekt",
 "mcSum_needelec": "Je auto is ingesteld. Eén ding ontbreekt: wat je thuis voor elektriciteit betaalt.",
 "mcBtn_elec": "Elektriciteitsprijs invoeren",
 "mcSum_needpet": "We zien nog geen benzineprijzen bij je in de buurt, dus we kunnen niet vergelijken. Verschuif de kaart naar een plek met tankstations, of tik op Mijn locatie gebruiken op de kaart.",
 "mcSum_petrolOnly": "Je benzineauto kost bij de prijzen in de buurt ongeveer {p} per 100 km.",
 "mcSum_e": "Op dit moment kost rijden met {car} op elektriciteit ongeveer {e} per 100 km. Op benzine kost het ongeveer {p}. Laden is goedkoper zolang je minder dan {b} per kWh betaalt.",
 "mcSum_p": "Op dit moment is benzine goedkoper: ongeveer {p} per 100 km tegen {e} op elektriciteit. Elektriciteit wint onder {b} per kWh.",
 "mcSum_s": "Op dit moment kosten elektriciteit en benzine voor {car} ongeveer evenveel: ongeveer {e} per 100 km. Laden is goedkoper onder {b} per kWh.",
 "mcSum_cold": "Deze cijfers gelden voor {t} °C buiten: bij kou gaat de accu minder km mee.",
 "mcSum_trust": "Gebaseerd op benzineprijzen bij de 5 dichtstbijzijnde tankstations en de laadprijs die in dit antwoord is gebruikt.",
 "mcProg": "Stap {n} van 4: {x}",
 "mcProgX1": "kies je auto",
 "mcProgX2": "voer je elektriciteitsprijs in",
 "mcProgX3": "haal benzineprijzen bij je in de buurt op",
 "mcSt_done": "Klaar",
 "mcSt_todo": "Invoer nodig",
 "mcSt_wait": "Wachten",
 "mcSt_ready": "Gereed",
 "mcAdv": "Geavanceerde instellingen",
 "mcAdvStd": "Alles staat op standaard",
 "mcAdvChg": "Je hebt gewijzigd: {x}",
 "mcNmKm": "reisafstand",
 "mcNmEff": "laadrendement",
 "mcNmCard": "pinpaskosten",
 "noonIn": "Prijzen hier kunnen alleen om 12:00 uur stijgen. Eerstvolgende mogelijke stijging over {t}: tanken daarvoor is meestal goedkoper dan er net na.",
 "noonPast": "Prijzen hier konden vandaag om 12:00 uur stijgen. Tanken vóór de middag is meestal goedkoper dan er net na.",
 "mcApp": "App-instellingen",
 "trdLine": "Meestal het goedkoopst: {x}",
 "trd_night": "nacht",
 "trd_morning": "ochtend",
 "trd_afternoon": "middag",
 "trd_evening": "avond",
 "stMore": "Meer",
 "stMoreS": "Brandstofkosten voor je auto, voorzieningen, de moeite van het rijden waard, bronnen en leeftijd",
 "mcDet": "Details",
 "mcDetS": "Temperatuur, reiskosten, prijzen in de buurt, elektriciteitstarief, geavanceerde instellingen",
 "mcAppS": "Taal, uiterlijk, valuta, navigatie-app, adressuggesties",
 "mcBev": "{m} rijdt alleen op elektriciteit of waterstof, dus er is geen benzine om mee te vergelijken. Dit tabblad is voor plug-in hybrides.",
 "mcSt_assumed": "Aangenomen",
 "mcPayPub": "Je betaalt {u} per kWh bij de openbare lader.",
 "mcPayAssume": "We gaan uit van {u} per kWh (gangbaar openbaar snelladen). Voer in stap 2 je eigen prijs in voor een nauwkeurig antwoord.",
 "mcPayFc": "Schatting op basis van eerdere jaren: {u} per kWh. De echte prijs kan hoger of lager zijn.",
 "opWhy": "Deze prijzen zijn de beursprijs van elk uur plus netkosten, belasting en btw uit het tarief in stap 2, dus ze kunnen sterk afwijken van de ene prijs die je hebt ingevoerd.",
 "opYouLess": "Je eigen prijs is {u} per kWh. De goedkoopste uren hierboven zijn ongeveer {d} per kWh goedkoper.",
 "opYouMore": "Je eigen prijs is {u} per kWh. De goedkoopste uren hierboven zijn ongeveer {d} per kWh duurder.",
 "opAbove": "Zelfs in de goedkoopste uren kost laden meer dan de break-evenprijs van {b} per kWh, dus in deze uren is benzine goedkoper.",
 "opEstWhy": "Berekend uit de beursprijs en het tarief in stap 2, dus de cijfers kunnen afwijken van de prijs die je hebt ingevoerd.",
 "ha_weather": "De buitentemperatuur komt van Open-Meteo (open-meteo.com, CC BY 4.0). We sturen alleen je positie, afgerond op 0,1 graad (ongeveer 11 km); als je positie niet wordt gedeeld, gebruiken we het midden van de kaart. Zoals bij elk webverzoek ziet Open-Meteo ook je IP-adres en browsertype, dus de afronding verbergt niet waar je bent voor hen. Er wordt niets opgehaald totdat je op Weer van vandaag ophalen tikt; kies Ik typ een temperatuur en er wordt niets verstuurd. De afgeronde positie blijft op dit apparaat tot je op Huidige positie gebruiken tikt. Resultaten worden op dit apparaat bewaard. Elektriciteitsprijzen komen uit ons eigen databestand, zonder je positie.",
 "ha_formula": "Prijs van één extra kWh = (spot + variabele kosten) × (1 + btw) + (opslag − korting + transport + belasting) × (1 + btw). Maandelijkse kosten maken er geen deel van uit; ze komen alleen in het gemiddelde inclusief alles.",
 "chgChip": "Laadpalen (Type 2)",
 "chgZoom": "Zoom verder in op een plaats om laadpalen te zien.",
 "chgNoData": "Nog geen laadpaalgegevens voor {c}.",
 "chgCap": "De {n} palen het dichtst bij het midden van de kaart worden getoond. Zoom in om meer te zien.",
 "chgLoadFail": "Laadpalen konden niet worden geladen. Probeer het later opnieuw.",
 "chgPost": "Laadpaal",
 "chgOp": "Exploitant",
 "chgOpUnk": "Niet vermeld",
 "chgPower": "Vermogen",
 "chgKwVal": "{k} kW",
 "chgKwNone": "niet vermeld",
 "chgKwLow": "tot 7 kW",
 "chgKwMid": "8 tot 22 kW",
 "chgKwHigh": "meer dan 22 kW",
 "chgPoints": "Laadpunten",
 "chgParking": "Parkeren",
 "chgCar": "Je auto laadt met maximaal {c} kW.",
 "chgCarFast": "Een snellere paal laadt hem niet sneller.",
 "chgParkYes": "Parkeerkosten: de bron zegt dat die er zijn.",
 "chgParkHint": "Parkeerkosten: de brontekst wijst erop (niet geverifieerd).",
 "chgParkNone": "Parkeerkosten: niet vermeld in de bron.",
 "chgTagFree": "Gratis, volgens de brontekst",
 "chgTagCard": "Laadpas of app nodig",
 "chgTagNotice": "Vooraf de exploitant op de hoogte stellen",
 "chgTagPay": "Betalen ter plaatse",
 "chgTagTether": "Kabel vast aan de paal",
 "chgTagH24": "24/7 open, volgens de bron",
 "chgListed": "Vermelding per {d}. Actuele beschikbaarheid (vrij of bezet, defect) wordt hier niet getoond.",
 "chgNote": "Opmerking van de bron (niet geverifieerd): “{n}”",
 "chgVer": "Laatst geverifieerd in {y}.",
 "chgStale": "Deze gegevens zijn {d} dagen oud en kunnen verouderd zijn.",
 "chgPrFree": "Gratis. De brontekst zegt dat; controleer het bord bij de paal.",
 "chgPrOwn": "Je eigen prijs: {p} per kWh (uit Mijn auto). Start- en parkeerkosten zijn niet inbegrepen.",
 "chgPrList": "Lijstprijs {f}ongeveer {p} per kWh{s}. Controleer bij de exploitant. Gezien {d}.",
 "chgPrStart": ", plus {s} startkosten",
 "chgPrNoStart": ", startkosten niet gepubliceerd",
 "chgPrOld": "Laatst gezien {d}, meer dan 90 dagen geleden: ongeveer {p} per kWh. Niet gebruikt in de schatting. Controleer bij de exploitant.",
 "chgPrNone": "Prijs niet gepubliceerd.",
 "chgFrom": "vanaf ",
 "chgMemSub": "Met een abonnement: ongeveer {p} per kWh (niet gebruikt in de schatting).",
 "chgMemReg": "Met registratie of de app van de exploitant: ongeveer {p} per kWh (niet gebruikt in de schatting).",
 "chgIdleU": "Blokkeerkosten: {a} na {m} min, per minuut of per sessie niet vermeld.",
 "chgIdleMin": "Blokkeerkosten: {a} per minuut na {m} min.",
 "chgIdleSes": "Blokkeerkosten: {a} na {m} min.",
 "chgTime": "Een volle accu ({k} kWh) duurt ongeveer {h}.",
 "chgCostEst": "Geschatte kosten: ongeveer {c}{x}.",
 "chgCostFree": "Geschatte kosten: gratis, zoals de bron zegt.",
 "chgCostNone": "Geen kostenschatting omdat de prijs niet is gepubliceerd.",
 "chgCostOld": "Geen kostenschatting omdat de lijstprijs te oud is.",
 "chgCostRange": "{a} tot {b}",
 "chgCostStart": ", inclusief startkosten",
 "chgCostIdle": ", inclusief blokkeerkosten",
 "chgNoBatt": "Stel je accucapaciteit in bij Mijn auto om een kostenschatting te zien.",
 "chgNoCarKw": "Stel het laadvermogen van je auto in bij Mijn auto om de laadtijd te zien.",
 "chgNav": "Navigeren",
 "chgDetails": "Details",
 "chgSrc": "Gegevens: {a}. Prijzen maken geen deel uit van deze gegevens: ze komen uit onze eigen gedateerde tabel met lijstprijzen.",
 "acSet": "Adressuggesties van een onlinedienst",
 "acOn": "Aan",
 "acOff": "Uit",
 "acPriv": "Suggesties voor plaatsen in je eigen gegevens werken zonder dienst. Voor adressen worden wat je typt en je afgeronde kaartpositie naar photon.komoot.io (OpenStreetMap-gegevens) gestuurd. Zet het uit om alles op je apparaat te houden.",
 "acCity": "Plaats",
 "acStation": "Tankstation",
 "acAddr": "Adres",
 "acFoot": "Adressuggesties: photon.komoot.io, OpenStreetMap-gegevens. Uitschakelen kan bij Instellingen.",
 "rtShBusy": "Er loopt een routezoekopdracht. Open de link opnieuw wanneer die klaar is.",
 "mcElecW": "Dat lijkt hoog voor euro. Als je kronen hebt ingevoerd, wijzig dan de valuta naast het veld.",
 "chgSumN": "Je accu is leeg bij aankomst. {n} openbare Type 2-palen binnen {r} km van de bestemming{b}. De lijst staat onder Details.",
 "chgSumN1": "Je accu is leeg bij aankomst. Eén openbare Type 2-paal binnen {r} km van de bestemming{b}. Details staan onder Details.",
 "chgSumNone": "Je accu is leeg bij aankomst, en onze gegevens bevatten geen openbare Type 2-paal binnen {r} km van de bestemming. Controleer of je hotel of bestemming laadmogelijkheden heeft.",
 "chgSumFree": ", door de bron als gratis aangemerkt",
 "chgSumCost": ", de goedkoopste ongeveer {c} voor een volle lading (schatting)",
 "chgNearH": "Laden bij de bestemming",
 "chgNearN": "{n} openbare Type 2-palen binnen {r} km van de bestemming.",
 "chgNearN1": "Eén openbare Type 2-paal binnen {r} km van de bestemming.",
 "chgNearNone": "Geen openbare Type 2-paal in onze gegevens binnen {r} km van de bestemming.",
 "chgNearSort": "Eerst de goedkoopste bekende, dan gratis, dan prijs niet gepubliceerd. {m} van {n} getoond.",
 "chgNearKw": "Vermogen: {x}.",
 "chgNearKwN": "{g}: {n}",
 "chgNearKwU": "niet vermeld: {n}",
 "chgNearHotel": "Blijf je overnachten? Vraag het hotel eerst naar laadmogelijkheden. Een volle accu duurt ongeveer {h} bij {c} kW.",
 "chgNearHotel0": "Blijf je overnachten? Vraag het hotel eerst naar laadmogelijkheden.",
 "chgNearAway": "{d} van de bestemming",
 "chgShortFree": "gratis",
 "chgShortNone": "prijs niet gepubliceerd",
 "chgShortCost": "ongeveer {c}",
 "chgShortOld": "prijs te oud",
 "chgDestN": "Je hebt laden bij de bestemming aangevinkt. In onze gegevens liggen {n} openbare Type 2-palen ook binnen {r} km, voor het geval het hotel er geen heeft.",
 "chgDestN1": "Je hebt laden bij de bestemming aangevinkt. In onze gegevens ligt ook één openbare Type 2-paal binnen {r} km, voor het geval het hotel er geen heeft.",
 "chgDestN0": "Je hebt laden bij de bestemming aangevinkt. We hebben geen openbare Type 2-paal binnen {r} km, dus controleer of de bestemming echt laadmogelijkheden heeft.",
 "hq_chgWhat": "Wat toont dit?",
 "ha_chgWhat": "Openbare Type 2-laadpalen uit NOBIL, het officiële register, in Zweden en Noorwegen, en van ChargeFinder (met toestemming gebruikt) in Denemarken en Duitsland. Een paal kan defect zijn of verwijderd. Prijzen staan niet in die gegevens. We tonen je eigen prijs uit Mijn auto als je die hebt ingesteld, anders de gepubliceerde AC-lijstprijs van de exploitant uit onze eigen gedateerde tabel, gemarkeerd met controleer bij exploitant. Hebben we geen van beide, dan staat er prijs niet gepubliceerd. Gratis wordt alleen getoond als de brontekst gratis zegt. De kosten zijn een schatting voor een volle accu met het vermogen waarmee je auto laadt.",
 "hq_chgWhat2": "Wat toont dit?",
 "ha_chgWhat2": "Openbare Type 2-laadpalen bij de bestemming uit NOBIL, het officiële register, in Zweden en Noorwegen, en van ChargeFinder (met toestemming gebruikt) in Denemarken en Duitsland. Een paal kan defect zijn of verwijderd. Prijzen staan niet in die gegevens. We gebruiken je eigen prijs uit Mijn auto als je die hebt ingesteld, anders de gepubliceerde AC-lijstprijs van de exploitant uit onze eigen gedateerde tabel (controleer bij exploitant). Hebben we geen van beide, dan staat er prijs niet gepubliceerd. Je auto laadt langzaam, dus de snelheid van een paal maakt niet uit; prijs en extra kosten wel.",
 "rtShBtn": "Dit plan delen",
 "rtShLine": "De link bevat de begin- en eindplaatsen met hun coördinaten (als je vanuit huis vertrekt, is dat ook waar je woont) en de uitgangspunten van dit plan: brandstof, accu, reserve, snelheid, waarde van tijd en een openbare laadprijs. Je autoprofiel en thuiselektriciteitstarief zitten er niet in. Er wordt niets op een server opgeslagen.",
 "rtShCopied": "Link gekopieerd",
 "rtShManual": "Kopieer de link uit het veld hieronder",
 "rtShFail": "Dit plan kan niet in een link worden opgenomen.",
 "rtShText": "Brandstofplan {a} naar {b}",
 "rtShOpened": "Plan geopend via een gedeelde link. Begin, bestemming en uitgangspunten komen uit de link; voor al het andere worden je eigen autoprofiel en prijzen gebruikt.",
 "rtShAc": "Openbare AC-prijs uit de link: {p} {c} per kWh.",
 "rtShBad": "Deze planlink is beschadigd of onvolledig en is daarom niet geopend. Vraag om een nieuwe link, of voer de route zelf in.",
 "rtShVer": "Deze planlink gebruikt formaat {v}, dat deze versie van de pagina niet kent. Laad de pagina opnieuw om bij te werken, of voer de route zelf in.",
 "rtShNote": "Een gedeelde planlink bevat de begin- en eindplaatsen met hun coördinaten en de uitgangspunten van het plan; er wordt niets op een server opgeslagen.",
 "rtDest0": "De tank haalt de bestemming (met {r} L in reserve). Om daar te tanken: {n}, {p} per liter.",
 "rtDestRoute": "Tanken onderweg is {d} per liter goedkoper dan bij de bestemming ({n}, {p}).",
 "rtDestNeed": "De stop is nodig omdat de tank de bestemming niet haalt. Bij de bestemming is {n} het goedkoopst, {p} per liter.",
 "rtAsmCar": "{t} L tank · {c} L/100 km",
 "rtAsmTitle": "Tank en instellingen",
 "rtCarEdit": "Auto en verbruik wijzigen",
 "rtAssume": "Berekend voor een tank van {t} L, {c} L/100 km, {s}, {r} L reserve.",
 "rtStartFull": "vertrek met een volle tank",
 "rtStartPct": "vertrek met een tank die {p} % vol is",
 "rtAssumeEdit": "Wijzigen",
 "rtStopMore": "Bron en details",
 "rtDataFail": "Brandstofprijzen voor deze route konden niet worden geladen ({c}). Controleer je verbinding en probeer het opnieuw.",
 "rtRetry": "Opnieuw proberen",
 "rtMissing": "Prijzen uit {c} konden niet worden geladen en maken daarom geen deel uit van dit plan.",
 "rtPlanNoneStops": "Deze reis is te lang voor één plan: bij ongeveer {t} km per tank zijn ongeveer {n} tankstops nodig, en de planner verwerkt er maximaal {m}. Splits de reis in twee etappes met een stop onderweg.",
 "rtPlanNoneGap": "Geen veilig plan gevonden: je brandstof en reserve brengen je ongeveer {r} km van de {d} km (tot km {at}), en de volgende pomp met een prijs ligt op km {to}. Voeg startbrandstof toe, verlaag de reserve of controleer de pompen hieronder.",
 "rtPlanNone2": "Geen veilig plan gevonden: je brandstof en reserve brengen je ongeveer {r} km van de {d} km. Voeg startbrandstof toe, verlaag de reserve of controleer de pompen hieronder.",
 "rtPlanUndated2": "Let op: {u} van de {n} stops vertrouwen op een prijs zonder tijdstempel. Controleer de prijs bij de pomp.",
 "rtFill": "Tanken bij een stop",
 "rtFillFull": "Tank vullen",
 "rtFillNeed": "Alleen wat nodig is",
 "rtFillH": "“Tank vullen” is eenvoudig te volgen en kost een paar euro meer. “Alleen wat nodig is” geeft het goedkoopste plan.",
 "rtAsmFull": "volle tank bij elke stop",
 "rtAsmNeed": "alleen wat nodig is bij elke stop",
 "rtFillAll": "Vult de tank bij elke stop.",
 "rtFillPart": "Koopt bij elke stop alleen wat nodig is.",
 "rtFillFallback": "Een volle tank bij elke stop werkte niet voor deze reis, dus bij sommige stops wordt alleen genomen wat nodig is.",
 "popMove": "Sleep om te verplaatsen",
 "sheetToggle": "Paneel uitklappen of inklappen",
 "typeQ": "Waarop rijdt je auto?",
 "typeIce": "Benzine of diesel",
 "typeIceD": "Brandstofprijzen, reis en route",
 "typeHev": "Hybride (zonder stekker)",
 "typeHevD": "Laadt zichzelf op: brandstofprijzen, reis en route",
 "typePhev": "Plug-in hybride",
 "typePhevD": "Brandstof en elektriciteit: wat is vandaag goedkoper?",
 "typeEv": "Elektrisch",
 "typeEvD": "Laden: waar, wanneer en wat het kost",
 "carHev": "Hybride (zonder stekker)",
 "mcGoCharge": "Laden, de elektriciteitsprijs en de resultaten staan op het tabblad Laden",
 "mcIntro": "Vertel ons over je auto: kies je model en wij vullen de gegevens in.",
 "mcSum_hev": "Een hybride zonder stekker laadt zichzelf op tijdens het rijden, dus er is niets om te laden of te vergelijken. Brandstofprijzen, Reis en Route werken voor je auto. Kies voor plug-in hybrides en elektrische auto's dat type bij Mijn auto.",
 "tabCharge": "Laden",
 "chIntro": "Waar laad je vandaag: thuis, onderweg, of rijd je door op benzine?",
 "chSetup": "Stel je auto in bij Mijn auto",
 "chDay": "Jouw dag",
 "chToDay": "Accuniveau, afstanden en laadbeurten per week staan op het tabblad Laden",
 "wtcTitle": "Je instellingen van Waar laden",
 "wtcBody": "Waar laden vandaag? is nu onderdeel van Mijn auto. Je auto, prijzen, verbruikslogboek en afstanden van daaruit importeren? Er verlaat niets je apparaat.",
 "wtcImport": "Importeren",
 "wtcSkip": "Nu niet",
 "wtcDone": "Geïmporteerd. Controleer hieronder je auto en prijzen.",
 "vehProfiles": "Typische profielen (geen model)",
 "evTom": "Afstand morgen (km)",
 "evTrip": "Retourreis met een laadstop (km)",
 "mcTripH": "Optioneel. Toont of de reis met één stop lukt.",
 "evStop": "Laadstop (uren)",
 "xtTom": "Morgen",
 "xtTomEnough": "{km} km vraagt ongeveer {need} kWh uit de accu; die bevat {have} kWh: genoeg, niets te laden.",
 "xtTomLong": "{km} km is meer dan één accu ({range} km op elektriciteit). Laad onderweg, of rijd de rest op benzine.",
 "xtTomCharge": "{km} km vraagt ongeveer {need} kWh uit de accu; die bevat {have} kWh. Laad ongeveer {short} kWh ({h} u, {cost}).",
 "xtTrip": "Retourreis met een laadstop",
 "xtTripBatt": "De accu dekt nu ongeveer {km} km.",
 "xtTripAc": "Met een stop van {h} u bij {kw} kW kun je ongeveer {km} km elektrisch rijden.",
 "xtTripDc": "Met een snellaadstop van {h} u bij ongeveer {kw} kW kun je ongeveer {km} km elektrisch rijden.",
 "xtTripYes": "De reis van {km} km lukt volledig elektrisch.",
 "xtTripNoBev": "Er ontbreken ongeveer {km} km: ruwweg {kwh} kWh extra, dus plan een tweede stop.",
 "xtTripNoPhev": "Er ontbreken ongeveer {km} km: die rijd je op benzine, ongeveer {l} L ({cost}).",
 "evWk": "Laadbeurten per week",
 "mcWkH": "Gebruikt voor de jaarschatting. Leeg betekent 5 (een elektrische auto: 2).",
 "mcYear": "Per jaar: {w} laadbeurten per week (ongeveer {n} laadbeurten, de helft van het jaar met zomerwaarden en de helft met winterwaarden) bespaart ongeveer {s} ten opzichte van benzine.",
 "xtSpeed": "Hoe snel kun je laden?",
 "xtSource": "Bron",
 "xtFull": "Volle lading",
 "xtKmH": "Toegevoegd per uur",
 "xtLimit": "Beperkt door de AC-lader van je auto: {k} kW.",
 "xtNoLimit": "Het AC-laadvermogen van je auto is niet ingesteld (het veld bij Geavanceerde instellingen), dus het vermogen van elke bron wordt getoond zoals het is.",
 "xtDc": "Snelladen 10 tot 80 %",
 "xtAvg": "Gemiddeld vermogen",
 "xtMin": "Tijd",
 "xtDcNote": "Het piekvermogen van je auto is {p} kW. Het gemiddelde over 10 tot 80 % is ongeveer tweederde van het laagste vermogen van auto en laadstation: een ruwe schatting.",
 "xtPub": "Openbare laadprijzen in Zweden",
 "xtPubLine": "Lijstprijzen van de grote exploitanten per kWh: AC {ac}, snelladen (DC) {dc} kr, gecontroleerd {d}. Geen prijs per station.",
 "xtLog": "Verbruikslogboek",
 "xtLogH": "Voer in wat het stopcontact (of de laadbox) heeft geleverd en de kilometers die je daarna elektrisch hebt gereden. Met een paar invoeren krijg je je echte verbruik.",
 "xtLogKwh": "kWh bij het stopcontact",
 "xtLogKm": "km op elektriciteit",
 "xtLogAdd": "Aan het logboek toevoegen",
 "xtDel": "Verwijderen",
 "xtSummer": "Zomer",
 "xtWinter": "Winter",
 "xtLogRes": "Gemeten: zomer {s}, winter {w} kWh per 100 km (vereist minimaal 20 km per seizoen).",
 "xtLogUse": "Waarde {s} gebruiken ({v} kWh/100 km)",
 "kmFind": "Mijn gemeente zoeken (prijsgebied, belasting, netkosten)",
 "kmGrid": "netkosten {g} öre/kWh",
 "kmTax": "verlaagde energiebelasting",
 "kmAttr": "Grenzen: SCB (CC0). Prijsgebieden en energiebelastingzone: Boio El, boio.se/el (CC BY 4.0). Netkosten: Energimarknadsinspektionen (Ei), exploitant per gemeente: Boio El (CC BY 4.0). Alleen de gemeente wordt opgeslagen, nooit je positie.",
 "kmNone": "Geen Zweedse gemeente gevonden op je positie.",
 "kmErr": "Je gemeente kon niet worden opgezocht.",
 "kmWait": "Je positie wordt opgezocht…",
 "kmDenied": "Je positie is niet gedeeld.",
 "factoryReset": "Alles terugzetten naar fabrieksinstellingen",
 "factoryConfirm": "Tik nogmaals om alles te verwijderen wat op dit apparaat is opgeslagen",
 "factoryHint": "Verwijdert je auto, prijzen, favorieten, taal, uiterlijk en alle andere instellingen die op dit apparaat zijn opgeslagen. Er wordt niets op een server opgeslagen.",
 "mcSum_trustRef": "Benzineprijs: het landelijk gemiddelde voor Zweden (EU Weekly Oil Bulletin, week van {d}){tax}. Dit is een schatting, omdat de prijzen van tankstations bij je in de buurt niet actueel zijn.",
 "mcRefTax": ", plus de sindsdien doorgevoerde verhoging van de benzinebelasting van {a} per liter",
 "evSoc": "Huidig accuniveau (%)",
 "mcSocH": "Optioneel. Leeg betekent dat de accu op het laagste niveau staat, dus een volle lading wordt meegeteld.",
 "evHold": "Niveau hybridemodus (%)",
 "mcHoldH": "Waar een plug-in hybride de motor start en niet meer alleen op de accu rijdt (bij een elektrische auto: de reserve die je aanhoudt). Leeg betekent 10.",
 "mcVerF": "De accu is al (bijna) vol: er valt niets nuttigs te laden.",
 "mcSum_f": "Je accu staat op {s} %, bijna vol, dus er valt voor {car} bijna niets te laden. Nu aansluiten zou erg weinig toevoegen.",
 "mcCharge": "Eén lading {from}: ongeveer {kwh} kWh, {km} km elektrisch, {cost} om te laden, ongeveer {saved} bespaard ten opzichte van benzine{time}.",
 "mcFromSoc": "vanaf {s} %",
 "mcFromEmpty": "van het laagste niveau tot vol",
 "mcChargeTime": ", ongeveer {h} u bij {kw} kW",
 "vehTank": "Tankinhoud {l} L voor de gangbare uitvoering, van de fabrikant ({s}). Andere uitvoeringen kunnen afwijken.",
 "vehTankR": "Tankinhoud {l} L voor de gangbare uitvoering, van de fabrikant ({s}). Uitvoeringen variëren van {a} tot {b} L.",
 "mcVerC": "Nipt: laden en tanken kosten bijna evenveel zodra je de moeite van het aansluiten meetelt.",
 "mcSum_c": "Nipt voor {car}: ongeveer {e} per 100 km op elektriciteit en {p} op benzine. Het voordeel is te klein om zeker te zijn, omdat prijzen en verbruik schattingen zijn. Laden is duidelijk de moeite waard onder ongeveer {w} per kWh (break-even {b}).",
 "carEv": "Elektrische auto",
 "carConsEv": "Benzineverbruik van een vergelijkbare benzineauto (liter per 100 km)",
 "mcConsHEv": "Welke benzineauto zou je in plaats daarvan rijden? Voorbeeld: 7 betekent dat hij 7 liter benzine per 100 km gebruikt.",
 "vehEv": "Elektrische auto's (gegevens van de fabrikant)",
 "vehElec2": "Hyundai elektrisch",
 "mcTypeH": "Een plug-in hybride rijdt op benzine en op een accu die je via een stopcontact oplaadt. Plug-in hybrides en elektrische auto's kunnen met benzine worden vergeleken.",
 "mcSum_notphev": "Elektriciteit kan worden vergeleken voor plug-in hybrides en elektrische auto's. Kies een van beide onder \"Waarop rijdt je auto?\" als dat jouw auto is.",
 "mcEvNote": "De benzinekant is een vergelijkbare benzineauto met het verbruik dat je hebt ingevoerd. Routeplanning voor elektrische auto's is nog niet beschikbaar.",
 "brandUncertain": "Dit merk wijkt in onze controles tegen de officiële feed vaak een paar cent af.",
 "chainPrice": "Veel tankstations van deze keten tonen precies deze prijs: waarschijnlijk de lijstprijs van de keten. Jouw pomp kan afwijken.",
 "installMenu": "Open het menu van je browser en kies “App installeren” of “Toevoegen aan beginscherm”."
});
// I18N-NL-AUTO-END
// I18N-IT-AUTO-BEGIN (tools/i18n_apply.js)
Object.assign(I18N.it, {
 "fuelAll": "Tutti i carburanti",
 "tabMap": "Mappa",
 "tabSearch": "Cerca",
 "tabList": "Elenco",
 "tabListCount": "Elenco ({n})",
 "tabFilter": "Filtri",
 "nearbyTitle": "I più economici vicino a te",
 "bestPriceNearby": "Miglior prezzo nelle vicinanze",
 "noStationsNearby": "Nessun distributore entro {r} km in {c} per ora.",
 "panMore": "Sposta la mappa oppure riprova quando saranno caricati più dati.",
 "bestWithinDetail": "Il migliore entro {d} · {n} distributori entro {r} km in {c}",
 "yourCountry": "il tuo paese",
 "searchPhAddr": "Città, indirizzo o distributore…",
 "searchPhName": "Nome o marchio del distributore…",
 "tabAddress": "Indirizzo",
 "tabStationName": "Nome del distributore",
 "enterSearchQuery": "Inserisci una ricerca qui sopra",
 "enterLocationOrStation": "Inserisci un luogo o il nome di un distributore",
 "searching": "Ricerca in corso…",
 "locating": "Localizzazione in corso…",
 "nothingFoundFor": "Nessun risultato per \"{q}\"",
 "searchErrorPrefix": "Errore di ricerca: ",
 "stationsHeader": "Distributori",
 "sortDefault": "Predefinito",
 "sortPrice": "Per prezzo ↑",
 "sortDistance": "Per distanza",
 "loadingEllipsis": "Caricamento…",
 "loadingData": "Caricamento dei dati…",
 "noMatch": "Nessun distributore corrisponde. Prova a modificare i filtri.",
 "loadMore": "Carica altri {n}  ({rem} rimanenti)",
 "labelCountry": "Paese",
 "labelFuelType": "Tipo di carburante",
 "labelLanguage": "Lingua",
 "resetFilters": "Reimposta tutti i filtri",
 "allCountries": "Tutti i paesi",
 "fuelOpt95": "Benzina 95 ottani",
 "fuelOpt98": "Benzina 98+ ottani",
 "fuelOptDiesel": "Diesel",
 "fuelOptLPG": "GPL",
 "fuelOptCNG": "Metano (CNG)",
 "grade_A": "Fonte ufficiale · i distributori devono comunicare le variazioni di prezzo",
 "grade_B": "Fonte ufficiale · prezzi periodici / regolamentati",
 "grade_C": "Dati di terze parti · ora del prezzo sconosciuta",
 "grade_D": "Prezzi segnalati dalla community",
 "grade_L": "Solo posizione",
 "justNow": "proprio ora",
 "minAgo": "{m} min fa",
 "hAgo": "{h} h fa",
 "daysAgo": "{d} giorni fa",
 "priceTimeUnknown": "ora del prezzo sconosciuta",
 "checkedAt": " · acquisito {t}",
 "pulledNoTime": "nessun orario dalla fonte · acquisito da noi {t}",
 "priceSetAt": "orario della fonte: aggiornato {t}",
 "staleNote": "Fonte temporaneamente non disponibile — dati di {t}",
 "noPricesShort": "Nessun prezzo",
 "noGpsTitle": "Nessun GPS",
 "go": "Vai",
 "youAreHere": "Sei qui",
 "e10ok": "Compatibile E10",
 "geoNotSupported": "Geolocalizzazione non supportata.",
 "locErrorPrefix": "Errore di posizione: ",
 "permDenied": "Permesso negato.",
 "posUnavailable": "Posizione non disponibile.",
 "timedOut": "Tempo scaduto.",
 "statsStations": "{n} distributori",
 "installApp": "Installa l'app",
 "trustTitle": "Come valutiamo le fonti",
 "trustIntro": "Ogni prezzo indica da dove proviene e quanto è vecchio. Valutiamo la fonte dei dati di ogni paese, così sai quanto fidarti:",
 "trustLinkLabel": "Come valutiamo le fonti",
 "trustDismiss": "Ho capito",
 "reportedAgo": "segnalato {t}",
 "ageUnknown": "età sconosciuta",
 "srcLabel": "Fonte: {s}",
 "otherSources": "altre fonti ({n})",
 "sourcesDiffer": "le fonti differiscono",
 "regulatedMax": "massimo regolamentato — non è un prezzo del distributore",
 "convertedEur": "convertito da EUR",
 "routeTab": "Percorso",
 "rtPreview": "Anteprima",
 "rtFrom": "Da",
 "rtTo": "A",
 "rtPh": "Indirizzo o luogo",
 "rtMyLoc": "La mia posizione",
 "rtPickMap": "Scegli sulla mappa",
 "rtTapMap": "Tocca la mappa per impostare {w}",
 "rtStart": "la partenza",
 "rtEnd": "la destinazione",
 "rtWidth": "Ampiezza del corridoio",
 "rtHideUnknown": "Nascondi i prezzi di età sconosciuta",
 "rtSearching": "Ricerca dei luoghi…",
 "rtRouting": "Calcolo del percorso…",
 "rtLoading": "Caricamento dei prezzi: {c}…",
 "rtNoPlace": "Impossibile trovare “{q}”",
 "rtFail": "Impossibile calcolare un percorso — il server di routing gratuito potrebbe essere occupato. Riprova tra un momento.",
 "rtNone": "Nessuna pompa con prezzo entro {w} km dal percorso.",
 "rtSummary": "{d} km · circa {h} · {n} pompe con prezzo entro {w} km",
 "rtMedian": "Mediana del percorso {p} al litro",
 "rtAlong": "km {k} di {n}",
 "rtDetour": "+{k} km di deviazione (stima)",
 "rtVia": "Percorso passando di qui",
 "rtClear": "Cancella percorso",
 "worthYes": "Conviene — risparmi {s}",
 "worthNo": "Non conviene — costa {s} in più",
 "worthSame": "≈ Più o meno uguale (entro {s})",
 "worthClosest": "Questa è la pompa più vicina con un prezzo.",
 "worthVs": "{d} da {w} · rispetto a {n} ({a}) a {p}",
 "worthBreak": "conviene fino a {k} km di distanza",
 "worthYou": "te",
 "worthMap": "il centro della mappa",
 "worthMapNote": "Distanze dal centro della mappa — tocca il pulsante di localizzazione per usare la tua posizione.",
 "updAgo": "Aggiornato {t}",
 "updOld": "Aggiornato {t} — tocca per aggiornare",
 "updDone": "Aggiornato — {n} paesi aggiornati",
 "updNone": "Già aggiornato",
 "updFail": "Server non raggiungibile — vengono mostrati i dati salvati",
 "tripBorder": "Pieno oltre confine: conviene?",
 "tripFrom": "Fai il pieno qui",
 "tripTo": "…oppure vai a",
 "tripExtra": "Km extra, andata e ritorno: {k} km",
 "tripCons": "Consumo",
 "tripLper": "L / 100 km",
 "tripWorth": "Conviene — risparmi {s}",
 "tripNot": "Non conviene — costa {s} in più",
 "tripBreak": "Pareggio a circa {k} km extra (andata e ritorno). Pieno: {l} L, costo di guida incluso.",
 "tripRoad": "Viaggio: dove fare il pieno?",
 "tripDist": "Distanza (km)",
 "tripVia": "Paesi lungo il tragitto",
 "tripNeed": "Servono {l} L · {n} pieni con un serbatoio da {t} L",
 "tripBest": "Più economico: {c} — {s} in meno rispetto a {w}",
 "tripAll": "Carburante per tutto il viaggio, se acquistato in…",
 "tripPick": "Scegli almeno due paesi",
 "tripNote": "Usa il prezzo mediano dei distributori di ogni paese (EUR). I distributori reali variano — usa la scheda “Più economico in vista” per trovare il più economico vicino a te.",
 "sortView": "In vista",
 "navTitle": "Naviga con",
 "navRemember": "Usa questa app la prossima volta",
 "cancel": "Annulla",
 "navCopy": "Copia indirizzo",
 "navCopied": "Indirizzo copiato",
 "navOther": "Altra app…",
 "navPrefLabel": "App di navigazione",
 "navAsk": "Chiedi ogni volta",
 "installApp2": "Aggiungi alla schermata Home",
 "iosInstall": "Tocca il pulsante Condividi, poi “Aggiungi alla schermata Home”.",
 "cheapNone": "Nessun distributore con prezzo in vista — ingrandisci o sposta la mappa.",
 "cheapFar": "Ingrandisci prima su un paese.",
 "cheapResult": "{p} a {n} — il più economico tra {c} distributori in vista",
 "saved": "Salvati",
 "allSt": "Tutti",
 "noFavs": "Tocca la stella su un distributore per salvarlo qui.",
 "share": "Condividi",
 "copied": "Link copiato",
 "fillLine": "{l} L ≈ {c}",
 "nearGo": "Naviga verso il più economico",
 "nearSave": "{d}/L sotto la media della zona ({a}) — risparmi {s} su {l} L",
 "bbAbout": "Info",
 "bbSources": "Fonti",
 "brandTag": "Prezzi dei carburanti in tempo reale in ogni distributore d'Europa.",
 "cmpCheapest": "Più economico",
 "cmpPriciest": "Più caro",
 "cmpSpread": "{p}% sopra il più economico",
 "cmpMedian": "mediana",
 "cmpRange": "80% centrale dei distributori",
 "cmpNoData": "Le statistiche dei paesi compaiono dopo il prossimo aggiornamento dei dati.",
 "cmpNote": "Prezzo più basso per distributore di benzina 95 ottani / diesel, convertito in EUR al cambio BCE. Le righe sbiadite hanno pochi distributori con prezzo. La qualità dei dati varia da paese a paese — vedi i livelli delle fonti.",
 "cmpStations": "{n} distributori con prezzo",
 "lgPrice": "Prezzo rispetto al paese",
 "lgSource": "Livello della fonte",
 "lgCheap": "più economico",
 "lgDear": "più caro",
 "retry": "Riprova",
 "loadFail": "Impossibile caricare {c}",
 "offlineNote": "Sei offline — vengono mostrati i dati salvati, se disponibili",
 "mapBackup": "Passato a una mappa di riserva",
 "mapDown": "La mappa non è disponibile al momento — i prezzi funzionano comunque nell'elenco.",
 "lgToggle": "Cambia colori: prezzo / livello della fonte",
 "gradeInfo": "Come valutiamo le fonti",
 "poll_use": "Per cosa usi principalmente questa app?",
 "poll_use_cheapest": "Carburante più economico nelle vicinanze",
 "poll_use_route": "Pianificazione del percorso",
 "poll_use_ev": "Ricarica di un'auto elettrica",
 "poll_use_compare": "Confronto tra paesi",
 "poll_use_other": "Altro",
 "poll_next": "Cosa dovremmo sviluppare prossimamente?",
 "poll_next_alerts": "Avvisi sui prezzi",
 "poll_next_countries": "Più paesi",
 "poll_next_ev": "Informazioni migliori sulla ricarica",
 "poll_next_route": "Pianificatore di percorsi migliore",
 "poll_next_speed": "App più veloce",
 "poll_later": "Non ora",
 "poll_thanks": "Grazie, ci è di grande aiuto.",
 "fb_h": "Prezzi giornalieri su Facebook",
 "fb_sub": "Seguici, scrivi nei commenti la tua città e ti risponderemo con le pompe più economiche vicino a te.",
 "fb_btn": "Segui su Facebook",
 "fb_later": "Non ora",
 "notPlausible": "Non plausibile",
 "npExcluded": "Non usato per classifiche, colori o medie.",
 "np_far_from_country": "lontano dai prezzi tipici di questo paese",
 "np_octane_order": "questo prezzo del 98 è inferiore al prezzo del 95 nello stesso distributore o della stessa fonte",
 "np_outside_eur_band": "fuori da qualsiasi fascia di prezzo realistica",
 "np_inconsistent_fuels": "non è coerente con gli altri prezzi dei carburanti di questo distributore",
 "np_stale_low": "prezzo basso e anche vecchio: non utilizzato",
 "labelTheme": "Aspetto",
 "themeAuto": "Auto",
 "themeLight": "Chiaro",
 "themeDark": "Scuro",
 "lgUnverified": "prezzo non verificato",
 "suspectNote": "Non verificato — molto inferiore ai prezzi verificati in questo paese",
 "close": "Chiudi",
 "locHelp": "Consenti la posizione per questo sito nelle impostazioni del browser, oppure cerca un luogo.",
 "cheapZooming": "Ricerca del più economico in {c}…",
 "cheapSkipped": "prezzi più bassi non verificati ignorati: {n}",
 "loadFailShort": "Impossibile caricare — tocca per riprovare",
 "statsLoaded": "{n} di {tot} distributori",
 "evLoss": "Fattore di perdita di ricarica (1.15 = 15% perso)",
 "carPetrol": "Benzina",
 "no95": "Nessun prezzo della benzina 95 segnalato per questo distributore",
 "no95Near": "Distributore più vicino con un prezzo della benzina 95: {n}, a {d}, {p}",
 "gapLine": "Per {f} ({n} distributori), le fonti {o} e {p} differiscono di una mediana di {x}",
 "gapP95": "benzina 95",
 "gapDiesel": "diesel",
 "deVerified": "Germania: fonte non ufficiale, confrontata con la fonte ufficiale: {p} % di {n} controlli entro 1 centesimo (ultimi {d} giorni). Il livello della fonte resta C.",
 "staleCty": "I prezzi per {c} sono stati aggiornati l'ultima volta {d} (fonte temporaneamente non disponibile)",
 "covLow": "Solo il {p} % dei {n} distributori qui ha un prezzo indicato; gli altri non mostrano alcun prezzo.",
 "rtStopN": "Sosta lungo il percorso {n}",
 "rtStopAdd": "Aggiungi una sosta lungo il percorso",
 "rtStopDel": "Rimuovi questa sosta",
 "rtSwap": "Inverti partenza e arrivo",
 "rtRecent": "Percorsi recenti",
 "rtViaUp": "Sposta questa sosta in su",
 "rtGpx": "File GPX",
 "rtSum0": "Nessuna sosta per fare rifornimento",
 "rtSumStops1": "1 sosta",
 "rtSumStopsN": "{n} soste",
 "rtSumSave": "risparmi circa {s}",
 "rtLitresLbl": "Litri in questa sosta",
 "rtAdjNote": "Hai modificato questo piano, quindi non è più quello ottimizzato.",
 "rtAdjLow": "L'arrivo o una sosta è sotto la tua riserva.",
 "rtAdjReset": "Torna al piano ottimizzato",
 "rtChange": "Cambia sosta",
 "rtChangeH": "Altre pompe vicino a questa sosta",
 "rtChangeNone": "Nessun'altra pompa con prezzo entro 40 km su questo tratto.",
 "rtCtyH": "Prezzo del carburante per paese",
 "rtCtyCheap": "Il più economico qui: {c}.",
 "rtDayH": "In quale giorno fare il pieno?",
 "rtDayLine": "Fare il pieno {a} invece di {b} costa in genere circa {e} in meno per questo piano (andamento medio diurno).",
 "rtDayFlat": "Il giorno della settimana incide poco sul prezzo di questo percorso (meno di {e}).",
 "rtDayNote": "Basato sull'andamento passato dei prezzi in {c}; nessun dato per le altre soste.",
 "rtDayHrs": "Giornata di guida più lunga",
 "rtDayOff": "Nessun limite",
 "rtNightH": "Giorno per giorno",
 "rtNightDay": "Giorno {n}: {a} → {b} · {k} km · {t}",
 "rtNightFuel": "carburante {c}",
 "rtNightNear": "vicino a {c}",
 "rtNightKmAt": "al km {k}",
 "rtNightNote": "Tempo di guida più circa {m} min per ogni sosta di rifornimento. I luoghi di pernottamento sono solo indicativi; nessun prezzo degli hotel.",
 "rtPrev": "L'ultima volta che hai pianificato questo percorso ({a}) il carburante costava circa {o}; ora {n} ({d}).",
 "rtPrevSame": "L'ultima volta che hai pianificato questo percorso ({a}) il carburante costava circa come ora ({n}).",
 "rtTerrSet": "Terreno e meteo",
 "rtTerrOnL": "Attivo",
 "rtTerrOffL": "Disattivato",
 "rtTerrHint": "Aggiunge salite, temperatura e vento al consumo di carburante. Altitudine dal server di routing OpenStreetMap, meteo dalle previsioni di Open-Meteo. Richiede una connessione; se non riesce, viene usato il modello semplice.",
 "rtTerrNone": "Impossibile caricare terreno e meteo, quindi il piano usa il modello semplice.",
 "rtTerrH": "Terreno e meteo",
 "rtTerrLine": "Il consumo di carburante cambia di circa {p} %:",
 "rtTerrClimb": "salite {a} m, discese {d} m",
 "rtTerrHead": "vento contrario {k} km/h",
 "rtTerrTail": "vento a favore {k} km/h",
 "rtTerrCalm": "poco vento",
 "rtFiltH": "Filtri dei distributori",
 "rtFiltOnly": "Solo questi marchi (separati da virgola)",
 "rtFiltSkip": "Escludi questi marchi (separati da virgola)",
 "rtFiltDet": "Deviazione massima verso una pompa (andata e ritorno)",
 "rtFiltOff": "Nessun limite",
 "rtFiltNote": "{n} pompe vicino al percorso sono nascoste dai tuoi filtri.",
 "rtLoadH": "Carico extra sull'auto",
 "rtLoad_box": "Box sul tetto",
 "rtLoad_trailer": "Rimorchio",
 "rtLoad_winter": "Condizioni invernali",
 "rtLoad_ac": "Aria condizionata",
 "rtLoadHint": "Aumenti empirici del consumo; i tuoi valori reali possono differire.",
 "rtLoadOn": "Ora +{p} % in totale.",
 "rtDiscH": "Le tue carte carburante",
 "rtDiscBrand": "Marchio (es. Circle K)",
 "rtDiscAmt": "Sconto al litro",
 "rtDiscAdd": "Aggiungi carta",
 "rtDiscDel": "Rimuovi questa carta",
 "rtDiscHint": "Sconto al litro in centesimi della valuta della pompa (25 = 25 öre o 25 centesimi). Il piano usa il prezzo scontato; i prezzi mostrati alla pompa restano quelli indicati. Salvato solo su questo dispositivo.",
 "rtDiscTag": "la tua carta −{c} al litro",
 "rtVarH": "Altri modi per pianificare questo viaggio",
 "rtVar_cheap": "Carburante più economico",
 "rtVar_fewest": "Meno soste",
 "rtVar_near": "Minor deviazione",
 "rtVarKm": "{k} km di deviazione",
 "rtVarUse": "Usa questo piano",
 "rtVarOn": "In uso",
 "rtVarSame": "Gli altri obiettivi (meno soste, minor deviazione) danno lo stesso piano su questo percorso.",
 "rtFuelNow": "Carburante nel serbatoio alla partenza",
 "rtBattNow": "Batteria alla partenza",
 "rtReserve": "Da tenere di riserva",
 "rtAndKwh": " e {k} kWh di elettricità",
 "rtBest": "La migliore sosta sul percorso fa risparmiare circa {s} dopo la deviazione.",
 "rtNoBest": "Nessuna sosta con prezzo fa risparmiare più di {s} dopo la deviazione.",
 "rtNetSave": "risparmi circa {s} dopo la deviazione",
 "rtNetCost": "costa circa {s} in più dopo la deviazione",
 "rtNetNone": "nessun risparmio dopo la deviazione",
 "rtCheaper": "{d}/L sotto la mediana della zona",
 "rtSame": "intorno alla mediana della zona",
 "rtBelow": "Sotto la linea: età sconosciuta o non verificato. Questi non sono mai indicati come migliori.",
 "rtWhyPs": "non verificato: prezzo invariato da oltre 2 giorni",
 "rtWhySus": "non verificato: molto inferiore agli altri prezzi qui",
 "rtWhyCty": "non verificato: i dati di questo paese non sono aggiornati",
 "rtStaleCty": "Prezzi non aggiornati: {c}.",
 "rtNoCar": "Viene usato il consumo predefinito ({c} L/100 km). Compila La mia auto per un piano adatto alla tua auto.",
 "curSwitch": "Mostra i prezzi in",
 "cAbout": "circa {v}",
 "fxFoot": "Tasso di cambio: tasso di riferimento {s}, {d} (1 EUR = {r} {c}).",
 "fxFootCard": " Gli importi in euro includono il {p}% per la tua carta sui prezzi in valuta estera (costo approssimativo della carta).",
 "fxDerived": "Tasso di cambio ricavato dalle mediane pubblicate dei paesi (basate sulla BCE).",
 "fxSrcLine": "Conversione di valuta: tassi di riferimento dell'euro da {s}, {d}.",
 "cmpAxisNote": "(barre: cambio BCE)",
 "rtProvVal": "Valhalla (FOSSGIS; auto; traghetti inclusi)",
 "rtProvOsrm": "il server demo OSRM (auto; traghetti non considerati)",
 "rtUsed": "Percorso calcolato da {r}.",
 "rtUsedFb": "Percorso calcolato da {r}. Il server Valhalla non ha risposto, quindi è stata usata l'alternativa.",
 "rtFerryNote": "Il percorso include un traghetto; controlla orari e tariffa.",
 "rtNote": "Anteprima. Solo stime: le deviazioni sono in linea d'aria × 1,3, l'autonomia elettrica è ipotizzata al 75% del valore ufficiale e il risparmio è calcolato rispetto alla mediana delle pompe vicine. I prezzi cambiano, controlla alla pompa. I nomi dei luoghi che digiti vengono inviati a OpenStreetMap (Nominatim) per trovare gli indirizzi. Le coordinate di partenza e arrivo vengono inviate a valhalla1.openstreetmap.de (FOSSGIS) per calcolare il percorso e fino a due alternative; se quel server non risponde, vengono inviate invece a router.project-osrm.org (server demo OSRM). Non viene inviato nient'altro: il profilo della tua auto e queste impostazioni restano nel tuo browser e non vengono inviati a noi. Un link di piano condiviso contiene i luoghi di partenza e arrivo con le loro coordinate e le ipotesi del piano; nulla viene salvato su un server.",
 "rtAbout": "circa",
 "rtCostHead": "Totale del viaggio: circa {c}.",
 "rtCostHeadU": "Totale del viaggio: circa {c}, senza contare le tariffe indicate come sconosciute qui sotto.",
 "rtCostNoFuel": "Costo del viaggio: nessun prezzo delle pompe vicino a questo percorso, quindi il carburante non può essere valutato. Le tariffe sono elencate qui sotto.",
 "rtCostFuel": "carburante circa {c}",
 "rtCostElec": "elettricità circa {c}",
 "rtCostFares": "traversate e pedaggi circa {c} (verifica con il gestore)",
 "rtCostNote": "Il carburante è la benzina consumata dal viaggio, valutata al prezzo al litro pagato nel piano qui sopra (o alla mediana del percorso quando non serve alcuna sosta). L'elettricità usa il tuo prezzo di La mia auto.",
 "rtFareItem": "{n}: {p}{e}, {b}. La tariffa è un valore inserito a mano: verifica con il gestore (vista {d}).",
 "rtFareUnk": "{n}: tariffa sconosciuta, verifica con il gestore.",
 "rtFareOld": "{n}: l'ultima tariffa che abbiamo visto ({d}) risale a oltre 90 giorni fa e non viene conteggiata. Verifica con il gestore.",
 "rtFareUnkGen": "Tariffa di pedaggio o traghetto sconosciuta, verifica con il gestore.",
 "rtFareOsrm": "Il router alternativo non segnala traghetti né pedaggi. Se il viaggio ne prevede, verifica con il gestore.",
 "rtFareNone": "Il router non ha trovato traghetti né pedaggi su questo percorso.",
 "rtFaresAll": "Tutte le traversate e i pedaggi",
 "rtFaresH": "Traversate e pedaggi",
 "rtFaresIntro": "Tariffe lette a mano dalle pagine dei gestori. Possono essere non aggiornate: verifica sempre con il gestore. Le voci viste l'ultima volta oltre 90 giorni fa sono in grigio e non vengono mai usate in un costo.",
 "rtFaresNoTrip": "Nessuna tariffa di viaggio letta",
 "rtFaresSeen": "Vista {d}",
 "rtFaresOld": "più vecchia di 90 giorni, non usata",
 "rtFaresSrc": "Pagina del gestore",
 "rtFaresCond": "Condizioni",
 "rtFaresChk": "verifica con il gestore",
 "rtFaresLoading": "Caricamento dell'elenco tariffe...",
 "rtFaresFail": "Impossibile caricare l'elenco tariffe.",
 "rtAltsH": "Confronta i percorsi",
 "rtMore": "Dettagli",
 "rtMoreS": "Ripartizione dei costi, altri distributori, confronto dei percorsi, energia, ricarica, consigli, ipotesi",
 "rtCostNoElec": "L'elettricità non è conteggiata: in La mia auto non è impostato alcun prezzo.",
 "rtAltSkip": "Più economico ed Equilibrato confrontano solo i percorsi di cui sono note tutte le tariffe.",
 "rtAltCheap": "Più economico",
 "rtAltBal": "Equilibrato",
 "rtAltFast": "Più veloce",
 "rtAltColPick": "Scelta",
 "rtAltColRoute": "Percorso",
 "rtAltColTime": "Tempo",
 "rtAltColCost": "Costo",
 "rtAltName": "Percorso {n}",
 "rtAltPlan": "Percorso {n} (piano qui sopra)",
 "rtAltFerry": "con traghetto",
 "rtAltNoFerry": "senza traghetto",
 "rtAltFaresUnk": "più tariffe sconosciute",
 "rtAltNone": "Il router non ha proposto altri percorsi per questo viaggio, quindi non c'è nulla da confrontare.",
 "rtAltNoBal": "Imposta un valore del tempo in Ipotesi per ottenere una scelta Equilibrata.",
 "rtAltNote": "Le soste sono ipotizzate come nel piano; il tempo le include. Il costo esclude le tariffe indicate come sconosciute. Le alternative più lente di oltre 60 minuti non vengono mostrate.",
 "rtAltNoteBal": "Equilibrato aggiunge al costo il valore del tuo tempo ({v} all'ora).",
 "rtAltDetail": "Dettagli per percorso",
 "rtFuelDiesel": "diesel",
 "rtFuelPetrol": "benzina",
 "rtTankH": "Consiglio di confine, da {a} a {b}:",
 "rtTankBefore": "{f} costa circa {c} centesimi al litro in meno in {a}. Fai rifornimento lì prima del confine: fino a circa {l} L, risparmi circa {s}, ad esempio da {n} ({p}).",
 "rtTankAfter": "{f} costa circa {c} centesimi al litro in meno in {b}. Il piano prevede una sosta in {a}; potresti saltarla e fare rifornimento in {b}: circa {l} L, risparmi circa {s}, ad esempio da {n} ({p}). La riserva regge comunque lungo il tragitto.",
 "rtTankPlanned": "Il piano prevede già una sosta lì.",
 "rtNoonHint": "In Germania e in Austria i prezzi possono aumentare solo alle 12:00 di ogni giorno. Fare rifornimento prima di mezzogiorno di solito costa meno che subito dopo.",
 "rtNoonRisen": "Il prezzo potrebbe essere salito alle 12:00.",
 "rtStripH": "Batteria e carburante lungo il viaggio",
 "rtStripBatt": "La batteria si esaurisce intorno al km {x}.",
 "rtStripBattAll": "La batteria dura per tutto il viaggio.",
 "rtStripLow": "Il carburante è al minimo, circa {l} L, intorno al km {k}.",
 "rtStripLowEnd": "Arrivi con il minimo di carburante, circa {l} L.",
 "rtStripFlat": "Il livello del carburante resta a circa {l} L.",
 "rtStripFill": "Rifornimenti: {x}.",
 "rtStripNoFill": "Non è previsto alcun rifornimento.",
 "rtStripMk": "{a} al km {k}, circa {l} L",
 "rtStripLegFuel": "Carburante",
 "rtStripLegBatt": "Batteria",
 "rtStripLegRes": "Riserva",
 "rtStripLegFill": "Rifornimento",
 "rtNavH": "Invia il piano alla tua app di navigazione",
 "rtNavWazeBtn": "Waze: prima sosta",
 "rtNavGoogle": "Google Maps: tutte le soste",
 "rtNavApple": "Apple Maps: tutte le soste",
 "rtNavCopy": "Copia elenco soste",
 "rtNavWazeNote": "Waze accetta una sola destinazione alla volta, quindi non può mostrare le soste dopo la prima. Dopo ogni rifornimento, tocca il tratto successivo qui sotto, oppure usa Google Maps o Apple Maps per tutte le soste in un unico percorso.",
 "rtNavMax": "I link di Google Maps e Apple Maps contengono al massimo {n} soste, quindi vengono mostrati solo i tratti per Waze.",
 "rtNavLegs": "Tratti per Waze",
 "rtNavLeg": "Waze: {l}, {n}",
 "rtNavFinal": "Waze: destinazione, {n}",
 "rtNavDest": "Destinazione",
 "rtNavPriv": "Questi sono semplici link. Da questa pagina non viene inviato nulla; le coordinate vanno all'app che scegli quando tocchi.",
 "rtNavCopied": "Elenco soste copiato",
 "rtNavTxtH": "Soste di rifornimento",
 "rtNavTxtLine": "{l}. {n}, {p}/L, circa {q} L",
 "rtNavTxtDest": "Destinazione: {n}",
 "rtBackup": "Se questa pompa costa di più, la successiva è a circa {k} km più avanti: {n}, {p}.",
 "rtDestChg": "Posso ricaricare a destinazione o in hotel",
 "rtDestChgH": "Un'ipotesi, non verificata. Usata solo per il ritorno: la batteria parte di nuovo piena. Solo per ibride plug-in.",
 "rtAsmDest": "ricarica a destinazione ipotizzata",
 "rtBack": "Al ritorno, con la ricarica a destinazione (una tua ipotesi), la batteria parte piena: circa {k} km vengono percorsi in elettrico, con un risparmio di circa {l} L di benzina{e}. La ricarica in sé non è conteggiata.",
 "rtBackE": " (circa {c} alla mediana del percorso)",
 "rtAcH": "Ricarica lungo il tragitto:",
 "rtAcYes": "Una sosta a una colonnina pubblica AC può convenire. {m} minuti a una colonnina da {c} kW aggiungono circa {k} kWh, circa {d} km di autonomia in batteria, e fanno risparmiare circa {l} L di benzina ({s}). L'elettricità costa circa {e}, quindi dopo la sosta restano circa {n} ({x}, considerando il tuo tempo).",
 "rtAcNo": "Ricaricare a una colonnina pubblica AC di solito non conviene. {m} minuti a una colonnina da {c} kW aggiungono circa {k} kWh, circa {d} km di autonomia in batteria, e fanno risparmiare circa {l} L di benzina ({s}). L'elettricità costa circa {e} e la sosta costa circa {x} considerando il tuo tempo, quindi non resta nulla.",
 "rtAcDear": "Qui ricaricare a una colonnina pubblica AC non conviene: l'elettricità per {m} minuti ({e}) costa più della benzina che sostituisce ({s}). Per chilometro, l'elettricità vince solo se la ricarica pubblica AC costa meno di {b} per kWh.",
 "rtAcOwn": "Prezzo usato: {p} per kWh, impostazione tua in La mia auto.",
 "rtAcDef": "Prezzo usato: {p} per kWh, un'ipotesi (prezzo tipico della ricarica pubblica AC in Svezia). Modificalo in La mia auto, Impostazioni avanzate.",
 "rtDep": "Fare rifornimento intorno alle {d} in {c} di solito costa meno: {f} è stato circa {p} % sotto il suo livello abituale in quel momento (nostri dati sui prezzi, ora locale). Conta quando fai rifornimento, non quando parti. L'effetto è piccolo e i distributori differiscono.",
 "carChg": "Potenza della colonnina in viaggio, kW",
 "mcChgH": "Usata solo per il verdetto sulla ricarica pubblica nella scheda Percorso. La Santa Fe Plug-in Hybrid accetta 3,6 kW. Lascia vuoto se non sei sicuro.",
 "carAcp": "Prezzo della ricarica pubblica AC (per kWh, IVA inclusa)",
 "mcAcpH": "Usato solo per il verdetto sulla ricarica pubblica. In Svezia si ipotizzano 3,50 kr per kWh finché non inserisci il tuo prezzo.",
 "rtBeyond": "Senza fare rifornimento, {n} pompe sono oltre la tua autonomia e non sono elencate qui sotto (il piano qui sopra può comunque usarle dopo una sosta).",
 "rtGo": "Pianifica le mie soste di rifornimento",
 "rtPlanH": "Piano di rifornimento",
 "rtOther": "Altre pompe economiche lungo il percorso",
 "rtPlan0": "Nessuna sosta di rifornimento necessaria: il viaggio consuma circa {l} L di benzina{e}.",
 "rtPlan1": "Una sosta di rifornimento: circa {l} litri. Carburante che acquisti: circa {c}.",
 "rtPlanN": "{n} soste di rifornimento: circa {l} litri in totale. Carburante che acquisti: circa {c}.",
 "rtPlanArrive": "Arrivi con circa {a} L (tra {lo} e {hi} L).",
 "rtPlanArriveOne": "Arrivi con circa {a} L.",
 "rtPlan0E": "Nessuna sosta di rifornimento necessaria: il viaggio si fa con la batteria (circa {k} kWh{c}).",
 "rtPlanTime0": "Circa {h} di guida.",
 "rtFrNoneArea": "Nessuna delle {n} pompe con prezzo vicino al percorso ha un orario del prezzo.",
 "rtPlanNone": "Nessun piano sicuro trovato: il tuo carburante e la tua riserva ti portano per circa {r} km su {d} km e nessuna pompa con un prezzo affidabile si colloca nel mezzo. Aggiungi carburante alla partenza, riduci la riserva o controlla le pompe qui sotto.",
 "rtPlanTime": "Circa {h} incluse le soste (ogni sosta stimata in circa {m} min).",
 "rtPlanRelaxed": "Il rifornimento è più piccolo del solito perché è l'unico modo per raggiungere la destinazione.",
 "rtBuy": "Acquista circa {l} L, circa {c}",
 "rtTankLine": "Serbatoio: circa {a} L all'arrivo, circa {b} L dopo il pieno.",
 "rtWhyCheap": "Perché qui: circa {d} centesimi al litro sotto la mediana del percorso ({m}).",
 "rtWhyNeed": "Perché qui: hai bisogno di carburante in questo punto e questa è la pompa più conveniente raggiungibile dal tratto precedente.",
 "rtPlanLow": "Il carburante alla partenza ({f} L) è sotto la tua riserva ({r} L), quindi nessun piano può mantenere la riserva. Aggiungi carburante alla partenza o riduci la riserva.",
 "rtPlanUndated": "Attenzione: nessuna pompa con un prezzo datato si adatta a questo viaggio, quindi il piano si basa su un prezzo senza data e ora. Controlla il prezzo alla pompa.",
 "rtWhyAge": "non verificato: prezzo più vecchio di 2 giorni",
 "rtWhyUndated": "Perché qui: la migliore opzione raggiungibile, ma il suo prezzo non ha data e ora.",
 "rtUndated": "ora del prezzo sconosciuta, intervallo più ampio",
 "rtFrOne": "vecchio di circa {a} h",
 "rtFrRange": "vecchi da {a} a {b} h",
 "rtFrDated": "I prezzi alla base di questo piano sono {h}.",
 "rtFrArea": "Pompe vicino al percorso: {d} su {n} hanno un orario del prezzo; {h}.",
 "rtFrUndated": "{u} soste su {n} non hanno un orario del prezzo, quindi il loro intervallo è più ampio.",
 "rtFrUndatedArea": "{u} pompe su {n} non hanno un orario del prezzo.",
 "rtFrNone": "Nessuno dei prezzi alla base di questo piano ha un orario, quindi l'intervallo è ampio.",
 "rtEnBatt": "Batteria: circa {k} km in elettrico ({kwh} kWh), scarica intorno al km {x}. Dopo, circa {l} L di benzina.",
 "rtEnBattAll": "Batteria: copre tutti i {k} km in elettrico (circa {kwh} kWh); all'arrivo resta circa il {b} % di carica.",
 "rtEnPetrol": "Benzina: circa {l} L su {d} km (circa {c} L ogni 100 km su questo percorso).",
 "rtNoSegs": "Questa volta nessuna velocità per tratto (router alternativo): l'energia è calcolata con una media unica per tutto il percorso.",
 "hq_rtWhat": "Che cosa fa questo piano?",
 "ha_rtWhat": "Parte dal carburante e dalla batteria che hai impostato, percorre il tragitto tratto per tratto e sceglie le soste di rifornimento più convenienti e meno numerose, che mantengono la tua riserva a ogni pompa e a destinazione.",
 "hq_rtRange": "Perché un intervallo e non un solo numero?",
 "ha_rtRange": "I prezzi delle pompe cambiano e alcuni non hanno un orario. Più un prezzo è vecchio o incerto, più ampio è l'intervallo attorno ad esso. Anche il consumo di energia ha un margine del 10 percento. Sono stime, quindi mostriamo un intervallo.",
 "hq_rtMin": "Perché non fermarsi per pochi litri?",
 "ha_rtMin": "Una sosta costa tempo. Il piano si ferma solo quando deve o quando fa risparmiare davvero, e allora acquista almeno circa un terzo del serbatoio. Ammette meno solo se un piccolo rifornimento è l'unico modo per raggiungere la destinazione, e lo segnala.",
 "rtHow": "Come viene calcolato questo piano",
 "rtH1": "L'energia è calcolata per ogni tratto del percorso (dal server di routing), in base alla velocità su ogni tratto. Prima si usa la batteria, poi la benzina. I traghetti non consumano energia. Le salite non sono incluse.",
 "rtH2": "Il piano ipotizza un consumo di energia superiore del {m} percento rispetto alla stima, così la tua riserva regge. L'intervallo di arrivo qui sopra mostra la stima con e senza questo margine.",
 "rtH3": "Una sosta acquista almeno circa {l} L, a meno che sia l'unico modo per raggiungere la destinazione. Ogni sosta conta circa {m} minuti e {e} di fastidio, ed è per questo che il piano preferisce meno soste. Sono pianificate al massimo 3 soste.",
 "rtH4": "Effetto della velocità: la parte del consumo di energia dovuta alla resistenza dell'aria cresce con il quadrato della velocità e {v} km/h è il riferimento. È una regola empirica, non misurata per la tua auto. I tratti lenti (stop and go) sono contati come se percorsi a 70 km/h, perché anche fermarsi e ripartire consuma energia.",
 "rtH5": "Intervallo di prezzo: da più o meno {a} centesimi al litro per un prezzo vecchio di poche ore, fino a più o meno {b} centesimi quando il prezzo non ha un orario. Queste ampiezze sono stime finché non saranno misurate vere variazioni di prezzo. I prezzi più vecchi di 48 ore non vengono usati per il piano né indicati come migliori.",
 "rtSegH": "Tipo di strada",
 "rtSegSpd": "Velocità media",
 "rtSegShare": "Quota di energia",
 "rtSegFast": "Strade veloci (90 km/h e oltre)",
 "rtSegMid": "da 60 a 90 km/h",
 "rtSegSlow": "Sotto i 60 km/h",
 "rtSegFerry": "Traghetto",
 "rtAsmIntro": "Modificali per vedere come reagisce il piano. Sono scelte o stime tue e restano nel tuo browser.",
 "rtAsmFuel": "Parti con {f} % di carburante",
 "rtAsmBatt": "e {b} % di batteria",
 "rtAsmSpd": "autostrade a {s} km/h",
 "rtAsmSpdAuto": "velocità come da percorso",
 "rtAsmVot": "il tuo tempo {v}/h",
 "rtAsmVotNo": "tempo non conteggiato",
 "rtSpeed": "Velocità di crociera in autostrada",
 "rtSpeedAuto": "Come da percorso",
 "rtSpeedH": "Più veloce consuma più energia e fa risparmiare tempo. È una stima basata su una regola empirica della fisica (la resistenza dell'aria cresce con il quadrato della velocità), non misurata per la tua auto. Cambia solo i tratti autostradali. Rispetta i limiti di velocità locali: i valori servono solo per confronto.",
 "rtSpAuto": "Scegli una velocità per vedere quanto fa risparmiare o costare rispetto alle velocità del percorso.",
 "rtSpSlow": "A {s} km/h sui tratti autostradali: circa {m} min in più e circa {e} in meno di costo dell'energia, cioè circa {h} per ogni ora di tempo ceduta (stima).",
 "rtSpFast": "A {s} km/h sui tratti autostradali: circa {m} min in meno e circa {e} in più di costo dell'energia, cioè circa {h} per ogni ora risparmiata (stima).",
 "rtSpVotYes": "Valuti un'ora {v}, cioè meno di questo, quindi guidare più piano conviene.",
 "rtSpVotNo": "Valuti un'ora {v}, cioè più di questo, quindi guidare più piano non conviene.",
 "rtSpVotYesF": "Valuti un'ora {v}, cioè più di questo, quindi guidare più veloce conviene.",
 "rtSpVotNoF": "Valuti un'ora {v}, cioè meno di questo, quindi guidare più veloce non conviene.",
 "rtSpNone": "Questo percorso non ha tratti autostradali, quindi la velocità non fa differenza.",
 "rtSpNoSegs": "Il what-if sulla velocità richiede il percorso dal server Valhalla, che questa volta non ha risposto.",
 "rtVot": "Quanto vale un'ora del tuo tempo",
 "rtVotOff": "Non conteggiato",
 "rtVotH": "Usato nella scelta delle soste: una sosta costa circa 10 minuti più la deviazione. Lascia su Non conteggiato se vuoi solo il piano più economico.",
 "tfFixed": "Senza dati sul prezzo spot è nota solo la parte fissa: {v} per kWh IVA inclusa, in aggiunta a (spot + costi variabili) × IVA.",
 "tfFormula": "Prezzo di un kWh in più = (spot + costi variabili) × (1 + IVA) + (ricarico − sconto + trasporto + imposte) × (1 + IVA). I canoni mensili non ne fanno parte; rientrano solo nella media complessiva.",
 "tfEnds": "Lo sconto e l'esenzione dal canone di vendita terminano dopo {d}: i mesi successivi nelle previsioni sono calcolati senza di essi.",
 "opPart": "Parzialmente noto: {k} giorni su {n} di questo mese hanno già un prezzo e sono combinati con la stima.",
 "opLoading": "Caricamento dei prezzi…",
 "opMonthsNo": "nessun dato passato",
 "opDrive": "Guidando {d} km al giorno: circa {c} al mese in {m}.",
 "opYear": "Prossimi 12 mesi: circa {c} guidando {d} km al giorno (prima la batteria, poi la benzina).",
 "mxKm": "{k} km",
 "mxL": "{l} L",
 "mxH1": "L'autonomia elettrica è considerata pari al 75 % del valore ufficiale (WLTP) a 20 °C, la stessa ipotesi del pianificatore di viaggi. I km elettrici sono il minore tra la lunghezza del viaggio e l'autonomia elettrica alla temperatura esterna. Il resto si percorre con il motore al consumo a carica sostenuta. Il costo ogni 100 km è sempre la combinazione di entrambi, mai puramente elettrico. L'elettricità è conteggiata alla presa, perdite di ricarica incluse.",
 "mxH2": "Temperatura: rispetto a quel valore, l'autonomia elettrica è circa l'80 % a 0 °C e il 75 % a -10 °C (il motore aiuta a riscaldare l'abitacolo e brucia un po' di benzina mentre la batteria è ancora in uso), e il 100 % a 20 °C. Sopra i 25 °C l'aria condizionata costa fino al 18 % di autonomia. Quando la batteria è scarica, il consumo di benzina è fino al 20 % più alto con freddo intenso.",
 "mxH3": "Incertezza: la curva è una stima ingegneristica costruita da test su auto elettriche e plug-in, non misurata sulla tua auto. Aspettati circa ±5 % di autonomia con clima mite e ±15 % sotto i -10 °C. Velocità, stile di guida, preriscaldamento in carica e sedili riscaldati non sono inclusi. Il preriscaldamento dalla rete è il risparmio maggiore in inverno.",
 "mxH4": "Giorno tipo: se le distanze giornaliere variano e ricarichi ogni notte, la quota di km percorsi a batteria è 1 − exp(−autonomia ÷ km al giorno). Per i mesi futuri ogni giorno degli ultimi 5 anni passa attraverso la curva e poi si fa la media dei giorni. Dove non c'è storico, si usa un'unica temperatura per tutti i mesi.",
 "rtTemp": "Correzione per la temperatura: {t} °C ({s}). Autonomia elettrica, kWh e consumo di benzina seguono la stessa curva di La mia auto.",
 "mxPriv": "La temperatura esterna proviene da Open-Meteo (open-meteo.com, CC BY 4.0). L'unico dato che inviamo è la tua posizione, arrotondata a 0,1 grado (circa 11 km); se la posizione non è condivisa, usiamo il centro della mappa. Come ogni richiesta web, anche questa mostra a Open-Meteo il tuo indirizzo IP e il tipo di browser, quindi l'arrotondamento non nasconde loro dove ti trovi. Non viene scaricato nulla finché non tocchi Ottieni il meteo di oggi; scegli Inserisco una temperatura e non viene inviato nulla. La posizione arrotondata resta su questo dispositivo finché non tocchi Usa la posizione attuale. I risultati sono conservati su questo dispositivo. I prezzi dell'elettricità provengono dal nostro file di dati, senza la tua posizione.",
 "tabTrip": "Viaggio",
 "tabCar": "La mia auto",
 "segPrices": "Prezzi",
 "segBorder": "Giro oltre confine",
 "moreFuels": "Altro",
 "locateMe": "Usa la mia posizione",
 "zoomIn": "Ingrandisci",
 "zoomOut": "Riduci",
 "cheapView": "Più economico nella vista",
 "lgBands": "Fasce di prezzo sulla mappa",
 "startPromise": "Trova il carburante più economico vicino a te.",
 "startNearby": "Nelle vicinanze",
 "startSkip": "Salta",
 "fullMethod": "Metodologia completa",
 "noPriceRep": "Nessun prezzo segnalato",
 "vehSet": "Imposta la tua auto per le stime dei costi",
 "vehNoPrice": "Nessun prezzo per il tuo carburante in questo distributore.",
 "vehFuel": "100 km a carburante qui: {v}",
 "vehElec": "100 km in elettrico: {v}",
 "vehMore": "Aggiungi il consumo in La mia auto per le stime dei costi",
 "actReport": "Segnala",
 "nbTitle": "Altre opzioni nelle vicinanze",
 "nbSame": "stesso prezzo",
 "facTitle": "Servizi nelle vicinanze",
 "facErr": "Impossibile caricare i servizi: il servizio dati della mappa è lento o occupato.",
 "facRetry": "Riprova",
 "facNone": "Nulla entro 200 m.",
 "fac_food": "Cibo e bevande",
 "fac_shops": "Negozi",
 "fac_toilets": "Bagni",
 "fk_cafe": "Bar",
 "fk_restaurant": "Ristorante",
 "fk_fast_food": "Fast food",
 "fk_convenience": "Minimarket",
 "fk_supermarket": "Supermercato",
 "fk_kiosk": "Chiosco",
 "fk_toilets": "Bagni",
 "vehNone": "Nessun risultato - cancella la ricerca",
 "vehPetrol": "Più vendute in Europa: benzina (ibride incluse)",
 "vehDiesel": "Più vendute in Europa: diesel",
 "vehPhev": "Più vendute in Europa: ibride plug-in",
 "vehHyundai": "Hyundai (tutti i modelli)",
 "vehApprox": "Alcuni valori sono approssimativi.",
 "vehEP": "Top 100 in Europa 2024 (SEE): benzina",
 "vehEH": "Top 100 in Europa 2024 (SEE): ibride (HEV, incl. mild)",
 "vehED": "Top 100 in Europa 2024 (SEE): diesel",
 "vehEPh": "Top 100 in Europa 2024 (SEE): ibride plug-in",
 "vehEea": "Consumo WLTP ufficiale medio di questo modello nel registro UE delle auto nuove 2024 (SEE). La capacità del serbatoio non è nel registro: verificala per la tua auto.",
 "vehEeaPh": "Per le ibride plug-in il registro riporta solo un valore ponderato, quindi inserisci il tuo consumo a batteria scarica e l'autonomia elettrica.",
 "mcSumAria": "Riepilogo",
 "mcS1": "La tua auto",
 "mcS1i": "Scegli il modello e compiliamo i dettagli. Se la tua auto non è in elenco, inserisci i valori tu.",
 "mcS2": "Il tuo prezzo dell'elettricità",
 "mcS2i": "È il valore che decide il risultato. Lo trovi in bolletta.",
 "mcS3": "Risultato: ricaricare o fare il pieno?",
 "mcS3i": "Quanto costano 100 km con l'elettricità e con la benzina, e quanto costa un viaggio.",
 "mcS3wait": "In attesa dei passi 1 e 2.",
 "mcS4i": "Pianifica la ricarica: le ore più economiche dei prossimi giorni e una stima approssimativa dei 12 mesi.",
 "mcTankH": "La maggior parte delle auto: da 40 a 60 litri. Oppure tocca una scelta rapida:",
 "mcConsH": "Esempio: 7 significa che l'auto consuma 7 litri di benzina ogni 100 km. Per un'ibrida plug-in, usa il valore a batteria scarica.",
 "mcBattH": "Il kWh è un'unità di energia, come i litri per il carburante. Le ibride plug-in hanno circa 10-25 kWh.",
 "mcRangeH": "Il valore ufficiale. Nella guida quotidiana si ottiene meno, e in inverno molto meno; i risultati qui sotto ne tengono conto.",
 "mcElecH": "Lo trovi in bolletta. La Svezia è circa 1,50-3,50 SEK per kWh, incluse tasse e costi di rete. Non sei sicuro? Calcolalo qui sotto.",
 "mcEffH": "Predefinito: 87. Durante la ricarica parte dell'elettricità si perde sotto forma di calore, quindi 87 significa che circa il 13 percento va perso.",
 "vehFind": "Scegli il modello della tua auto",
 "vehSearch": "Scrivi marca o modello, es. Santa Fe",
 "vehCustom": "La mia auto non è in elenco",
 "vehExample": "Abbiamo compilato i campi qui sotto con i valori ufficiali del costruttore. Confrontali con i documenti della tua auto; i valori ufficiali sono di solito un po' migliori della realtà.",
 "vehSrc": "Fonte: {s}.",
 "carType": "Con cosa va la tua auto?",
 "carNone": "Scegli...",
 "carPhev": "Ibrida plug-in (ricaricabile)",
 "carTank": "Capacità del serbatoio (litri)",
 "carCons": "Consumo di benzina (litri per 100 km)",
 "carBatt": "Capacità della batteria (kWh)",
 "carRange": "Autonomia con batteria piena (km)",
 "carElec": "Il tuo prezzo dell'elettricità a casa, per kWh IVA inclusa, in",
 "carEff": "Efficienza di ricarica (%)",
 "cardLbl": "Commissione di cambio della carta (%)",
 "cardHint": "Conta solo quando paghi all'estero. Controlla con la tua banca; da 0 a 3 percento è comune. Salvata solo su questo dispositivo.",
 "curLocal": "Valuta locale",
 "mcMissBatt": "capacità della batteria",
 "mcMissRange": "autonomia con batteria piena",
 "mcMissCons": "consumo di benzina",
 "mcMissElec": "il tuo prezzo dell'elettricità (passo 2)",
 "mcMissPub": "un prezzo di ricarica pubblica",
 "mcMissFc": "prezzi previsti",
 "mcMissPet": "prezzi della benzina vicino a te",
 "evMode": "Dove ricarichi?",
 "evHome": "A casa",
 "evPub": "A una colonnina pubblica",
 "evFc": "A casa, prezzo stimato",
 "evFcMonth": "Quale mese?",
 "evPricePub": "Prezzo alla colonnina pubblica (per kWh, {c})",
 "evDist": "Lunghezza del viaggio per il confronto (km)",
 "mcDefKm": "Predefinito: 100 km",
 "mcDefDkm": "Predefinito: 40 km",
 "mcReset": "Reimposta",
 "mcHomeUse": "Uso il tuo prezzo domestico del passo 2: {p} per kWh.",
 "mcHomeNone": "Inserisci nel campo qui sopra quanto paghi a casa per vedere il risultato.",
 "evAssume": "Ipotizziamo {p} per kWh, un prezzo tipico di ricarica rapida pubblica in Svezia ({d}). Cambialo con il tuo prezzo.",
 "evOld": "Questo riferimento ha più di 90 giorni.",
 "evNoRef": "Non abbiamo un prezzo tipico per {c}. Inserisci il tuo.",
 "evFcNote": "Stima per {m}: {p} per kWh IVA inclusa. Basata sulla media degli ultimi 12 mesi, quindi può scostarsi di circa il 40-60 %.",
 "evFcNow": "Il prezzo di borsa di oggi darebbe {p} per kWh.",
 "evNeeds": "Per vedere il risultato, aggiungi: {x}.",
 "mcVerE": "Ricaricare costa meno. Su 100 km risparmi circa {s}.",
 "mcVerP": "In questo momento fare il pieno costa meno. Su 100 km la benzina ti fa risparmiare circa {s}.",
 "mcVerS": "Ricaricare e fare il pieno costano circa lo stesso.",
 "mcPer100": "per 100 km",
 "evElec": "Elettricità",
 "evPet": "Benzina",
 "evAtT": "Questi valori sono per {t} °C all'esterno.",
 "mcTripLine": "Un viaggio di {k} km costa circa {e} con la tua auto (prima la batteria, poi la benzina), contro {p} solo a benzina.",
 "evTripMix": "La batteria dura circa {k} km del viaggio; il resto va a benzina.",
 "evBreak": "Ricaricare resta più economico finché paghi meno di {v} per kWh.",
 "mcYouPay": "Paghi {u} per kWh.",
 "evStTitle": "Prezzo della benzina usato per il confronto",
 "evAvg": "Media dei 5 distributori più vicini: {p} al litro",
 "evStFrom": "Misurato da {w}. Sposta la mappa, o tocca Usa la mia posizione sulla mappa, per cambiare.",
 "evMyPos": "la tua posizione",
 "evMapC": "il centro della mappa",
 "evSetAside": "{n} distributori più vicini sono stati saltati perché i loro prezzi non erano verificabili.",
 "evNoSt": "Nessun prezzo della benzina nelle vicinanze in {c}. Sposta la mappa o usa la tua posizione.",
 "evFew": "Sono stati trovati nelle vicinanze solo {n} distributori con un prezzo.",
 "evOwnNote": "Una stima basata sui valori inseriti e sui prezzi della benzina nelle vicinanze.",
 "mxTitle": "Meteo: il freddo accorcia la guida elettrica",
 "mxIntro": "Con il freddo la batteria dura meno km, quindi una parte maggiore del viaggio va a benzina.",
 "mxTemp": "Quale temperatura dobbiamo usare?",
 "mxAuto": "Meteo vicino a me",
 "mxManual": "Inserisco una temperatura",
 "mxTempIn": "Temperatura (°C)",
 "mxT": "Uso {t} °C ({s}).",
 "mxSrc_forecast": "previsioni di oggi alla tua posizione",
 "mxSrc_normal": "valore tipico di questo mese alla tua posizione",
 "mxSrc_manual": "inserita da te",
 "mxSrc_none": "sconosciuta",
 "mxNone": "Ancora nessun dato meteo, quindi i valori ipotizzano un clima mite (circa 20 gradi).",
 "mxNoneM": "Inserisci una temperatura, altrimenti i valori ipotizzano un clima mite (circa 20 gradi).",
 "mxPos": "Posizione usata: {p} (arrotondata a 0,1 grado).",
 "mxPosUpd": "Usa la mia posizione attuale",
 "mxPrivShort": "Per ottenere il meteo inviamo la tua posizione, arrotondata a 0,1 grado, al servizio meteo Open-Meteo. Non viene inviato nulla finché non tocchi il pulsante.",
 "mxAllow": "Ottieni il meteo di oggi",
 "mxTripH": "Quanto costa un viaggio?",
 "mxTripI": "I viaggi brevi vanno soprattutto a batteria. Nei viaggi più lunghi il motore a benzina copre il resto.",
 "mxTrip": "Viaggio",
 "mxEl": "A batteria",
 "mxPet": "Benzina usata",
 "mxCostT": "Costo",
 "mxCost100": "Costo di 100 km",
 "mxBand": "Per 100 km il costo probabile è tra {lo} e {hi}.",
 "mxDaily": "Quanti km percorri in un giorno normale?",
 "mxDay": "Con {d} km al giorno la batteria copre circa il {s} percento della tua guida a {t} °C, e carburante ed elettricità insieme costano circa {m} al mese.",
 "mxDay0": "Con {d} km al giorno la batteria copre circa il {s} percento della tua guida, e carburante ed elettricità insieme costano circa {m} al mese.",
 "mxNeed": "Per vedere i costi del viaggio, aggiungi: {x}.",
 "mxHow": "Come viene calcolato (tecnico)",
 "hq_kwh": "Cos'è un kWh?",
 "ha_kwh": "Un kWh (chilowattora) è l'unità con cui si vende l'elettricità, come il litro per la benzina. Esempio: la batteria di una Santa Fe contiene circa 14 kWh. A 2,50 SEK per kWh una ricarica completa costa circa 35 SEK.",
 "hq_range": "Cos'è l'autonomia e cos'è il WLTP?",
 "ha_range": "L'autonomia è la distanza che l'auto percorre con la batteria piena prima che intervenga il motore a benzina. Il WLTP è il test ufficiale che sta dietro al valore; nella realtà di solito è un po' peggio. Esempio: Santa Fe ibrida plug-in, 54 km ufficiali, circa 41 km nell'uso quotidiano.",
 "hq_price": "Dove trovo il mio prezzo dell'elettricità?",
 "ha_price": "In bolletta, oppure dal tuo fornitore di energia. Usa il totale per kWh comprensivo di costi di rete, tasse e IVA. Se conosci solo il prezzo dell'energia in sé, apri “Calcola il mio vero prezzo dell'elettricità” qui sotto. Esempio: 2,50 SEK per kWh.",
 "hq_loss": "Cos'è l'efficienza di ricarica?",
 "ha_loss": "Durante la ricarica parte dell'elettricità si perde sotto forma di calore. Se prelevi 10 kWh dalla presa, con il valore predefinito di 87 percento ne arrivano circa 8,7 alla batteria.",
 "hq_break": "Cos'è il prezzo di pareggio?",
 "ha_break": "È il prezzo dell'elettricità al quale ricaricare e fare il pieno costano uguale per km. Sotto questo prezzo, ricaricare costa meno. Esempio: una Santa Fe con la benzina a circa 16 SEK al litro è in pareggio a circa 5,4 SEK per kWh.",
 "hq_weather": "Quali dati vengono inviati?",
 "hq_spot": "Cos'è il prezzo di borsa (prezzo spot)?",
 "ha_spot": "Il prezzo spot è il prezzo orario sulla borsa elettrica, prima di costi di rete, tasse e IVA. I prezzi mostrati qui aggiungono costi di rete, tasse e IVA della tua tariffa (la tariffa di esempio finché non la cambi al passo 2), quindi possono essere più alti del prezzo che hai inserito.",
 "hq_area": "Cos'è una zona di prezzo?",
 "ha_area": "La Svezia ha quattro zone di prezzo dell'elettricità, da SE1 (nord) a SE4 (sud). La tua bolletta indica la tua.",
 "hq_95": "Cos'è la benzina 95?",
 "ha_95": "Benzina normale a 95 ottani, il tipo più comune. Il confronto usa il prezzo di questo tipo.",
 "hq_cold": "Come il freddo cambia il costo",
 "hq_whatif": "E se il prezzo dell'elettricità cambia?",
 "hq_formula": "Mostra la formula",
 "tfTitle": "Calcola il mio vero prezzo dell'elettricità (facoltativo)",
 "tfIntro": "Non sai quanto paghi per kWh? Inserisci gli importi della tua bolletta e lo calcoliamo noi. I campi contengono un esempio; modifica ciò che è diverso. Salvato solo su questo dispositivo.",
 "tfArea": "La tua zona di prezzo (da SE1 a SE4)",
 "tfFieldsNote": "Gli importi sono per kWh e IVA esclusa, salvo diversa indicazione.",
 "tfVar": "Costo extra per kWh dal tuo fornitore di energia",
 "tfMarkup": "Ricarico del fornitore per kWh",
 "tfDisc": "Il tuo sconto per kWh",
 "tfRetFee": "Canone mensile del fornitore (quando non è azzerato)",
 "tfDiscUntil": "Sconto valido fino a",
 "tfFeeUntil": "Canone mensile azzerato fino a",
 "tfTransfer": "Costo di rete per kWh (trasporto dell'elettricità)",
 "tfTax": "Imposta sull'energia per kWh",
 "tfGrid": "Canone di rete al mese",
 "tfVat": "IVA (%)",
 "tfKwh": "Elettricità usata al mese (kWh)",
 "tfReset": "Ripristina l'esempio",
 "tfHead": "Il tuo prossimo kWh costa circa {v} IVA inclusa in questo momento.",
 "tfAll2": "In media su un mese con tutti i costi fissi (a {k} kWh al mese) paghi circa {a} per kWh.",
 "tfUse": "Usa {v} come mio prezzo",
 "tfMarg": "Basato su un prezzo spot di {s} IVA esclusa ({w}).",
 "tfEx": "Questi campi contengono ancora la tariffa di esempio, quindi anche questo prezzo è solo un esempio.",
 "tfSpotNext": "la media dei giorni pubblicati",
 "tfSpotMonth": "la media di {m}",
 "spTitle": "Prezzo spot dell'elettricità in {c}",
 "spIntro": "Prezzo all'ingrosso (day-ahead) della borsa elettrica, per kWh. Non include IVA, costi di rete né imposte, quindi la tua bolletta è più alta. Il modello di tariffa “Calcola il mio vero prezzo” vale solo per la Svezia.",
 "spZone": "Zona di prezzo",
 "spNone": "Ancora nessun dato di prezzo per questa zona.",
 "spDay": "media {a} per kWh.",
 "spCheap": "Le {n} ore più economiche: da {a} a {b}, circa {p} per kWh.",
 "spMonths": "Più o meno quale potrebbe essere il prezzo spot nei prossimi 12 mesi",
 "spEst": "Una stima basata sulla media degli ultimi 12 mesi. Non è una previsione né una promessa; l'intervallo è la variazione abituale.",
 "spNoHist": "La stima a 12 mesi compare quando è stato caricato un anno intero di storico.",
 "spSrc": "Fonte: ENTSO-E Transparency Platform, zona {z}, aggiornato {d}.",
 "spIntroSe": "Prezzo all'ingrosso (day-ahead) della borsa elettrica, per kWh, senza IVA, costi di rete né imposte. Scegli sopra un'auto elettrica o plug-in per trasformarlo nel tuo prezzo reale.",
 "opTitle": "Quando l'elettricità costa poco?",
 "opNone": "Ancora nessun dato di prezzo. Questa sezione si compila quando viene pubblicato il file dei prezzi dell'elettricità.",
 "opNoArea": "I dati di prezzo non contengono nulla per la zona {a}. Scegli un'altra zona al passo 2.",
 "opDays": "I prossimi giorni",
 "opDaysI": "I prezzi dei prossimi giorni provengono dalla borsa elettrica. Ricaricare nelle ore più economiche fa risparmiare.",
 "opWin": "il momento più economico per ricaricare è da {a} a {b}, circa {p} per kWh. Una ricarica completa (circa {k} kWh) costa allora circa {c}.",
 "opMonths": "Più o meno quanto potrebbe costare l'elettricità nei prossimi 12 mesi",
 "opEst": "Una stima approssimativa: la media degli ultimi 12 mesi, spostata verso l'ultimo mese per i mesi successivi, applicata alla tua tariffa. Non è una promessa. La linea indica la stima; la parte incorniciata è un intervallo in cui rientravano circa 9 mesi passati su 10 (solo 3 anni di storico, quindi approssimativo, e i mesi invernali possono superarlo di molto). Dal quarto mese in poi viene mostrato solo l'intervallo.",
 "opSel": "{a} per kWh IVA inclusa (di solito da {l} a {h}).",
 "opSpot": "Se il prezzo di borsa è",
 "opPerKwh": "Paghi per kWh",
 "opPer100": "100 km costano",
 "opBreak": "Con la benzina a {p} al litro, guidare a batteria costa meno della benzina finché il prezzo di borsa resta sotto {s} per kWh.",
 "opSrc": "Prezzi di borsa da {s}, zona {a}, aggiornati {d}.",
 "mcYour": "il tuo {m}",
 "mcYourCar": "la tua auto",
 "mcSum_nocar": "Inizia scegliendo la tua auto. Ci vuole circa un minuto, poi potremo dirti se conviene ricaricare o fare il pieno.",
 "mcBtn_car": "Scegli la mia auto",
 "mcSum_needcar": "La tua auto è quasi pronta. Manca ancora: {x}.",
 "mcBtn_fill": "Compila ciò che manca",
 "mcSum_needelec": "La tua auto è impostata. Manca una cosa: quanto paghi l'elettricità a casa.",
 "mcBtn_elec": "Inserisci il prezzo dell'elettricità",
 "mcSum_needpet": "Non vediamo ancora prezzi della benzina vicino a te, quindi non possiamo confrontare. Sposta la mappa in un posto con distributori, oppure tocca Usa la mia posizione sulla mappa.",
 "mcSum_petrolOnly": "La tua auto a benzina costa circa {p} per 100 km ai prezzi nelle vicinanze.",
 "mcSum_e": "In questo momento, guidare {car} a elettricità costa circa {e} per 100 km. A benzina costa circa {p}. Ricaricare costa meno finché paghi meno di {b} per kWh.",
 "mcSum_p": "In questo momento la benzina costa meno: circa {p} per 100 km contro {e} a elettricità. L'elettricità converrebbe sotto {b} per kWh.",
 "mcSum_s": "In questo momento elettricità e benzina costano circa lo stesso per {car}: circa {e} per 100 km. Ricaricare costa meno sotto {b} per kWh.",
 "mcSum_cold": "Questi valori sono per {t} °C all'esterno: con il freddo la batteria copre meno km.",
 "mcSum_trust": "Basato sui prezzi della benzina dei 5 distributori più vicini e sul prezzo di ricarica usato in questa risposta.",
 "mcProg": "Passo {n} di 4: {x}",
 "mcProgX1": "scegli la tua auto",
 "mcProgX2": "inserisci il prezzo dell'elettricità",
 "mcProgX3": "ottieni i prezzi della benzina vicino a te",
 "mcSt_done": "Fatto",
 "mcSt_todo": "Serve un dato",
 "mcSt_wait": "In attesa",
 "mcSt_ready": "Pronto",
 "mcAdv": "Impostazioni avanzate",
 "mcAdvStd": "Tutto è standard",
 "mcAdvChg": "Hai modificato: {x}",
 "mcNmKm": "lunghezza del viaggio",
 "mcNmEff": "efficienza di ricarica",
 "mcNmCard": "commissione della carta",
 "noonIn": "Qui i prezzi possono salire solo alle 12:00. Prossimo possibile aumento tra {t}: fare il pieno prima è di solito più conveniente che subito dopo.",
 "noonPast": "Qui i prezzi potrebbero salire oggi alle 12:00. Fare il pieno prima di mezzogiorno è di solito più conveniente che subito dopo.",
 "mcApp": "Impostazioni dell'app",
 "trdLine": "Di solito più economico: {x}",
 "trd_night": "notte",
 "trd_morning": "mattina",
 "trd_afternoon": "pomeriggio",
 "trd_evening": "sera",
 "stMore": "Altro",
 "stMoreS": "Costo del carburante per la tua auto, servizi, se vale la pena di andarci, fonti ed età",
 "mcDet": "Dettagli",
 "mcDetS": "Temperatura, costo del viaggio, prezzi nelle vicinanze, tariffa elettrica, impostazioni avanzate",
 "mcAppS": "Lingua, aspetto, valuta, app di navigazione, suggerimenti di indirizzo",
 "mcBev": "{m} va solo a elettricità o idrogeno, quindi non c'è benzina da confrontare. Questa scheda è per le ibride plug-in.",
 "mcSt_assumed": "Ipotizzato",
 "mcPayPub": "Paghi {u} per kWh alla colonnina pubblica.",
 "mcPayAssume": "Ipotizziamo {u} per kWh (ricarica rapida pubblica tipica). Inserisci il tuo prezzo al passo 2 per una risposta precisa.",
 "mcPayFc": "Stima basata sugli anni passati: {u} per kWh. Il prezzo reale può essere più alto o più basso.",
 "opWhy": "Questi prezzi sono il prezzo di borsa di ogni ora più costi di rete, tasse e IVA della tariffa del passo 2, quindi possono differire molto dall'unico prezzo che hai inserito.",
 "opYouLess": "Il tuo prezzo è {u} per kWh. Le ore più economiche qui sopra costano circa {d} per kWh in meno.",
 "opYouMore": "Il tuo prezzo è {u} per kWh. Le ore più economiche qui sopra costano circa {d} per kWh in più.",
 "opAbove": "Anche nelle ore più economiche ricaricare costa più del prezzo di pareggio di {b} per kWh, quindi in queste ore la benzina costa meno.",
 "opEstWhy": "Calcolato dal prezzo di borsa e dalla tariffa del passo 2, quindi i valori possono differire dal prezzo che hai inserito.",
 "ha_weather": "La temperatura esterna proviene da Open-Meteo (open-meteo.com, CC BY 4.0). L'unico dato che inviamo è la tua posizione, arrotondata a 0,1 grado (circa 11 km); se la posizione non è condivisa, usiamo il centro della mappa. Come ogni richiesta web, anche questa mostra a Open-Meteo il tuo indirizzo IP e il tipo di browser, quindi l'arrotondamento non nasconde loro dove ti trovi. Non viene scaricato nulla finché non tocchi Ottieni il meteo di oggi; scegli Inserisco una temperatura e non viene inviato nulla. La posizione arrotondata resta su questo dispositivo finché non tocchi Usa la posizione attuale. I risultati sono conservati su questo dispositivo. I prezzi dell'elettricità provengono dal nostro file di dati, senza la tua posizione.",
 "ha_formula": "Prezzo di un kWh in più = (spot + costi variabili) × (1 + IVA) + (ricarico − sconto + trasporto + imposta) × (1 + IVA). I canoni mensili non ne fanno parte; entrano solo nella media complessiva.",
 "chgChip": "Colonnine di ricarica (Tipo 2)",
 "chgZoom": "Ingrandisci su una città per vedere le colonnine di ricarica.",
 "chgNoData": "Ancora nessun dato sulle colonnine di ricarica per {c}.",
 "chgCap": "Mostro le {n} colonnine più vicine al centro della mappa. Ingrandisci per vederne altre.",
 "chgLoadFail": "Impossibile caricare le colonnine di ricarica. Riprova più tardi.",
 "chgPost": "Colonnina di ricarica",
 "chgOp": "Gestore",
 "chgOpUnk": "Non indicato",
 "chgPower": "Potenza",
 "chgKwVal": "{k} kW",
 "chgKwNone": "non indicata",
 "chgKwLow": "fino a 7 kW",
 "chgKwMid": "da 8 a 22 kW",
 "chgKwHigh": "oltre 22 kW",
 "chgPoints": "Punti di ricarica",
 "chgParking": "Parcheggio",
 "chgCar": "La tua auto ricarica fino a {c} kW.",
 "chgCarFast": "Una colonnina più veloce non la ricarica più in fretta.",
 "chgParkYes": "Costo del parcheggio: la fonte indica che c'è.",
 "chgParkHint": "Costo del parcheggio: il testo della fonte lo lascia intendere (non verificato).",
 "chgParkNone": "Costo del parcheggio: non indicato nella fonte.",
 "chgTagFree": "Gratuita, lo dice il testo della fonte",
 "chgTagCard": "Serve una tessera o un'app di ricarica",
 "chgTagNotice": "Avvisa prima il gestore",
 "chgTagPay": "Si paga sul posto",
 "chgTagTether": "Cavo fissato alla colonnina",
 "chgTagH24": "Aperta 24 ore su 24, secondo la fonte",
 "chgListed": "Elenco aggiornato al {d}. La disponibilità in tempo reale (libera o occupata, fuori servizio) non è mostrata qui.",
 "chgNote": "Nota della fonte (non verificata): “{n}”",
 "chgVer": "Ultima verifica nel {y}.",
 "chgStale": "Questi dati risalgono a {d} giorni fa e potrebbero non essere aggiornati.",
 "chgPrFree": "Gratuita. Lo dice il testo della fonte; controlla il cartello alla colonnina.",
 "chgPrOwn": "Il tuo prezzo: {p} per kWh (da La mia auto). Costi di avvio e di parcheggio non inclusi.",
 "chgPrList": "Prezzo di listino {f}circa {p} per kWh{s}. Verifica con il gestore. Visto il {d}.",
 "chgPrStart": ", più {s} di costo di avvio",
 "chgPrNoStart": ", costo di avvio non pubblicato",
 "chgPrOld": "Visto l'ultima volta il {d}, più di 90 giorni fa: circa {p} per kWh. Non usato nella stima. Verifica con il gestore.",
 "chgPrNone": "Prezzo non pubblicato.",
 "chgFrom": "da ",
 "chgMemSub": "Con un abbonamento: circa {p} per kWh (non usato nella stima).",
 "chgMemReg": "Con registrazione o con l'app del gestore: circa {p} per kWh (non usato nella stima).",
 "chgIdleU": "Costo di sosta: {a} dopo {m} min, al minuto o per sessione non indicato.",
 "chgIdleMin": "Costo di sosta: {a} al minuto dopo {m} min.",
 "chgIdleSes": "Costo di sosta: {a} dopo {m} min.",
 "chgTime": "Una batteria completa ({k} kWh) richiede circa {h}.",
 "chgCostEst": "Costo stimato: circa {c}{x}.",
 "chgCostFree": "Costo stimato: gratuito, come indica la fonte.",
 "chgCostNone": "Nessuna stima del costo perché il prezzo non è pubblicato.",
 "chgCostOld": "Nessuna stima del costo perché il prezzo di listino è troppo vecchio.",
 "chgCostRange": "da {a} a {b}",
 "chgCostStart": ", incluso il costo di avvio",
 "chgCostIdle": ", incluso il costo di sosta",
 "chgNoBatt": "Imposta la capacità della batteria in La mia auto per vedere una stima del costo.",
 "chgNoCarKw": "Imposta la potenza di ricarica della tua auto in La mia auto per vedere il tempo di ricarica.",
 "chgNav": "Naviga",
 "chgDetails": "Dettagli",
 "chgSrc": "Dati: {a}. I prezzi non fanno parte di questi dati: provengono dalla nostra tabella datata dei prezzi di listino.",
 "acSet": "Suggerimenti di indirizzo da un servizio online",
 "acOn": "Attivi",
 "acOff": "Disattivati",
 "acPriv": "I suggerimenti per i luoghi presenti nei tuoi dati funzionano senza alcun servizio. Per gli indirizzi, ciò che scrivi e la tua posizione sulla mappa arrotondata vengono inviati a photon.komoot.io (dati OpenStreetMap). Disattiva per tenere tutto sul tuo dispositivo.",
 "acCity": "Luogo",
 "acStation": "Distributore",
 "acAddr": "Indirizzo",
 "acFoot": "Suggerimenti di indirizzo: photon.komoot.io, dati OpenStreetMap. Disattiva nelle Impostazioni.",
 "rtShBusy": "È in corso una ricerca del percorso. Riapri il link quando è terminata.",
 "mcElecW": "Sembra alto per euro. Se hai inserito corone, cambia la valuta accanto al campo.",
 "chgSumN": "La batteria è scarica all'arrivo. {n} colonnine pubbliche Tipo 2 entro {r} km dalla destinazione{b}. L'elenco è sotto Dettagli.",
 "chgSumN1": "La batteria è scarica all'arrivo. Una colonnina pubblica Tipo 2 entro {r} km dalla destinazione{b}. I dettagli sono sotto Dettagli.",
 "chgSumNone": "La batteria è scarica all'arrivo e nei nostri dati non c'è nessuna colonnina pubblica Tipo 2 entro {r} km dalla destinazione. Verifica che il tuo hotel o la destinazione abbia la ricarica.",
 "chgSumFree": ", indicata come gratuita dalla fonte",
 "chgSumCost": ", la più economica circa {c} per una ricarica completa (stima)",
 "chgNearH": "Ricarica vicino alla destinazione",
 "chgNearN": "{n} colonnine pubbliche Tipo 2 entro {r} km dalla destinazione.",
 "chgNearN1": "Una colonnina pubblica Tipo 2 entro {r} km dalla destinazione.",
 "chgNearNone": "Nessuna colonnina pubblica Tipo 2 nei nostri dati entro {r} km dalla destinazione.",
 "chgNearSort": "Prima la più economica nota, poi le gratuite, poi quelle senza prezzo pubblicato. Mostro {m} di {n}.",
 "chgNearKw": "Potenza: {x}.",
 "chgNearKwN": "{g}: {n}",
 "chgNearKwU": "non indicata: {n}",
 "chgNearHotel": "Ti fermi per la notte? Chiedi prima all'hotel della ricarica. Una batteria completa richiede circa {h} a {c} kW.",
 "chgNearHotel0": "Ti fermi per la notte? Chiedi prima all'hotel della ricarica.",
 "chgNearAway": "{d} dalla destinazione",
 "chgShortFree": "gratuita",
 "chgShortNone": "prezzo non pubblicato",
 "chgShortCost": "circa {c}",
 "chgShortOld": "prezzo troppo vecchio",
 "chgDestN": "Hai spuntato la ricarica a destinazione. Nei nostri dati {n} colonnine pubbliche Tipo 2 sono anche entro {r} km, nel caso l'hotel non ne abbia.",
 "chgDestN1": "Hai spuntato la ricarica a destinazione. Nei nostri dati una colonnina pubblica Tipo 2 è anche entro {r} km, nel caso l'hotel non ne abbia.",
 "chgDestN0": "Hai spuntato la ricarica a destinazione. Non abbiamo nessuna colonnina pubblica Tipo 2 entro {r} km, quindi verifica che la destinazione abbia davvero la ricarica.",
 "hq_chgWhat": "Cosa mostra questa sezione?",
 "ha_chgWhat": "Colonnine pubbliche Tipo 2 da NOBIL, il registro ufficiale, in Svezia e Norvegia, e da ChargeFinder (usato con permesso) in Danimarca e Germania. Una colonnina può essere fuori servizio o rimossa. I prezzi non sono in questi dati. Mostriamo il tuo prezzo da La mia auto se lo hai impostato, altrimenti il prezzo di listino AC pubblicato dal gestore, preso dalla nostra tabella datata, con l'indicazione verifica con il gestore. Se non abbiamo nessuno dei due, compare prezzo non pubblicato. Gratuita viene mostrato solo quando il testo della fonte dice gratuita. Il costo è una stima per una batteria completa alla potenza di ricarica della tua auto.",
 "hq_chgWhat2": "Cosa mostra questa sezione?",
 "ha_chgWhat2": "Colonnine pubbliche Tipo 2 vicino alla destinazione da NOBIL, il registro ufficiale, in Svezia e Norvegia, e da ChargeFinder (usato con permesso) in Danimarca e Germania. Una colonnina può essere fuori servizio o rimossa. I prezzi non sono in questi dati. Usiamo il tuo prezzo da La mia auto se lo hai impostato, altrimenti il prezzo di listino AC pubblicato dal gestore, preso dalla nostra tabella datata (verifica con il gestore). Se non abbiamo nessuno dei due, compare prezzo non pubblicato. La tua auto ricarica lentamente, quindi la velocità della colonnina non conta; contano il prezzo e i costi aggiuntivi.",
 "rtShBtn": "Condividi questo piano",
 "rtShLine": "Il link contiene i luoghi di partenza e arrivo con le loro coordinate (se parti da casa, include dove abiti) e le ipotesi di questo piano: carburante, batteria, riserva, velocità, valore del tempo e un prezzo di ricarica pubblica. Non contiene il profilo della tua auto né la tariffa elettrica domestica. Nulla viene salvato su un server.",
 "rtShCopied": "Link copiato",
 "rtShManual": "Copia il link dal campo qui sotto",
 "rtShFail": "Questo piano non può essere trasformato in un link.",
 "rtShText": "Piano carburante da {a} a {b}",
 "rtShOpened": "Piano aperto da un link condiviso. Partenza, destinazione e ipotesi provengono dal link; per tutto il resto si usano il tuo profilo auto e i tuoi prezzi.",
 "rtShAc": "Prezzo AC pubblico dal link: {p} {c} per kWh.",
 "rtShBad": "Questo link del piano è danneggiato o incompleto, quindi non è stato aperto. Chiedi un nuovo link, oppure inserisci tu il percorso.",
 "rtShVer": "Questo link del piano usa il formato {v}, che questa versione della pagina non conosce. Ricarica la pagina per aggiornarla, oppure inserisci tu il percorso.",
 "rtShNote": "Un link di piano condiviso contiene i luoghi di partenza e arrivo con le loro coordinate e le ipotesi del piano; nulla viene salvato su un server.",
 "rtDest0": "Il serbatoio arriva a destinazione (mantenendo {r} L di riserva). Per fare il pieno lì: {n}, {p} al litro.",
 "rtDestRoute": "Fare il pieno lungo il percorso costa {d} al litro in meno che a destinazione ({n}, {p}).",
 "rtDestNeed": "La sosta è necessaria perché il serbatoio non arriva a destinazione. A destinazione il più economico è {n}, {p} al litro.",
 "rtAsmCar": "Serbatoio {t} L · {c} L/100 km",
 "rtAsmTitle": "Serbatoio e impostazioni",
 "rtCarEdit": "Cambia auto e consumo",
 "rtAssume": "Calcolato per un serbatoio da {t} L, {c} L/100 km, {s}, {r} L di riserva.",
 "rtStartFull": "partendo con il serbatoio pieno",
 "rtStartPct": "partendo con il serbatoio pieno al {p} %",
 "rtAssumeEdit": "Modifica",
 "rtStopMore": "Fonte e dettagli",
 "rtDataFail": "Impossibile caricare i prezzi del carburante per questo percorso ({c}). Controlla la connessione e riprova.",
 "rtRetry": "Riprova",
 "rtMissing": "Impossibile caricare i prezzi da {c}, quindi non fanno parte di questo piano.",
 "rtPlanNoneStops": "Questo viaggio è troppo lungo per un solo piano: a circa {t} km per serbatoio servono circa {n} soste per il carburante, e il pianificatore ne gestisce fino a {m}. Dividilo in due tratte con una sosta lungo la strada.",
 "rtPlanNoneGap": "Nessun piano sicuro trovato: carburante e riserva ti portano per circa {r} km dei {d} km (fino al km {at}), e la prossima pompa con un prezzo è al km {to}. Aggiungi carburante alla partenza, riduci la riserva o controlla le pompe qui sotto.",
 "rtPlanNone2": "Nessun piano sicuro trovato: carburante e riserva ti portano per circa {r} km dei {d} km. Aggiungi carburante alla partenza, riduci la riserva o controlla le pompe qui sotto.",
 "rtPlanUndated2": "Attenzione: {u} soste su {n} si basano su un prezzo senza data e ora. Controlla il prezzo alla pompa.",
 "rtFill": "Rifornimento a ogni sosta",
 "rtFillFull": "Fai il pieno",
 "rtFillNeed": "Solo il necessario",
 "rtFillH": "“Fai il pieno” è facile da seguire e costa qualche euro in più. “Solo il necessario” dà il piano più economico.",
 "rtAsmFull": "pieno a ogni sosta",
 "rtAsmNeed": "solo il necessario a ogni sosta",
 "rtFillAll": "Riempie il serbatoio a ogni sosta.",
 "rtFillPart": "Acquista solo il necessario a ogni sosta.",
 "rtFillFallback": "Il pieno a ogni sosta non ha funzionato per questo viaggio, quindi in alcune soste si prende solo il necessario.",
 "popMove": "Trascina per spostare",
 "sheetToggle": "Espandi o comprimi il pannello",
 "typeQ": "Cosa fa muovere la tua auto?",
 "typeIce": "Benzina o diesel",
 "typeIceD": "Prezzi del carburante, viaggio e percorso",
 "typeHev": "Ibrida (senza spina)",
 "typeHevD": "Si ricarica da sola: prezzi del carburante, viaggio e percorso",
 "typePhev": "Ibrida plug-in",
 "typePhevD": "Carburante ed elettricità: cosa costa meno oggi?",
 "typeEv": "Elettrica",
 "typeEvD": "Ricarica: dove, quando e quanto costa",
 "carHev": "Ibrida (senza spina)",
 "mcGoCharge": "Ricarica, prezzo dell'elettricità e risultati sono nella scheda Ricarica",
 "mcIntro": "Parlaci della tua auto: scegli il modello e compiliamo i dettagli.",
 "mcSum_hev": "Un'ibrida senza spina si ricarica da sola mentre guidi, quindi non c'è nulla da ricaricare né da confrontare. Prezzi del carburante, Viaggio e Percorso funzionano per la tua auto. Per ibride plug-in e auto elettriche scegli quel tipo in La mia auto.",
 "tabCharge": "Ricarica",
 "chIntro": "Dove ricaricare oggi: a casa, in viaggio, o andare a benzina?",
 "chSetup": "Imposta la tua auto in La mia auto",
 "chDay": "La tua giornata",
 "chToDay": "Livello della batteria, distanze e ricariche a settimana sono nella scheda Ricarica",
 "wtcTitle": "Le tue impostazioni di Dove ricaricare",
 "wtcBody": "Dove ricaricare oggi? ora fa parte di La mia auto. Vuoi importare da lì la tua auto, i prezzi, il registro dei consumi e le distanze? Nulla lascia il tuo dispositivo.",
 "wtcImport": "Importa",
 "wtcSkip": "Non ora",
 "wtcDone": "Importato. Controlla la tua auto e i prezzi qui sotto.",
 "vehProfiles": "Profili tipici (senza modello)",
 "evTom": "Distanza di domani (km)",
 "evTrip": "Viaggio di andata e ritorno con una sosta di ricarica (km)",
 "mcTripH": "Facoltativo. Mostra se il viaggio è fattibile con una sola sosta.",
 "evStop": "Sosta di ricarica (ore)",
 "xtTom": "Domani",
 "xtTomEnough": "{km} km richiedono circa {need} kWh dalla batteria; ne contiene {have} kWh: basta, nulla da ricaricare.",
 "xtTomLong": "{km} km sono più di una batteria ({range} km in elettrico). Ricarica lungo la strada, oppure fai il resto a benzina.",
 "xtTomCharge": "{km} km richiedono circa {need} kWh dalla batteria; ne contiene {have} kWh. Ricarica circa {short} kWh ({h} h, {cost}).",
 "xtTrip": "Viaggio di andata e ritorno con una sosta di ricarica",
 "xtTripBatt": "Ora la batteria copre circa {km} km.",
 "xtTripAc": "Con una sosta di {h} h a {kw} kW puoi percorrere circa {km} km in elettrico.",
 "xtTripDc": "Con una sosta di ricarica rapida di {h} h a circa {kw} kW puoi percorrere circa {km} km in elettrico.",
 "xtTripYes": "Il viaggio di {km} km è fattibile interamente in elettrico.",
 "xtTripNoBev": "Mancano circa {km} km: circa {kwh} kWh in più, quindi pianifica una seconda sosta.",
 "xtTripNoPhev": "Mancano circa {km} km: vanno a benzina, circa {l} L ({cost}).",
 "evWk": "Ricariche a settimana",
 "mcWkH": "Usato per la stima annuale. Vuoto significa 5 (auto elettrica: 2).",
 "mcYear": "All'anno: {w} ricariche a settimana (circa {n} ricariche, metà anno con valori estivi e metà con valori invernali) fanno risparmiare circa {s} rispetto alla benzina.",
 "xtSpeed": "Quanto velocemente puoi ricaricare?",
 "xtSource": "Fonte",
 "xtFull": "Ricarica completa",
 "xtKmH": "Aggiunti all'ora",
 "xtLimit": "Limitato dal caricatore AC della tua auto: {k} kW.",
 "xtNoLimit": "La potenza di ricarica AC della tua auto non è impostata (il campo nelle Impostazioni avanzate), quindi la potenza di ogni fonte è mostrata così com'è.",
 "xtDc": "Ricarica rapida dal 10 all'80 %",
 "xtAvg": "Potenza media",
 "xtMin": "Tempo",
 "xtDcNote": "Il picco della tua auto è {p} kW. La media dal 10 all'80 % è circa due terzi della potenza minore tra auto e colonnina: una stima approssimativa.",
 "xtPub": "Prezzi della ricarica pubblica in Svezia",
 "xtPubLine": "Prezzi di listino dei grandi gestori per kWh: AC {ac}, ricarica rapida (DC) {dc} kr, verificati il {d}. Nessun prezzo per singola colonnina.",
 "xtLog": "Registro dei consumi",
 "xtLogH": "Inserisci quanto ha erogato la presa (o la wallbox) e i chilometri percorsi in elettrico dopo quella ricarica. Con alcune voci ottieni il tuo consumo reale.",
 "xtLogKwh": "kWh alla presa",
 "xtLogKm": "km in elettrico",
 "xtLogAdd": "Aggiungi al registro",
 "xtDel": "Elimina",
 "xtSummer": "Estate",
 "xtWinter": "Inverno",
 "xtLogRes": "Misurato: estate {s}, inverno {w} kWh per 100 km (servono almeno 20 km per stagione).",
 "xtLogUse": "Usa il valore {s} ({v} kWh/100 km)",
 "kmFind": "Trova il mio comune (zona di prezzo, imposta, costo di rete)",
 "kmGrid": "costo di rete {g} öre/kWh",
 "kmTax": "imposta sull'energia ridotta",
 "kmAttr": "Confini: SCB (CC0). Zone di prezzo e zona dell'imposta sull'energia: Boio El, boio.se/el (CC BY 4.0). Costi di rete: Energimarknadsinspektionen (Ei), gestore per comune: Boio El (CC BY 4.0). Viene salvato solo il comune, mai la tua posizione.",
 "kmNone": "Nessun comune svedese trovato alla tua posizione.",
 "kmErr": "Impossibile cercare il tuo comune.",
 "kmWait": "Ricerca della tua posizione…",
 "kmDenied": "La tua posizione non è stata condivisa.",
 "factoryReset": "Ripristina tutto alle impostazioni di fabbrica",
 "factoryConfirm": "Tocca di nuovo per eliminare tutto ciò che è salvato su questo dispositivo",
 "factoryHint": "Elimina la tua auto, i prezzi, i preferiti, la lingua, l'aspetto e tutte le altre impostazioni salvate su questo dispositivo. Nulla è salvato su un server.",
 "mcSum_trustRef": "Prezzo della benzina: la media nazionale della Svezia (EU Weekly Oil Bulletin, settimana del {d}){tax}. È una stima, perché i prezzi dei distributori vicino a te non sono aggiornati.",
 "mcRefTax": ", più l'aumento dell'imposta sulla benzina di {a} al litro da allora",
 "evSoc": "Livello attuale della batteria (%)",
 "mcSocH": "Facoltativo. Vuoto significa che la batteria è al livello minimo, quindi si conta una ricarica completa.",
 "evHold": "Livello della modalità ibrida (%)",
 "mcHoldH": "Il livello a cui un'ibrida plug-in avvia il motore e smette di andare solo a batteria (auto elettrica: la riserva che mantieni). Vuoto significa 10.",
 "mcVerF": "La batteria è già (quasi) piena: non c'è nulla che valga la pena ricaricare.",
 "mcSum_f": "La tua batteria è al {s} %, quasi piena, quindi per {car} c'è quasi nulla da ricaricare. Collegarla ora aggiungerebbe pochissimo.",
 "mcCharge": "Una ricarica {from}: circa {kwh} kWh, {km} km in elettrico, {cost} per ricaricare, circa {saved} risparmiati rispetto alla benzina{time}.",
 "mcFromSoc": "dal {s} %",
 "mcFromEmpty": "dal livello minimo al pieno",
 "mcChargeTime": ", circa {h} h a {kw} kW",
 "vehTank": "Serbatoio da {l} L per la versione più comune, dal costruttore ({s}). Altre versioni possono differire.",
 "vehTankR": "Serbatoio da {l} L per la versione più comune, dal costruttore ({s}). Le versioni vanno da {a} a {b} L.",
 "mcVerC": "Quasi pari: ricaricare e fare il pieno costano quasi lo stesso se si conta anche la fatica di collegare la spina.",
 "mcSum_c": "Quasi pari per {car}: circa {e} per 100 km a elettricità e {p} a benzina. Il vantaggio è troppo piccolo per esserne certi, perché prezzi e consumi sono stime. Ricaricare vale chiaramente la pena sotto circa {w} per kWh (pareggio {b}).",
 "carEv": "Auto elettrica",
 "carConsEv": "Consumo di benzina di un'auto a benzina comparabile (litri per 100 km)",
 "mcConsHEv": "Quale auto a benzina guideresti al suo posto? Esempio: 7 significa che consuma 7 litri di benzina per 100 km.",
 "vehEv": "Auto elettriche (dati del costruttore)",
 "vehElec2": "Hyundai elettriche",
 "mcTypeH": "Un'ibrida plug-in va a benzina e con una batteria che ricarichi da una presa. Ibride plug-in e auto elettriche si possono confrontare con la benzina.",
 "mcSum_notphev": "L'elettricità si può confrontare per ibride plug-in e auto elettriche. Se è la tua auto, scegli una delle due in “Con cosa va la tua auto?”.",
 "mcEvNote": "Il lato benzina è un'auto a benzina comparabile con il consumo che hai inserito. La pianificazione del percorso per auto elettriche non è ancora disponibile.",
 "brandUncertain": "Questo marchio spesso differisce di qualche centesimo nei nostri controlli rispetto al feed ufficiale.",
 "chainPrice": "Molti distributori di questa catena mostrano esattamente questo prezzo: probabilmente il prezzo di listino della catena. La tua pompa può differire.",
 "installMenu": "Apri il menu del browser e scegli “Installa app” o “Aggiungi alla schermata Home”."
});
// I18N-IT-AUTO-END
let lang = (function () {
  try {
    const saved = localStorage.getItem('efp_lang');
    if (saved && I18N[saved]) return saved;
  } catch (_) {}
  const nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return I18N[nav] ? nav : 'en';
})();

// Charging posts (Type 2): map layer, sheet, list near the destination. DE/FR/ES fall back to English.
Object.assign(I18N.en, {
  chgChip:'Charging posts (Type 2)', chgZoom:'Zoom in closer to a town to see charging posts.', chgNoData:'No charging post data for {c} yet.', chgCap:'Showing the {n} posts nearest the middle of the map. Zoom in to see more.', chgLoadFail:'Could not load charging posts. Try again later.',
  chgPost:'Charging post', chgOp:'Operator', chgOpUnk:'Not stated', chgPower:'Power', chgKwVal:'{k} kW', chgKwNone:'not stated', chgKwLow:'up to 7 kW', chgKwMid:'8 to 22 kW', chgKwHigh:'over 22 kW', chgPoints:'Points', chgParking:'Parking',
  chgCar:'Your car charges at up to {c} kW.', chgCarFast:'A faster post does not charge it faster.',
  chgParkYes:'Parking fee: the source says there is one.', chgParkHint:'Parking fee: the source text hints at one (unverified).', chgParkNone:'Parking fee: not stated in the source.',
  chgTagFree:'Free, the source text says so', chgTagCard:'Charging card or app needed', chgTagNotice:'Tell the operator beforehand', chgTagPay:'Pay at the location', chgTagTether:'Cable attached to the post',
chgTagH24:'Open 24/7, according to the source', chgListed:'Listing as of {d}. Live availability (free or busy, out of order) is not shown here.',   chgNote:'Source note (unverified): “{n}”', chgVer:'Last verified in {y}.', chgStale:'This data is from {d} days ago and may be out of date.',
  chgPrFree:'Free. The source text says so; check the sign at the post.', chgPrOwn:'Your own price: {p} per kWh (from My car). Start and parking fees are not included.',
  chgPrList:'List price {f}about {p} per kWh{s}. Check operator. Seen {d}.', chgPrStart:', plus {s} start fee', chgPrNoStart:', start fee not published',
  chgPrOld:'Last seen {d}, more than 90 days ago: about {p} per kWh. Not used in the estimate. Check operator.', chgPrNone:'Price not published.', chgFrom:'from ',
  chgMemSub:'With a subscription: about {p} per kWh (not used in the estimate).', chgMemReg:'With registration or the operator’s app: about {p} per kWh (not used in the estimate).',
  chgIdleU:'Idle fee: {a} after {m} min, per minute or per session not stated.', chgIdleMin:'Idle fee: {a} per minute after {m} min.', chgIdleSes:'Idle fee: {a} after {m} min.',
  chgTime:'A full battery ({k} kWh) takes about {h}.', chgCostEst:'Estimated cost: about {c}{x}.', chgCostFree:'Estimated cost: free, as the source says.', chgCostNone:'No cost estimate because the price is not published.', chgCostOld:'No cost estimate because the list price is too old.',
  chgCostRange:'{a} to {b}', chgCostStart:', including the start fee', chgCostIdle:', including the idle fee', chgNoBatt:'Set your battery size in My car to see a cost estimate.', chgNoCarKw:'Set your car’s charging rate in My car to see the charging time.',
  chgNav:'Navigate', chgDetails:'Details', chgSrc:'Data: {a}. Prices are not part of this data: they come from our own dated table of list prices.',
  acSet:'Address suggestions from an online service', acOn:'On', acOff:'Off', acPriv:'Suggestions for places in your own data work without any service. For addresses, what you type and your rounded map position are sent to photon.komoot.io (OpenStreetMap data). Switch off to keep everything on your device.', acCity:'Place', acStation:'Station', acAddr:'Address', acFoot:'Address suggestions: photon.komoot.io, OpenStreetMap data. Switch off in Settings.',
  rtShBusy:'A route search is running. Open the link again when it has finished.',
  mcElecW:'That looks high for euro. If you entered kronor, change the currency next to the field.',
  chgSumN:'Your battery is empty on arrival. {n} public Type 2 posts within {r} km of the destination{b}. The list is under Details.', chgSumN1:'Your battery is empty on arrival. One public Type 2 post within {r} km of the destination{b}. Details are under Details.', chgSumNone:'Your battery is empty on arrival, and our data has no public Type 2 post within {r} km of the destination. Check that your hotel or destination has charging.', chgSumFree:', marked free by its source', chgSumCost:', the cheapest about {c} for a full charge (estimate)',
  chgNearH:'Charging near the destination', chgNearN:'{n} public Type 2 posts within {r} km of the destination.', chgNearN1:'One public Type 2 post within {r} km of the destination.', chgNearNone:'No public Type 2 post in our data within {r} km of the destination.',
  chgNearSort:'Cheapest known first, then free, then price not published. Showing {m} of {n}.', chgNearKw:'Power: {x}.', chgNearKwN:'{g}: {n}', chgNearKwU:'not stated: {n}',
  chgNearHotel:'Staying overnight? Ask the hotel about charging first. A full battery takes about {h} at {c} kW.', chgNearHotel0:'Staying overnight? Ask the hotel about charging first.', chgNearAway:'{d} from the destination',
  chgShortFree:'free', chgShortDef:'about {c} (assumed)', chgPrDef:'Price not published. Estimate: {p} per kWh, our default for external charging (an assumption). Check the sign at the post.', chgShortNone:'price not published', chgShortCost:'about {c}', chgShortOld:'price too old',
  chgDestN:'You ticked charging at the destination. In our data {n} public Type 2 posts are also within {r} km, in case the hotel has none.', chgDestN1:'You ticked charging at the destination. In our data one public Type 2 post is also within {r} km, in case the hotel has none.', chgDestN0:'You ticked charging at the destination. We have no public Type 2 post within {r} km, so check that the destination really has charging.',
  hq_chgWhat:'What does this show?', ha_chgWhat:'Public Type 2 charging posts from NOBIL, the official register, in Sweden and Norway, and from ChargeFinder (used with permission) in Denmark and Germany. A post can be out of order or removed. Prices are not in that data. We show your own price from My car if you set one, otherwise the operator’s published AC list price from our own dated table, marked check operator. If we have neither, it says price not published. Free is shown only when the source text says free. The cost is an estimate for a full battery at the rate your car charges.',
  hq_chgWhat2:'What does this show?', ha_chgWhat2:'Public Type 2 charging posts near the destination from NOBIL, the official register, in Sweden and Norway, and from ChargeFinder (used with permission) in Denmark and Germany. A post can be out of order or removed. Prices are not in that data. We use your own price from My car if you set one, otherwise the operator’s published AC list price from our own dated table (check operator). If we have neither, it says price not published. Your car charges slowly, so the speed of a post does not matter; price and extra fees do.'
});
Object.assign(I18N.sv, {
  chgChip:'Laddstolpar (Typ 2)', chgZoom:'Zooma in närmare en ort för att se laddstolpar.', chgNoData:'Inga data om laddstolpar för {c} ännu.', chgCap:'Visar de {n} stolpar som ligger närmast kartans mitt. Zooma in för att se fler.', chgLoadFail:'Kunde inte ladda laddstolpar. Försök igen senare.',
  chgPost:'Laddstolpe', chgOp:'Operatör', chgOpUnk:'Uppgift saknas', chgPower:'Effekt', chgKwVal:'{k} kW', chgKwNone:'uppgift saknas', chgKwLow:'upp till 7 kW', chgKwMid:'8 till 22 kW', chgKwHigh:'över 22 kW', chgPoints:'Uttag', chgParking:'Parkering',
  chgCar:'Din bil laddar med högst {c} kW.', chgCarFast:'En snabbare stolpe laddar den inte snabbare.',
  chgParkYes:'Parkeringsavgift: källan anger att det finns en.', chgParkHint:'Parkeringsavgift: källans text antyder en (ej kontrollerat).', chgParkNone:'Parkeringsavgift: anges inte i källan.',
  chgTagFree:'Gratis, enligt källans text', chgTagCard:'Laddkort eller app krävs', chgTagNotice:'Meddela operatören i förväg', chgTagPay:'Betala på plats', chgTagTether:'Kabel sitter fast på stolpen',
chgTagH24:'Öppet dygnet runt, enligt källan', chgListed:'Uppgifterna gäller per {d}. Aktuell tillgänglighet (ledig, upptagen, ur funktion) visas inte här.',   chgNote:'Anmärkning från källan (ej kontrollerad): ”{n}”', chgVer:'Senast verifierad {y}.', chgStale:'Datan är {d} dagar gammal och kan vara inaktuell.',
  chgPrFree:'Gratis. Källans text säger det; kontrollera skylten vid stolpen.', chgPrOwn:'Ditt eget pris: {p} per kWh (från Min bil). Startavgift och parkeringsavgift ingår inte.',
  chgPrList:'Listpris {f}cirka {p} per kWh{s}. Kontrollera hos operatören. Sett {d}.', chgPrStart:', plus {s} i startavgift', chgPrNoStart:', startavgift ej publicerad',
  chgPrOld:'Senast sett {d}, mer än 90 dagar sedan: cirka {p} per kWh. Används inte i uppskattningen. Kontrollera hos operatören.', chgPrNone:'Priset är inte publicerat.', chgFrom:'från ',
  chgMemSub:'Med abonnemang: cirka {p} per kWh (används inte i uppskattningen).', chgMemReg:'Med registrering eller operatörens app: cirka {p} per kWh (används inte i uppskattningen).',
  chgIdleU:'Överliggningsavgift: {a} efter {m} min, per minut eller per tillfälle anges inte.', chgIdleMin:'Överliggningsavgift: {a} per minut efter {m} min.', chgIdleSes:'Överliggningsavgift: {a} efter {m} min.',
  chgTime:'Ett fullt batteri ({k} kWh) tar cirka {h}.', chgCostEst:'Uppskattad kostnad: cirka {c}{x}.', chgCostFree:'Uppskattad kostnad: gratis, enligt källan.', chgCostNone:'Ingen kostnadsuppskattning eftersom priset inte är publicerat.', chgCostOld:'Ingen kostnadsuppskattning eftersom listpriset är för gammalt.',
  chgCostRange:'{a} till {b}', chgCostStart:', inklusive startavgiften', chgCostIdle:', inklusive överliggningsavgiften', chgNoBatt:'Ange batteriets storlek i Min bil för att se en kostnadsuppskattning.', chgNoCarKw:'Ange bilens laddeffekt i Min bil för att se laddtiden.',
  chgNav:'Navigera', chgDetails:'Detaljer', chgSrc:'Data: {a}. Priserna ingår inte i datan: de kommer från vår egen daterade tabell med listpriser.',
  acSet:'Adressförslag från en onlinetjänst', acOn:'På', acOff:'Av', acPriv:'Förslag på orter i dina egna data fungerar utan någon tjänst. För adresser skickas det du skriver och din avrundade kartposition till photon.komoot.io (OpenStreetMap-data). Stäng av för att behålla allt på din enhet.', acCity:'Ort', acStation:'Station', acAddr:'Adress', acFoot:'Adressförslag: photon.komoot.io, OpenStreetMap-data. Stäng av i Inställningar.',
  rtShBusy:'En ruttsökning pågår. Öppna länken igen när den är klar.',
  mcElecW:'Det ser högt ut för euro. Om du angav kronor, byt valuta intill fältet.',
  chgSumN:'Batteriet är tomt när du kommer fram. {n} publika Typ 2-stolpar inom {r} km från målet{b}. Listan finns under Detaljer.', chgSumN1:'Batteriet är tomt när du kommer fram. En publik Typ 2-stolpe inom {r} km från målet{b}. Detaljer finns under Detaljer.', chgSumNone:'Batteriet är tomt när du kommer fram, och våra data har ingen publik Typ 2-stolpe inom {r} km från målet. Kontrollera att hotellet eller målet har laddning.', chgSumFree:', markerad som gratis av källan', chgSumCost:', billigast cirka {c} för en full laddning (uppskattning)',
  chgNearH:'Laddning nära målet', chgNearN:'{n} publika Typ 2-stolpar inom {r} km från målet.', chgNearN1:'En publik Typ 2-stolpe inom {r} km från målet.', chgNearNone:'Ingen publik Typ 2-stolpe i våra data inom {r} km från målet.',
  chgNearSort:'Billigast känd först, sedan gratis, sedan pris ej publicerat. Visar {m} av {n}.', chgNearKw:'Effekt: {x}.', chgNearKwN:'{g}: {n}', chgNearKwU:'uppgift saknas: {n}',
  chgNearHotel:'Ska du sova över? Fråga hotellet om laddning först. Ett fullt batteri tar cirka {h} med {c} kW.', chgNearHotel0:'Ska du sova över? Fråga hotellet om laddning först.', chgNearAway:'{d} från målet',
  chgShortFree:'gratis', chgShortDef:'cirka {c} (antaget)', chgPrDef:'Pris ej publicerat. Uppskattning: {p} per kWh, vårt standardvärde för extern laddning (ett antagande). Kontrollera skylten vid stolpen.', chgShortNone:'pris ej publicerat', chgShortCost:'cirka {c}', chgShortOld:'priset är för gammalt',
  chgDestN:'Du har kryssat i laddning vid målet. I våra data finns även {n} publika Typ 2-stolpar inom {r} km, om hotellet saknar laddning.', chgDestN1:'Du har kryssat i laddning vid målet. I våra data finns även en publik Typ 2-stolpe inom {r} km, om hotellet saknar laddning.', chgDestN0:'Du har kryssat i laddning vid målet. Vi har ingen publik Typ 2-stolpe inom {r} km, så kontrollera att målet verkligen har laddning.',
  hq_chgWhat:'Vad visar det här?', ha_chgWhat:'Publika Typ 2-laddstolpar från NOBIL, det officiella registret, i Sverige och Norge och från ChargeFinder (används med tillstånd) i Danmark och Tyskland. En stolpe kan vara ur funktion eller borttagen. Priser finns inte i datan. Vi visar ditt eget pris från Min bil om du har angett ett, annars operatörens publicerade AC-listpris från vår egen daterade tabell, märkt kontrollera hos operatören. Har vi inget av dem står det pris ej publicerat. Gratis visas bara när källans text säger gratis. Kostnaden är en uppskattning för ett fullt batteri med den effekt din bil laddar med.',
  hq_chgWhat2:'Vad visar det här?', ha_chgWhat2:'Publika Typ 2-laddstolpar nära målet från NOBIL, det officiella registret, i Sverige och Norge och från ChargeFinder (används med tillstånd) i Danmark och Tyskland. En stolpe kan vara ur funktion eller borttagen. Priser finns inte i datan. Vi använder ditt eget pris från Min bil om du har angett ett, annars operatörens publicerade AC-listpris från vår egen daterade tabell (kontrollera hos operatören). Har vi inget av dem står det pris ej publicerat. Din bil laddar långsamt, så stolpens hastighet spelar ingen roll; pris och extra avgifter gör det.'
});

const CN_EN = { ...CNAMES };
function localizeCN() {   // country names in the UI language (Intl.DisplayNames); English table is the fallback
  Object.assign(CNAMES, CN_EN);
  if (lang === 'en') return;
  try { const dn = new Intl.DisplayNames([lang], { type:'region', fallback:'none' }); for (const c in CN_EN) CNAMES[c] = dn.of(c) || CN_EN[c]; } catch (_) {}
}
Object.assign(I18N.en, {
  rtShBtn:'Share this plan', rtShLine:'The link contains the start and end places with their coordinates (if you start from home, that includes where you live) and the assumptions of this plan: fuel, battery, reserve, speed, value of time and a public charging price. It does not contain your car profile or home electricity tariff. Nothing is stored on a server.',
  rtShCopied:'Link copied', rtShManual:'Copy the link from the field below', rtShFail:'This plan cannot be put into a link.', rtShText:'Fuel plan {a} to {b}',
  rtShOpened:'Plan opened from a shared link. Start, destination and assumptions come from the link; your own car profile and prices are used for everything else.',
  rtShAc:'Public AC price from the link: {p} {c} per kWh.',
  rtShBad:'This plan link is damaged or incomplete, so it was not opened. Ask for a new link, or enter the route yourself.',
  rtShVer:'This plan link uses format {v}, which this version of the page does not know. Reload the page to update it, or enter the route yourself.',
  rtShNote:'A shared plan link contains the start and end places with their coordinates and the assumptions of the plan; nothing is stored on a server.'
});
Object.assign(I18N.sv, {
  rtShBtn:'Dela planen', rtShLine:'Länken innehåller start och mål med koordinater (startar du hemifrån ingår var du bor) och planens antaganden: bränsle, batteri, reserv, hastighet, tidsvärde och ett pris för publik laddning. Den innehåller inte din bilprofil eller ditt elpris hemma. Inget sparas på någon server.',
  rtShCopied:'Länken kopierad', rtShManual:'Kopiera länken från fältet nedan', rtShFail:'Den här planen går inte att lägga i en länk.', rtShText:'Bränsleplan {a} till {b}',
  rtShOpened:'Planen öppnades från en delad länk. Start, mål och antaganden kommer från länken; din egen bilprofil och dina egna priser används för allt annat.',
  rtShAc:'Pris för publik växelströmsladdning från länken: {p} {c} per kWh.',
  rtShBad:'Planlänken är skadad eller ofullständig och öppnades därför inte. Be om en ny länk eller ange rutten själv.',
  rtShVer:'Planlänken använder format {v}, som den här versionen av sidan inte känner till. Ladda om sidan för att uppdatera den, eller ange rutten själv.',
  rtShNote:'En delad planlänk innehåller start och mål med koordinater och planens antaganden; inget sparas på någon server.'
});
for (const l of ['en', 'sv', 'de', 'fr', 'es', 'it', 'nl']) if (I18N[l].rtNote) I18N[l].rtNote += ' ' + (I18N[l].rtShNote || I18N.en.rtShNote);   // the privacy text stays complete in every language (de/fr/es show the English sentence)
localizeCN();

Object.assign(I18N.en, { rtDest0:'The tank reaches the destination (keeping {r} L in reserve). To fill up there: {n}, {p} per litre.', rtDestRoute:'Filling up on the route is {d} per litre cheaper than at the destination ({n}, {p}).', rtDestNeed:'The stop is needed because the tank does not reach the destination. At the destination the cheapest is {n}, {p} per litre.', rtAsmCar:'{t} L tank · {c} L/100 km', rtAsmTitle:'Tank and settings', rtCarEdit:'Change car and consumption', rtAssume:'Calculated for a {t} L tank, {c} L/100 km, {s}, {r} L reserve.',
  rtStartFull:'starting with a full tank', rtStartPct:'starting with the tank {p} % full', rtAssumeEdit:'Change', rtStopMore:'Source and details',
  rtDataFail:'Fuel prices for this route could not be loaded ({c}). Check your connection and try again.', rtRetry:'Try again', rtMissing:'Prices from {c} could not be loaded, so they are not part of this plan.' });
Object.assign(I18N.de, { rtDest0:'Der Tank reicht bis zum Ziel ({r} L Reserve bleiben). Zum Auffüllen am Ziel: {n}, {p} pro Liter.', rtDestRoute:'Auffüllen unterwegs ist {d} pro Liter günstiger als am Ziel ({n}, {p}).', rtDestNeed:'Der Stopp ist nötig, weil der Tank nicht bis zum Ziel reicht. Am Ziel ist {n} am günstigsten, {p} pro Liter.', rtAsmCar:'{t}-L-Tank · {c} L/100 km', rtAsmTitle:'Tank und Einstellungen', rtCarEdit:'Auto und Verbrauch ändern', rtAssume:'Berechnet für einen {t}-L-Tank, {c} L/100 km, {s}, {r} L Reserve.',
  rtStartFull:'Start mit vollem Tank', rtStartPct:'Start mit {p} % Tankfüllung', rtAssumeEdit:'Ändern', rtStopMore:'Quelle und Details',
  rtDataFail:'Die Spritpreise für diese Route konnten nicht geladen werden ({c}). Bitte Verbindung prüfen und erneut versuchen.', rtRetry:'Erneut versuchen', rtMissing:'Preise aus {c} konnten nicht geladen werden und fehlen deshalb in diesem Plan.' });
Object.assign(I18N.sv, { rtDest0:'Tanken räcker till målet ({r} L reserv finns kvar). För att tanka där: {n}, {p} per liter.', rtDestRoute:'Att tanka på vägen är {d} per liter billigare än vid målet ({n}, {p}).', rtDestNeed:'Stoppet behövs eftersom tanken inte räcker till målet. Vid målet är {n} billigast, {p} per liter.', rtAsmCar:'{t} L tank · {c} L/100 km', rtAsmTitle:'Tank och inställningar', rtCarEdit:'Ändra bil och förbrukning', rtAssume:'Beräknat för en tank på {t} L, {c} L/100 km, {s}, {r} L reserv.',
  rtStartFull:'start med full tank', rtStartPct:'start med tanken {p} % full', rtAssumeEdit:'Ändra', rtStopMore:'Källa och detaljer',
  rtDataFail:'Bränslepriserna för rutten kunde inte laddas ({c}). Kontrollera anslutningen och försök igen.', rtRetry:'Försök igen', rtMissing:'Priser från {c} kunde inte laddas och ingår därför inte i planen.' });
Object.assign(I18N.fr, { vehEP:'Top 100 en Europe 2024 (AEE) : essence', vehEH:'Top 100 en Europe 2024 (AEE) : hybride (HEV, y c. mild)', vehED:'Top 100 en Europe 2024 (AEE) : diesel', vehEPh:'Top 100 en Europe 2024 (AEE) : hybride rechargeable',
  vehEea:'Consommation WLTP officielle moyenne de ce modèle dans le registre européen des voitures neuves 2024 (AEE). La taille du réservoir n’y figure pas : vérifiez-la pour votre voiture.', vehEeaPh:'Pour les hybrides rechargeables, le registre ne donne qu’une valeur pondérée : indiquez votre propre consommation batterie vide et l’autonomie électrique.' });
Object.assign(I18N.es, { vehEP:'Top 100 en Europa 2024 (AEMA): gasolina', vehEH:'Top 100 en Europa 2024 (AEMA): híbrido (HEV, incl. mild)', vehED:'Top 100 en Europa 2024 (AEMA): diésel', vehEPh:'Top 100 en Europa 2024 (AEMA): híbrido enchufable',
  vehEea:'Consumo WLTP oficial medio de este modelo en el registro europeo de coches nuevos 2024 (AEMA). El tamaño del depósito no figura en el registro: compruébalo para tu coche.', vehEeaPh:'Para los híbridos enchufables el registro solo da un valor ponderado: introduce tu propio consumo con la batería vacía y la autonomía eléctrica.' });
Object.assign(I18N.fr, { rtDest0:'Le réservoir suffit jusqu’à l’arrivée ({r} L de réserve restent). Pour faire le plein là-bas : {n}, {p} le litre.', rtDestRoute:'Faire le plein en route coûte {d} de moins par litre qu’à l’arrivée ({n}, {p}).', rtDestNeed:'L’arrêt est nécessaire car le réservoir n’atteint pas l’arrivée. À l’arrivée, le moins cher est {n}, {p} le litre.',
  rtAsmCar:'Réservoir {t} L · {c} L/100 km', rtAsmTitle:'Réservoir et réglages', rtCarEdit:'Modifier la voiture et la consommation', rtAssume:'Calculé pour un réservoir de {t} L, {c} L/100 km, {s}, {r} L de réserve.', rtStartFull:'départ avec le plein', rtStartPct:'départ avec le réservoir à {p} %', rtAssumeEdit:'Modifier', rtStopMore:'Source et détails',
  rtDataFail:'Les prix des carburants pour cet itinéraire n’ont pas pu être chargés ({c}). Vérifiez la connexion et réessayez.', rtRetry:'Réessayer', rtMissing:'Les prix de {c} n’ont pas pu être chargés et ne figurent donc pas dans ce plan.' });
Object.assign(I18N.es, { rtDest0:'El depósito llega al destino (quedan {r} L de reserva). Para repostar allí: {n}, {p} por litro.', rtDestRoute:'Repostar en la ruta es {d} más barato por litro que en el destino ({n}, {p}).', rtDestNeed:'La parada es necesaria porque el depósito no llega al destino. En el destino, lo más barato es {n}, {p} por litro.',
  rtAsmCar:'Depósito {t} L · {c} L/100 km', rtAsmTitle:'Depósito y ajustes', rtCarEdit:'Cambiar coche y consumo', rtAssume:'Calculado para un depósito de {t} L, {c} L/100 km, {s}, {r} L de reserva.', rtStartFull:'salida con el depósito lleno', rtStartPct:'salida con el depósito al {p} %', rtAssumeEdit:'Cambiar', rtStopMore:'Fuente y detalles',
  rtDataFail:'No se pudieron cargar los precios de combustible de esta ruta ({c}). Comprueba la conexión e inténtalo de nuevo.', rtRetry:'Reintentar', rtMissing:'No se pudieron cargar los precios de {c}, así que no forman parte de este plan.' });
Object.assign(I18N.en, { rtPlanNoneStops:'This trip is too long for one plan: at about {t} km per tank it needs about {n} fuel stops, and the planner handles up to {m}. Split it into two legs with a stop on the way.',
  rtPlanNoneGap:'No safe plan found: your fuel and reserve carry you about {r} km of the {d} km (to km {at}), and the next pump with a price is at km {to}. Add start fuel, lower the reserve or check the pumps below.',
  rtPlanNone2:'No safe plan found: your fuel and reserve carry you about {r} km of the {d} km. Add start fuel, lower the reserve or check the pumps below.' });
Object.assign(I18N.de, { rtPlanNoneStops:'Diese Fahrt ist für einen Plan zu lang: bei etwa {t} km pro Tank braucht sie etwa {n} Tankstopps, der Planer schafft bis zu {m}. Teilen Sie sie in zwei Etappen mit einem Zwischenstopp.',
  rtPlanNoneGap:'Kein sicherer Plan gefunden: Ihr Kraftstoff und die Reserve tragen Sie etwa {r} km von {d} km (bis km {at}), und die nächste Tankstelle mit Preis liegt bei km {to}. Mehr Startkraftstoff tanken, die Reserve senken oder die Tankstellen unten ansehen.',
  rtPlanNone2:'Kein sicherer Plan gefunden: Ihr Kraftstoff und die Reserve tragen Sie etwa {r} km von {d} km. Mehr Startkraftstoff tanken, die Reserve senken oder die Tankstellen unten ansehen.' });
Object.assign(I18N.sv, { rtPlanNoneStops:'Resan är för lång för en plan: vid cirka {t} km per tank behövs ungefär {n} tankstopp, och planeraren klarar upp till {m}. Dela upp den i två etapper med ett stopp på vägen.',
  rtPlanNoneGap:'Ingen säker plan hittades: ditt bränsle och din reserv räcker cirka {r} km av {d} km (till km {at}), och nästa pump med pris ligger vid km {to}. Fyll på startbränsle, sänk reserven eller titta på pumparna nedan.',
  rtPlanNone2:'Ingen säker plan hittades: ditt bränsle och din reserv räcker cirka {r} km av {d} km. Fyll på startbränsle, sänk reserven eller titta på pumparna nedan.' });
Object.assign(I18N.fr, { rtPlanNoneStops:'Ce trajet est trop long pour un seul plan : à environ {t} km par plein il faut environ {n} arrêts, le planificateur en gère jusqu’à {m}. Scindez-le en deux étapes avec un arrêt en chemin.',
  rtPlanNoneGap:'Aucun plan sûr : votre carburant et la réserve vous mènent à environ {r} km sur {d} km (jusqu’au km {at}), et la prochaine station avec prix est au km {to}. Ajoutez du carburant au départ, baissez la réserve ou consultez les stations ci-dessous.',
  rtPlanNone2:'Aucun plan sûr : votre carburant et la réserve vous mènent à environ {r} km sur {d} km. Ajoutez du carburant au départ, baissez la réserve ou consultez les stations ci-dessous.' });
Object.assign(I18N.es, { rtPlanNoneStops:'Este viaje es demasiado largo para un solo plan: con unos {t} km por depósito necesita unas {n} paradas y el planificador admite hasta {m}. Divídelo en dos etapas con una parada en el camino.',
  rtPlanNoneGap:'No hay un plan seguro: tu combustible y la reserva te llevan unos {r} km de {d} km (hasta el km {at}) y la siguiente gasolinera con precio está en el km {to}. Añade combustible al salir, baja la reserva o mira las gasolineras de abajo.',
  rtPlanNone2:'No hay un plan seguro: tu combustible y la reserva te llevan unos {r} km de {d} km. Añade combustible al salir, baja la reserva o mira las gasolineras de abajo.' });
Object.assign(I18N.en, { rtPlanUndated2:'Warning: {u} of {n} stops rely on a price with no time stamp. Check the price at the pump.' });
Object.assign(I18N.de, { rtPlanUndated2:'Achtung: {u} von {n} Stopps stützen sich auf einen Preis ohne Zeitstempel. Bitte den Preis an der Tankstelle prüfen.' });
Object.assign(I18N.sv, { rtPlanUndated2:'Observera: {u} av {n} stopp bygger på ett pris utan tidsstämpel. Kontrollera priset vid pumpen.' });
Object.assign(I18N.fr, { rtPlanUndated2:'Attention : {u} arrêt(s) sur {n} reposent sur un prix sans horodatage. Vérifiez le prix à la pompe.' });
Object.assign(I18N.es, { rtPlanUndated2:'Atención: {u} de {n} paradas se basan en un precio sin marca de tiempo. Comprueba el precio en el surtidor.' });
Object.assign(I18N.en, { rtFill:'Refuelling at a stop', rtFillFull:'Fill the tank', rtFillNeed:'Only what is needed', rtFillH:'“Fill the tank” is easy to follow and costs a few euros more. “Only what is needed” gives the cheapest plan.', rtAsmFull:'full tank at each stop', rtAsmNeed:'only what is needed at each stop', rtFillAll:'Fills the tank at every stop.', rtFillPart:'Buys only what is needed at each stop.', rtFillFallback:'A full tank at every stop did not work for this trip, so some stops take only what is needed.' });
Object.assign(I18N.de, { rtFill:'Tanken am Stopp', rtFillFull:'Voll tanken', rtFillNeed:'Nur nötige Menge', rtFillH:'„Voll tanken“ ist einfach zu merken und kostet ein paar Euro mehr. „Nur nötige Menge“ ergibt den günstigsten Plan.', rtAsmFull:'an jedem Stopp voll tanken', rtAsmNeed:'an jedem Stopp nur die nötige Menge', rtFillAll:'An jedem Stopp wird voll getankt.', rtFillPart:'An jedem Stopp wird nur die nötige Menge getankt.', rtFillFallback:'Voll tanken an jedem Stopp ging für diese Fahrt nicht auf, deshalb wird bei manchen Stopps nur die nötige Menge getankt.' });
Object.assign(I18N.sv, { rtFill:'Tankning vid stopp', rtFillFull:'Tanka fullt', rtFillNeed:'Bara det som behövs', rtFillH:'”Tanka fullt” är lätt att följa och kostar några euro mer. ”Bara det som behövs” ger den billigaste planen.', rtAsmFull:'full tank vid varje stopp', rtAsmNeed:'bara det som behövs vid varje stopp', rtFillAll:'Tankar fullt vid varje stopp.', rtFillPart:'Tankar bara det som behövs vid varje stopp.', rtFillFallback:'Full tank vid varje stopp gick inte ihop för den här resan, så vissa stopp tankar bara det som behövs.' });
Object.assign(I18N.fr, { rtFill:'Plein à l’arrêt', rtFillFull:'Faire le plein', rtFillNeed:'Seulement le nécessaire', rtFillH:'« Faire le plein » est simple à suivre et coûte quelques euros de plus. « Seulement le nécessaire » donne le plan le moins cher.', rtAsmFull:'plein à chaque arrêt', rtAsmNeed:'seulement le nécessaire à chaque arrêt', rtFillAll:'Plein à chaque arrêt.', rtFillPart:'Seulement le nécessaire à chaque arrêt.', rtFillFallback:'Un plein à chaque arrêt n’a pas fonctionné pour ce trajet : certains arrêts ne prennent que le nécessaire.' });
Object.assign(I18N.es, { rtFill:'Repostaje en la parada', rtFillFull:'Llenar el depósito', rtFillNeed:'Solo lo necesario', rtFillH:'«Llenar el depósito» es fácil de seguir y cuesta unos euros más. «Solo lo necesario» da el plan más barato.', rtAsmFull:'depósito lleno en cada parada', rtAsmNeed:'solo lo necesario en cada parada', rtFillAll:'Llena el depósito en cada parada.', rtFillPart:'Reposta solo lo necesario en cada parada.', rtFillFallback:'Llenar el depósito en cada parada no fue posible en este viaje, así que algunas paradas toman solo lo necesario.' });
// An electric car's "petrol use" is the comparable petrol car it is measured against: say so instead of the bare "petrol use"
Object.assign(I18N.en, { mcMissConsEv:'petrol use of a comparable petrol car' });
Object.assign(I18N.de, { mcMissConsEv:'Benzinverbrauch eines vergleichbaren Benziners' });
Object.assign(I18N.sv, { mcMissConsEv:'bensinförbrukning hos en jämförbar bensinbil' });
Object.assign(I18N.fr, { mcMissConsEv:'consommation d’essence d’une voiture essence comparable' });
Object.assign(I18N.es, { mcMissConsEv:'consumo de gasolina de un coche de gasolina comparable' });
Object.assign(I18N.nl, { mcMissConsEv:'benzineverbruik van een vergelijkbare benzineauto' });
Object.assign(I18N.it, { mcMissConsEv:'consumo di benzina di un’auto a benzina comparabile' });
const mcMissTxt = k => t(k === 'Cons' && car.type === 'ev' ? 'mcMissConsEv' : 'mcMiss' + k);
// Fuel with stations but no trusted price (e.g. 98 octane priced below 95 by one source)
Object.assign(I18N.en, { fuelNoTrust:"{n} stations list this fuel, but none of the prices passed our plausibility check, so no price is shown." });
Object.assign(I18N.de, { fuelNoTrust:"{n} Tankstellen führen diesen Kraftstoff, aber keiner der Preise hat unsere Plausibilitätsprüfung bestanden, daher wird kein Preis angezeigt." });
Object.assign(I18N.sv, { fuelNoTrust:"{n} stationer anger det här bränslet, men inget av priserna klarade vår trovärdighetskontroll, så inget pris visas." });
Object.assign(I18N.fr, { fuelNoTrust:"{n} stations proposent ce carburant, mais aucun des prix n’a passé notre contrôle de plausibilité : aucun prix n’est affiché." });
Object.assign(I18N.es, { fuelNoTrust:"{n} estaciones indican este combustible, pero ninguno de los precios superó nuestra comprobación de plausibilidad, así que no se muestra ningún precio." });
Object.assign(I18N.nl, { fuelNoTrust:"{n} tankstations vermelden deze brandstof, maar geen van de prijzen kwam door onze plausibiliteitscontrole, dus er wordt geen prijs getoond." });
Object.assign(I18N.it, { fuelNoTrust:"{n} distributori indicano questo carburante, ma nessun prezzo ha superato il nostro controllo di plausibilità, quindi non viene mostrato alcun prezzo." });
// Strings that only existed in English (checked 2026-12-03): German share/vehicle texts, Italian and Dutch 'shared station not found'
Object.assign(I18N.de, {"vehEP": "Top 100 in Europa 2024 (EEA): Benzin", "vehEH": "Top 100 in Europa 2024 (EEA): Hybrid (HEV, inkl. Mild-Hybrid)", "vehED": "Top 100 in Europa 2024 (EEA): Diesel", "vehEPh": "Top 100 in Europa 2024 (EEA): Plug-in-Hybrid", "vehEea": "Durchschnittlicher offizieller WLTP-Verbrauch dieses Modells im EU-Register der Neuwagen 2024 (EEA). Die Tankgröße steht nicht im Register: bitte für dein Auto prüfen.", "vehEeaPh": "Für Plug-in-Hybride enthält das Register nur einen gewichteten Wert. Trage deshalb deinen eigenen Verbrauch bei leerer Batterie und die elektrische Reichweite ein.", "rtShBtn": "Diesen Plan teilen", "rtShLine": "Der Link enthält Start und Ziel mit Koordinaten (startest du von zu Hause, ist auch dein Wohnort enthalten) und die Annahmen dieses Plans: Kraftstoff, Batterie, Reserve, Geschwindigkeit, Zeitwert und einen Preis für öffentliches Laden. Dein Fahrzeugprofil und dein Haushaltsstromtarif sind nicht enthalten. Auf einem Server wird nichts gespeichert.", "rtShCopied": "Link kopiert", "rtShManual": "Kopiere den Link aus dem Feld unten", "rtShFail": "Dieser Plan lässt sich nicht in einen Link umwandeln.", "rtShText": "Tankplan {a} nach {b}", "rtShOpened": "Plan über einen geteilten Link geöffnet. Start, Ziel und Annahmen stammen aus dem Link; für alles andere werden dein eigenes Fahrzeugprofil und deine Preise verwendet.", "rtShAc": "Öffentlicher AC-Preis aus dem Link: {p} {c} pro kWh.", "rtShBad": "Dieser Plan-Link ist beschädigt oder unvollständig und wurde nicht geöffnet. Bitte um einen neuen Link oder gib die Route selbst ein.", "rtShVer": "Dieser Plan-Link verwendet das Format {v}, das diese Version der Seite nicht kennt. Lade die Seite neu, um sie zu aktualisieren, oder gib die Route selbst ein.", "rtShNote": "Ein geteilter Plan-Link enthält Start und Ziel mit Koordinaten und die Annahmen des Plans; auf einem Server wird nichts gespeichert."});
Object.assign(I18N.it, { shareGone:"Questa stazione condivisa non è stata trovata. Potrebbe aver chiuso o essere stata rimossa." });
Object.assign(I18N.nl, { shareGone:"Dit gedeelde tankstation is niet gevonden. Het kan gesloten of verwijderd zijn." });
function t(key, vars) {
  let s = (I18N[lang] && I18N[lang][key]) ?? I18N.en[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => k in vars ? vars[k] : m);   // one pass with a function: '$&' or '{n}' inside a value is never re-read as a pattern or a placeholder
  return s;
}

function applyStaticI18n() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.getAttribute('data-i18n-ph')); if (!el.labels || !el.labels.length) el.setAttribute('aria-label', el.placeholder); });   // a placeholder alone is not a reliable accessible name
  document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
  document.querySelectorAll('.lang-btn').forEach(b => { const on = b.dataset.lang === lang; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  const sortLbl = document.getElementById('mob-sort-lbl');
  if (sortLbl) sortLbl.textContent = { view: t('sortView'), default: t('sortDefault'), price: t('sortPrice'), distance: t('sortDistance') }[sortMode];
}

function setLang(l) {
  if (!I18N[l]) return;
  lang = l;
  try { localStorage.setItem('efp_lang', l); } catch (_) {}
  localizeCN(); buildSelects();
  applyStaticI18n(); curUi();
  updStatus();
  if (typeof renderMarkers === 'function') { renderMarkers(); renderBubbles(); }
  if (typeof renderLegend === 'function') { renderLegend(); renderCompare(); if (activeTab === 'route') renderRoute(); fillNavPref(); renderCarCard(); evAll(); updPeek(_peekBest); }
  if (typeof vehBuild === 'function') vehBuild();
  if (typeof rebuildList === 'function') rebuildList();
  if (activeTab === 'stations' && myLat != null) showNearby();
  try { pollRender(); } catch (_) {}   // the survey/follow card is built once; rebuild it in the new language
}


// ════════════════════════════════════════════════════
// Map
// ════════════════════════════════════════════════════
// Default view: Sweden (slightly north of center, covers the whole country nicely)
const map = L.map('map', { center:[62, 15], zoom:5, zoomControl:false });   // zoom +/- are our own round buttons (desktop only)
// Bottom-left, under the peek card.
map.attributionControl.setPosition('bottomleft');
map.attributionControl.setPrefix(false);  // drop the non-required "Leaflet" self-credit to save width
map.attributionControl.addAttribution('<a href="about.html#sources" style="color:inherit">Sources</a>');
// FALLBACK basemaps (since 2026-11-17 the primary is the OpenFreeMap vector map below). Light: Esri grey canvas (legacy service, terms unclear). Dark: Esri dark-grey canvas. If the primary keeps failing we fall back
// (Esri → OpenStreetMap, Esri dark → Esri light) so the map never stays blank; if everything fails (offline) say so once.
const baseEsri = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
  attribution:'Tiles &copy; Esri &mdash; &copy; OpenStreetMap contributors', maxZoom:16,
});
const refEsri = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
  attribution:'', maxZoom:16, pane:'overlayPane',
});
// Emergency fallback only (OSM's tile policy forbids heavy use): plain OpenStreetMap tiles.
// (Carto's free basemaps were tried and removed: they now serve "API KEY REQUIRED" watermark tiles without erroring.)
const baseBackup = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom:19,
});
const baseDark = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
  attribution:'Tiles &copy; Esri &mdash; &copy; OpenStreetMap contributors', maxZoom:16,
});
const refDark = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
  attribution:'', maxZoom:16, pane:'overlayPane',
});
const _darkMQ = window.matchMedia('(prefers-color-scheme: dark)');
function isDark() { const t = document.documentElement.dataset.theme; return t === 'dark' || (t !== 'light' && _darkMQ.matches); }
let _usingBackup = false, _darkFailed = false;
// Vector basemap (2026-11-17): OpenFreeMap through MapLibre GL, files self-hosted in vendor/maplibre (CSP build, no CDN). The Esri and OpenStreetMap raster
// layers above stay as the FALLBACK only: used when WebGL is missing, the GL files or the style do not load, or the vector tiles keep failing.
const GL_STYLE = { light: 'https://tiles.openfreemap.org/styles/positron', dark: 'https://tiles.openfreemap.org/styles/dark' };
const GL_ATTR = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
let _gl = null, _glPending = false, _glFailed = false;
function glSupported() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (_) { return false; } }
function glScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.appendChild(s); }); }
function glFallback() {
  if (_glFailed) return;
  _glFailed = true; _glPending = false;
  try { if (_gl) map.removeLayer(_gl); } catch (_) {}
  _gl = null; applyBasemap();
  if (typeof toast === 'function') toast(t('mapBackup'));
}
async function glStart() {
  if (!glSupported()) { _glFailed = true; _glPending = false; return; }
  _glPending = true;
  try {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'vendor/maplibre/maplibre-gl.css?v=5.6.1'; document.head.appendChild(css);
    await glScript('vendor/maplibre/maplibre-gl-csp-5.6.1.js?v=5.6.1');
    maplibregl.setWorkerUrl(new URL('vendor/maplibre/maplibre-gl-csp-worker.js?v=5.6.1', location.href).href);
    await glScript('vendor/maplibre/leaflet-maplibre-gl.js?v=0.1.1');
    _glNow = GL_STYLE[isDark() ? 'dark' : 'light'];
    _gl = L.maplibreGL({ style: _glNow, attributionControl: { customAttribution: GL_ATTR } }).addTo(map);
    const g = _gl.getMaplibreMap(); let loaded = false, errs = 0;
    g.on('load', () => { loaded = true; _glPending = false; });
    g.on('error', () => { if (++errs >= 8) glFallback(); });
    setTimeout(() => { if (!loaded) glFallback(); }, 12000);
  } catch (e) { glFallback(); }
}
let _glNow = '';
function glTheme() { const u = GL_STYLE[isDark() ? 'dark' : 'light']; if (_gl && u !== _glNow) { _glNow = u; try { _gl.getMaplibreMap().setStyle(u); } catch (_) {} } }
function applyBasemap() {
  [baseEsri, refEsri, baseBackup, baseDark, refDark].forEach(l => { if (map.hasLayer(l)) map.removeLayer(l); });
  if (_gl) { glTheme(); return; }                       // the vector layer stays; only its style follows the theme
  if (_glPending) return;                                // vector map is loading: no raster tiles from Esri/OSM in the meantime
  if (isDark() && !_darkFailed) { baseDark.addTo(map); refDark.addTo(map); }
  else if (_usingBackup) baseBackup.addTo(map);
  else { baseEsri.addTo(map); refEsri.addTo(map); }
}
(function tileFailover() {
  let bad = 0, bad2 = 0, bad3 = 0, down = false;
  baseEsri.on('tileload', () => { bad = 0; });
  baseEsri.on('tileerror', () => {
    if (_usingBackup || ++bad < 4) return;
    _usingBackup = true; applyBasemap();
    if (typeof toast === 'function') toast(t('mapBackup'));
  });
  baseDark.on('tileload', () => { bad3 = 0; });
  baseDark.on('tileerror', () => { if (!_darkFailed && ++bad3 >= 4) { _darkFailed = true; applyBasemap(); if (typeof toast === 'function') toast(t('mapBackup')); } });
  const ok = () => { bad2 = 0; down = false; };
  const err = () => { if (++bad2 >= 6 && !down) { down = true; if (typeof toast === 'function') toast(t('mapDown'), 6000); } };
  baseBackup.on('tileload', ok); baseBackup.on('tileerror', err);
  baseEsri.on('tileload', ok);
})();
// The vector map (~320 KB of JS, ~1.3 s of CPU on a slow phone) starts after the page has loaded and the browser is idle, so prices and the list
// are drawn first. Until then _glPending keeps the raster tiles (Esri/OSM) away: a plain map background shows, no extra third-party request.
// shortcut: no timeout beyond 1.5 s for idle; if the browser never goes idle the map still starts then.
// Low-end devices skip the vector map altogether and get the raster map (Esri, OpenStreetMap as backup): no MapLibre download, no ~1.3 s of CPU.
// Low-end = data saver on, 4 GB of memory or less (Chrome/Android only reports it), or a touch device with 4 cores or fewer. ?map=light / ?map=vector forces one (testing).
function mapLight() {
  const q = new URLSearchParams(location.search).get('map'); if (q === 'light') return true; if (q === 'vector') return false;
  const n = navigator, coarse = matchMedia('(pointer: coarse)').matches;
  return !!(n.connection && n.connection.saveData) || (n.deviceMemory > 0 && n.deviceMemory <= 4) || (coarse && n.hardwareConcurrency > 0 && n.hardwareConcurrency <= 4);
}
if (mapLight()) { _glFailed = true; applyBasemap(); }   // _glFailed makes applyBasemap pick the raster layers right away
else {
  _glPending = true;
  const glGo = () => glStart().then(applyBasemap);   // glStart sets _glPending/_glFailed first; then the right base is chosen once
  const glWhen = () => (window.requestIdleCallback ? requestIdleCallback(glGo, { timeout: 1500 }) : setTimeout(glGo, 300));
  if (document.readyState === 'complete') glWhen(); else addEventListener('load', glWhen, { once: true });
}

// ════════════════════════════════════════════════════
// State
// ════════════════════════════════════════════════════
const data    = {};           // cc → station[]
const loaded  = new Set();
const loading = new Set();
const metaOf  = {};           // cc → meta (grade, status, fetched_at …)
let   selId   = null;
let   myLat   = null, myLon = null, myCountry = null;
let   myMark  = null, myCirc = null;
let   metaAt  = null, metaTotal = 0;
let   fCountry= '', fFuel = '';
let   colorBy = 'price';       // 'price' | 'source'
let   metaFx = null;            // meta.json fx { rates: {CUR: units per 1 EUR}, date, source:'ECB' } (absent on old data: rates are then derived, see rateOf)
let   metaCountries = [];      // meta.json countries[] (with stats_eur once the pipeline publishes it)
let   cmpKey = 'p95';
let   cmpView = 'countries';   // 'countries' | 'trip'
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
};
// Cookieless counters (worker/route: POST /api/poll). Only a whitelisted event name goes out, once per visit; no id, no cookie, nothing about the person. Off when the browser says Do Not Track.
const _tr = new Set();
const TRACK_ON = () => location.protocol === 'https:' && navigator.doNotTrack !== '1';
function trackD(e, d) { const k = e + ':' + d; if (_tr.has(k) || !TRACK_ON()) return; _tr.add(k); try { navigator.sendBeacon && navigator.sendBeacon('/api/poll?e=' + e + '&d=' + encodeURIComponent(d)); } catch (_) {} }   // an event with one dimension from the Worker's fixed list
function track(n) { if (_tr.has(n) || !TRACK_ON()) return; _tr.add(n); try { navigator.sendBeacon && navigator.sendBeacon('/api/poll?e=' + n); } catch (_) {} }
let   tank    = store.get('efp_tank', 40);     // litres, used for "fill-up cost"
// no valid saved choice -> petrol 95 only for petrol/PHEV owners (the filter hides stations without that fuel); everyone else keeps All fuels
fFuel = (v => ['', 'P95', 'P98', 'DIESEL', 'HVO100', 'LPG', 'CNG', 'E85'].includes(v) ? v : (['petrol', 'hev', 'phev'].includes((store.get('efp_car', {}) || {}).type) ? 'P95' : ''))(store.get('efp_fuel', null));
let   favs    = store.get('efp_favs', {});     // station id -> { cc, name }
let   favOnly = false;
let   sortMode= 'view';       // 'view'|'default'|'price'|'distance'
let   sMode   = 'addr';       // search mode
let   vpOff   = 0;            // virtual scroll offset
let   activeTab = 'map';

// ════════════════════════════════════════════════════
// Country select builder
// ════════════════════════════════════════════════════
const COLL = new Intl.Collator();   // one collator: String.localeCompare builds a new one on every comparison
function buildSelects() {
  const opts = `<option value="" data-i18n="allCountries">${t('allCountries')}</option>` +
    Object.entries(CNAMES).sort(([,a],[,b]) => COLL.compare(a, b))
      .map(([cc,n]) => `<option value="${cc}">${FLAGE[cc]||''} ${n}</option>`).join('');
  ['mobCountry'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { const v = el.value; el.innerHTML = opts; el.value = v; }
  });
}
buildSelects();

// ════════════════════════════════════════════════════
// Helpers
// ════════════════════════════════════════════════════
// Station name/brand/address/city/source come from third-party feeds (ANWB resold data, OSM
// tags, government CSVs) we don't control, and search results come live from Nominatim — none of
// it is trusted input. Every one of those fields gets HTML-escaped before it goes into innerHTML.
const _escDiv = document.createElement('div');
function esc(v) {
  _escDiv.textContent = v ?? '';
  return _escDiv.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');   // quotes too: esc() is also used inside value="..." attributes
}
// For an id interpolated inside a handler attribute, as in data-on-click, goTab with a single-quoted string argument: it sits in a
// single-quoted string literal that itself sits inside a double-quoted HTML attribute, so it needs escaping for BOTH contexts.
function escId(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

// Mainstream fuels only: 95-octane petrol and Diesel. LPG/CNG/E85/H2 are niche and far cheaper per litre,
// so they must never set the headline price (unless the user filters for them).
// Petrol is bucketed by OCTANE (not E-number): '95' bucket = octane 95 (E10, E5@95, generic 95);
// '98+' bucket = octane >= 97 or fuel_type 98. A 98-only station never gets a 95 headline price.
const PETROL = ['E10','E5','95','98'];
function octOf(p) {
  if (!PETROL.includes(p.fuel_type)) return null;
  if (p.octane) return +p.octane;
  return p.fuel_type === '98' ? 98 : 95;      // legacy: E10/E5/95 without octane = 95
}
const isP95 = p => octOf(p) === 95;
const isP98 = p => { const o = octOf(p); return o !== null && o >= 97; };
function inFuel(p, f) { return f === 'P95' ? isP95(p) : f === 'P98' ? isP98(p) : p.fuel_type === f; }
// Human label for one price row: 95 (E10), 95 (E5), 98 (E5), 95, 98 ...
function fuelLabel(p) {
  const o = octOf(p);
  if (o === null) return esc(p.fuel_type);
  const ob = o >= 97 ? String(o) : '95';
  return (p.fuel_type === 'E10' || p.fuel_type === 'E5') ? `${ob} (${p.fuel_type})` : ob;
}
const F95 = 'P95', FDIE = 'DIESEL';
function minOf(s, f) {
  let best = null;
  for (const p of (s.prices||[])) if (inFuel(p, f) && p.price > 0 && p.basis !== 'regulated_max' && p.plausible !== false && (!best || p.price < best.price)) best = p;
  return best;
}
function cheapest(s) {
  if (!s.prices?.length) return null;
  if (fFuel) return minOf(s, fFuel);
  const a = minOf(s, F95), d = minOf(s, FDIE);
  if (a && d) return a.price <= d.price ? a : d;
  return a || d || null;       // no mainstream fuel => no headline price
}
// like minOf, but ignoring prices the data contradicts (see suspectLow) — for averages and colour scales, so they describe what a driver will pay
function minOfTrusted(s, f) {
  let best = null;
  for (const p of (s.prices||[])) if (inFuel(p, f) && p.price > 0 && p.basis !== 'regulated_max' && p.plausible !== false && !suspectLow(s.country, p) && (!best || p.price < best.price)) best = p;
  return best;
}

// ── Headline claims ("cheapest here", "best price nearby", "saves X kr") must rest on prices we can stand behind. ──
// Two kinds of price may not win such a claim (they stay visible in lists and on the map, and the claim says how many were set aside):
//  · an unverified price (no timestamp, or an old one) that is cheaper than the bottom of the VERIFIED range — the 5th percentile of the
//    country's fresh, dated prices — wherever verified prices are common enough (≥ 15 %) to speak for the country. (Sweden: ANWB's
//    undated 95 prices run ~2.5 kr under the dated ones and its "98" is cheaper than its own "95": "saves 152 kr" was a data artefact.)
//  · any price more than 20 % below the country's median for that fuel: stations don't differ that much, so it is a typo or a special
//    pump (agricultural diesel, a crowd entry), not what a driver will pay.
const FRESH_H = 36, MEDIAN_FLOOR = 0.80, MIN_DATED = 20, DATED_SHARE = 0.15;
function isFresh(p) { if (!p.updated_at) return false; const h = (Date.now() - tsDate(p.updated_at)) / 3600000; return h >= -1 && h <= FRESH_H; }
const _dm = {};
function priceStats(cc, key) {
  const k = cc + '|' + key + '|' + (_cv[cc] | 0) + '|' + Math.floor(Date.now() / 3600000);
  if (k in _dm) return _dm[k];
  const all = [], dated = [];
  for (const s of (data[cc] || [])) for (const p of (s.prices || [])) {
    if (!(p.price > 0) || p.plausible === false || p.basis === 'regulated_max' || fuelKeyOf(p) !== key) continue;
    all.push(p.price); if (isFresh(p)) dated.push(p.price);
  }
  let r = null;
  if (all.length >= MIN_DATED) {
    all.sort((a, b) => a - b); dated.sort((a, b) => a - b);
    r = { n: all.length, med: all[all.length >> 1], dn: dated.length, dp05: dated.length >= MIN_DATED ? dated[Math.floor(dated.length * 0.05)] : null };
  }
  return (_dm[k] = r);
}
// '' = fine, 'low' = far below what verified prices / the country median say
function suspectWhy(cc, p) {
  const ck = (_cv[cc] | 0) * 100000 + (Math.floor(Date.now() / 3600000) % 100000);      // verdict is cached on the price until the country reloads / the hour turns
  if (p._sk !== ck) { p._sw = suspectWhy0(cc, p); p._sk = ck; }
  return p._sw;
}
function suspectWhy0(cc, p) {
  const st = priceStats(cc, fuelKeyOf(p));
  if (!st) return '';
  if (p.price < st.med * MEDIAN_FLOOR) return 'low';
  return (!isFresh(p) && st.dp05 != null && st.dn >= st.n * DATED_SHARE && p.price < st.dp05 * 0.98) ? 'low' : '';
}
const suspectLow = (cc, p) => !!suspectWhy(cc, p);
const suspectMsg = (cc, p) => suspectWhy(cc, p) ? t('suspectNote') : '';

// EUR per local unit, derived from the published EUR medians vs the local medians we hold (no extra FX call). Lets prices of
// different countries be ORDERED — raw numbers are not comparable (1.2 EUR vs 785 HUF vs 17 SEK).
const _fx = {};
function fxDerived(cc) {
  const key = (_cv[cc] | 0) + '|' + metaCountries.length, hit = _fx[cc];
  if (hit && hit.k === key) return hit.r;
  const e = metaCountries.find(c => c.country === cc)?.stats_eur, st = cstat(cc);
  const r = (e?.p95?.median && st.rp95) ? e.p95.median / st.rp95 : (e?.diesel?.median && st.rd) ? e.diesel.median / st.rd : null;
  _fx[cc] = { k: key, r };
  return r;
}
function fx(cc) {
  const cur = metaOf[cc]?.currency || metaCountries.find(c => c.country === cc)?.currency || 'EUR';
  if (cur === 'EUR') return 1;
  const r = rateOf(cur);
  return r ? 1 / r : null;
}
// cached headline price of a station (cheapest() loops over its prices; several calls per station per list build added up to 24 ms per pass)
function headline(s) {
  const v = _cv[s.country] | 0;
  if (s._hf !== fFuel || s._hv !== v) { s._hp = cheapest(s); s._hf = fFuel; s._hv = v; }
  return s._hp;
}
// sort key for "cheapest first": EUR price; unverified lows (see suspectLow) sort after everything else instead of topping the list
function eurPrice(s) { const p = headline(s); if (!p) return Infinity; const r = fxRank(s.country); return (r ? p.price * r : 1e8) + (suspectLow(s.country, p) ? 1e5 : 0); }
// decorate–sort–undecorate: the key is computed once per item, not once per comparison (sorting 120k stations took 420–670 ms)
function sortBy(arr, keyFn) { const d = arr.map(x => [keyFn(x), x]); d.sort((a, b) => a[0] - b[0]); return d.map(p => p[1]); }

function dist(a, b, c, d) {
  const R=6371, dLat=(c-a)*Math.PI/180, dLon=(d-b)*Math.PI/180;
  const x=Math.sin(dLat/2)**2+Math.cos(a*Math.PI/180)*Math.cos(c*Math.PI/180)*Math.sin(dLon/2)**2;
  return R*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));
}

function fmtDist(km) { return km < 1 ? `${Math.round(km*1000)} m` : `${dec(km.toFixed(1))} km`; }

// Source grade: A official statutory feed · B official periodic/regulated · C third-party aggregator
// (no price timestamps) · D community-reported · L location only. Set per country in meta.json,
// optionally overridden per station (e.g. Germany stations upgraded to the statutory MTS-K feed).
const GRADE_COL = { A:'#16A34A', B:'#2563EB', C:'#F59E0B', D:'#D9574A', L:'#94A3B8' };
function gradeTxt(g) { return t('grade_' + g); }
const AGG_SRC = new Set(['anwb']);
function gradeOf(s) {
  if (s.grade) return s.grade;
  const g = metaOf[s.country]?.grade || 'C';
  // Country grade D (community) comes from the crowd source; stations priced only by the ANWB aggregator are third-party (C).
  if (g === 'D' && s.prices?.length && s.prices.every(p => AGG_SRC.has(String(p.source || '').toLowerCase()))) return 'C';
  return g;
}
// "anwb.nl (ANWB POI API)" → "anwb.nl": the raw feed label is jargon to a driver
function cleanSrc(x) { return String(x || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim(); }
// 3 decimals only where pumps really price in tenths of a cent/penny (EUR, GBP); 2 elsewhere
function pfmt(price, cur) { return Number(price).toFixed(cur === 'EUR' || cur === 'GBP' ? 3 : 2); }

// CUR-PURE-BEGIN  (no DOM, no globals: extracted and tested by tools/test_currency.js)
const CARD_MAX = 10;
const cardClamp = v => { v = +String(v).replace(',', '.'); return isFinite(v) ? Math.min(CARD_MAX, Math.max(0, Math.round(v * 10) / 10)) : 0; };
const curPerEur = (rates, cur) => cur === 'EUR' ? 1 : (rates && rates[cur] > 0 ? +rates[cur] : null);
// amount in EUR from `cur` at the ECB rate; foreign amounts carry the user's card surcharge, EUR itself never does. null = no rate.
function toEur(amt, cur, rates, card) { const r = curPerEur(rates, cur); return r == null ? null : amt / r * (cur === 'EUR' ? 1 : 1 + cardClamp(card) / 100); }
// what to display for a local amount under the Local|EUR switch; without a rate it stays local (and says so through the returned cur)
function curShow(amt, cur, mode, rates, card) {
  if (mode === 'eur' && cur !== 'EUR') { const e = toEur(amt, cur, rates, card); if (e != null) return { v: e, cur: 'EUR' }; }
  return { v: amt, cur };
}
// pumps price EUR and GBP in tenths of a cent/penny; converted and other currencies show 2 decimals
const curDec = () => 3;   // every pump price: 3 decimals (shown with the 3rd small + raised via p3)
// CUR-PURE-END
let _ro = {};
function rateOf(cur) {                     // units of `cur` per 1 EUR: the ECB rate from meta.json fx, else derived from published medians
  if (cur === 'EUR') return 1;
  if (typeof cur !== 'string') return null;
  if (cur in _ro) return _ro[cur];
  let r = metaFx?.rates?.[cur] > 0 ? +metaFx.rates[cur] : null;
  if (!r) { const c = metaCountries.find(m => m.currency === cur), d = c && fxDerived(c.country); r = d ? 1 / d : null; }
  return (_ro[cur] = r);
}
const RATES = new Proxy({}, { get: (_, c) => rateOf(c) });
let curMode = store.get('efp_curmode', 'local') === 'eur' ? 'eur' : 'local';
let cardPct = cardClamp(store.get('efp_card', 0));
// the card fee is for foreign payments: the viewer's own country currency (myCountry, once located) carries none. Unknown home = fee on every non-euro currency.
const homeCur = () => (myCountry && metaOf[myCountry]?.currency) || null;
const cardFor = cur => cur === homeCur() ? 0 : cardPct;
const cShow = (p, cur) => curShow(p, cur, curMode, RATES, cardFor(cur));
const cEur = (p, cur) => toEur(p, cur, RATES, cardFor(cur));
// EUR per local unit incl. the card fee: the same conversion the displayed EUR prices use, so ranking and colours agree with the numbers on screen
function fxRank(cc) {
  const r = fx(cc); if (!r) return r;
  const cur = metaOf[cc]?.currency || metaCountries.find(c => c.country === cc)?.currency || 'EUR';
  return cur === 'EUR' ? r : r * (1 + cardFor(cur) / 100);
}
let _cl = {};
function curLbl(cur) {                     // currency name in the UI language: 'kr' (sv) / 'SEK' (en), 'PLN', 'CHF', '€'
  if (!cur) return '';
  const k = lang + cur; if (k in _cl) return _cl[k];
  let l = SYM[cur] || cur;
  try { l = new Intl.NumberFormat(lang, { style:'currency', currency:cur }).formatToParts(0).find(x => x.type === 'currency').value; } catch (_) {}
  return (_cl[k] = l);
}
const cNum = (p, cur, d = 3) => { const s = cShow(p, cur).v.toFixed(d); return d === 3 ? `${s.slice(0, -1)}<sup class="p3">${s.slice(-1)}</sup>` : s; };   // HTML: 3rd decimal small and raised
const cUn = cur => curLbl(cShow(1, cur).cur);
const dec = s => lang === 'en' ? s : s.replace('.', ',');           // decimal comma outside English
const p3 = s => s.replace(/(\d[.,]\d\d)(\d)(?!\d)/g, '$1<sup class="p3">$2</sup>');   // HTML only: 3rd decimal small + raised
const cTxtH = (p, cur, d = 3) => p3(cTxt(p, cur, d));
const cTxt = (p, cur, d = 3) => { const x = cShow(p, cur); return `${dec(x.v.toFixed(d))} ${curLbl(x.cur)}`; };
const tagU = cur => `<u>${esc(cUn(cur))}</u>`;     // unit on every map tag: the euro sign for euro prices, the code for the rest; EUR mode shows the euro sign everywhere
let _fxDK = '', _fxDV = '';   // fxDate runs for every map tag: format once per date and language (a new Intl formatter per call cost ~80 ms at start-up on a slow phone)
function fxDate() {
  const k = lang + '|' + metaFx?.date; if (k === _fxDK) return _fxDV;
  try { _fxDV = new Date(metaFx.date + 'T12:00:00Z').toLocaleDateString(lang, { day:'numeric', month:'short', year:'numeric', timeZone:'UTC' }); } catch (_) { return metaFx?.date || ''; }
  _fxDK = k; return _fxDV;
}
const cardNote = () => cardPct > 0 ? t('fxFootCard', { p: cardPct }) : '';
// "Exchange rate: ECB reference rate, 5 Nov 2026 (1 EUR = 10.99 SEK)." (+ card note) for a country's currency
function fxFoot(cur) {
  if (!cur || cur === 'EUR') return '';
  const r = rateOf(cur); if (!r) return '';
  return metaFx ? t('fxFoot', { s: metaFx.source || 'ECB', d: fxDate(), r: +r.toFixed(4), c: curLbl(cur) }) + cardNote() : t('fxDerived') + cardNote();
}
function fxSrcUpd() {
  const txt = metaFx ? t('fxSrcLine', { s: metaFx.source || 'ECB', d: fxDate() }) : t('fxDerived');
  document.querySelectorAll('.fx-src').forEach(e => { e.textContent = txt; });
}
// station sheet: both currencies, whatever the switch says. main follows the switch, alt is the other one ("about 1.40 EUR")
function sheetPrice(price, cur) {
  const m = cShow(price, cur), foreign = cur !== 'EUR';
  const o = m.cur === cur ? (foreign ? { v: cEur(price, cur), cur: 'EUR' } : null) : { v: price, cur };
  return { n: m.v.toFixed(curDec(m.cur, m.cur === cur)), u: curLbl(m.cur),
    alt: o && o.v != null ? t('cAbout', { v: o.v.toFixed(curDec(o.cur, o.cur === cur)) + ' ' + (o.cur === 'EUR' ? 'EUR' : curLbl(o.cur)) }) : '' };
}
function setCurMode(m) {
  curMode = m === 'eur' ? 'eur' : 'local'; store.set('efp_curmode', curMode); curUi();
  map.closePopup();
  renderMarkers(); rebuildList(); renderBubbles(); updStatus(); renderCarCard(); renderCompare();
  if (typeof rt !== 'undefined' && rt.res) rtRenderOut();
  if (stId) { const s = findStation(stId), b = document.getElementById('st-body'); if (s && b) { const y = b.scrollTop; b.innerHTML = `<div class="pop">${stBody(s)}</div>`; b.scrollTop = y; } }
  else if (typeof chg !== 'undefined' && chg.sel && document.getElementById('p-station')?.classList.contains('open')) { const b = document.getElementById('st-body'); if (b) { const y = b.scrollTop; b.innerHTML = `<div class="pop">${chgBody(chg.sel)}</div>`; b.scrollTop = y; } }
  if (activeTab === 'stations' && myLat != null) showNearby();
}
function curUi() { document.querySelectorAll('.cur-btn').forEach(b => { const on = b.dataset.m === curMode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); const e = document.getElementById('car-cardpct'); if (e && document.activeElement !== e) e.value = cardPct || ''; fxSrcUpd(); }
function cardSet(v) { cardPct = cardClamp(v); store.set('efp_card', cardPct); curUi(); setCurMode(curMode); }

// Feeds sometimes send "2026-10-07T00:00:00" or a bare date without a zone: that is UTC. (new Date() would read it as the
// phone's local time and make the price look 1–2 h older than it is.)
function tsDate(iso) {
  let s = String(iso);
  if (/^\d{4}-\d\d-\d\d$/.test(s)) s += 'T00:00:00';
  return new Date(/(Z|[+-]\d\d:?\d\d)$/i.test(s) ? s : s + 'Z');
}
// Compact counts for tight spots (tab label, cluster bubbles): 987 · 4.0k → 4k · 12 846 → 13k
function fmtCount(n) { return n < 1000 ? String(n) : n < 9950 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : Math.round(n / 1000) + 'k'; }

function fmtAgo(iso) {
  if (!iso) return '';
  const m = Math.max(0, Math.round((Date.now() - tsDate(iso)) / 60000));
  if (m < 2)    return t('justNow');
  if (m < 90)   return t('minAgo', { m });
  const h = Math.round(m / 60);
  if (h < 36)   return t('hAgo', { h });
  return t('daysAgo', { d: Math.round(h / 24) });
}

// ── Provenance (D5/D6/D9): per-price source, age, alternatives. Never implies freshness. ──
const SRC_NAMES = { anwb:'ANWB', ok:'OK', goon:"Go'on", shell:'Shell', q8:'Q8', bensinpriser:'Bensinpriser.nu',
  fuelgr:'fuelGR', benzinmapa:'BenzinMapa.cz', anre:'ANRE', 'fuel-prices-eu':'fuel-prices.eu', fuel_prices_eu:'fuel-prices.eu',
  peco_online:'peco-online', mtsk:'MTS-K', tankerkoenig:'Tankerkönig', econtrol:'E-Control', osm:'OpenStreetMap' };
function srcName(id) {
  if (!id) return '';
  const k = String(id).toLowerCase();
  return SRC_NAMES[k] || SRC_NAMES[k.replace(/[_\s]+/g, '-')] || String(id);
}
function ageTxt(iso) { return iso ? t('reportedAgo', { t: fmtAgo(iso) }) : t('ageUnknown'); }
// HTML (inside a table cell) describing where one price came from. Returns '' when there is nothing to say.
function provHtml(p) {
  const bits = [];
  const reg = p.basis === 'regulated_max';
  if (p.source) bits.push(esc(t('srcLabel', { s: srcName(p.source) })));
  if (reg) bits.push(`<span class="reg">${t('regulatedMax')}</span>`);
  // ANWB delivers EUR; for non-euro countries we convert with the ECB rate (decision D13: say so)
  if (p.basis === 'converted_eur' || (p.source === 'anwb' && p.currency && p.currency !== 'EUR')) bits.push(t('convertedEur'));
  // unknown age is stated once, by the station-level line below the prices (ageHtml) — not per fuel
  if ((p.source || reg || p.alt?.length) && p.updated_at) bits.push(ageTxt(p.updated_at));
  let h = bits.join(' · ');
  if (p.disagree) h += (h ? ' · ' : '') + t('sourcesDiffer');
  if (p.alt?.length) {
    const li = p.alt.map(a => `${p3(sheetPrice(a.price, p.currency).n)} ${esc(sheetPrice(a.price, p.currency).u)} — ${esc(srcName(a.source))}, ${ageTxt(a.updated_at)}`).join('<br>');
    h += `<details><summary>${t('otherSources', { n: p.alt.length })}</summary>${li}</details>`;
  }
  return h;
}

// Age of the NEWEST price on the station (hours) or null when the source gives no timestamp
function priceAgeH(s) {
  let best = null;
  for (const p of (s.prices || [])) {
    if (!p.updated_at) continue;
    const h = (Date.now() - tsDate(p.updated_at)) / 3600000;
    if (best === null || h < best) best = h;
  }
  return best;
}

function freshCls(s) {
  if (!s.prices?.length) return '';
  const h = priceAgeH(s);
  if (h === null) return 'fu';
  return h<2 ? 'fh' : h<12 ? 'fm' : h<36 ? 'fl' : 'fs';
}

// One honest line: how old is the price, who says so, and is the whole feed stale?
function ageHtml(s) {
  if (!s.prices?.length) return '';
  const g = gradeOf(s), m = metaOf[s.country] || {};
  const h = priceAgeH(s);
  // grade C already says "price time unknown" — don't repeat it, just say when we last checked
  const when = h === null
    ? (g === 'C' && m.fetched_at ? t('pulledNoTime', { t: fmtAgo(m.fetched_at) }) : t('priceTimeUnknown') + (m.fetched_at ? t('checkedAt', { t: fmtAgo(m.fetched_at) }) : ''))
    : t('priceSetAt', { t: fmtAgo(new Date(Date.now() - h*3600000).toISOString()) });
  const stale = m.status === 'stale'
    ? `<div class="stale-note">${t('staleNote', { t: fmtAgo(m.fetched_at) })}</div>` : '';
  return `<div class="age-line"><button type="button" class="gb g${g}" aria-label="${esc(t('gradeInfo'))}" data-on-click="event.stopPropagation();openTrust()">${g} ${ico('info', 'sm')}</button> ${gradeTxt(g)}<br>${ico('clock', 'sm')} ${when}</div>${s.uncertain ? `<div class="unc-note">${esc(t('brandUncertain'))}</div>` : ''}${s.chain_price ? `<div class="unc-note">${esc(t('chainPrice'))}</div>` : ''}${stale}`;
}

function fmtDate(iso) {
  if (!iso) return '';
  try {
    const d = tsDate(iso);
    const mo=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()];
    return `${d.getUTCDate()} ${mo} ${String(d.getUTCHours()).padStart(2,'0')}:${String(d.getUTCMinutes()).padStart(2,'0')} UTC`;
  } catch { return ''; }
}

function matches(s) {
  if (fCountry && s.country !== fCountry) return false;
  if (fFuel && !s.prices?.some(p => inFuel(p, fFuel))) return false;
  return true;
}

// ── Navigation: pick Google Maps / Waze / Apple Maps / HERE / any Android app ──
const IS_IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IS_ANDROID = /Android/i.test(navigator.userAgent);
const NAV_APPS = [
  { id:'google', name:'Google Maps', col:'#4285F4', ltr:'G', show:() => true,
    url:(la, lo) => `https://www.google.com/maps/dir/?api=1&destination=${la},${lo}&travelmode=driving` },
  { id:'waze',   name:'Waze',        col:'#05C8F7', ltr:'W', show:() => true,
    url:(la, lo) => `https://waze.com/ul?ll=${la},${lo}&navigate=yes` },
  { id:'apple',  name:'Apple Maps',  col:'#1C1C1E', ltr:'', show:() => IS_IOS || /Macintosh/i.test(navigator.userAgent),
    url:(la, lo) => `https://maps.apple.com/?daddr=${la},${lo}&dirflg=d` },
  { id:'here',   name:'HERE WeGo',   col:'#00AFAA', ltr:'H', show:() => true,
    url:(la, lo) => `https://share.here.com/r/mylocation/${la},${lo}?m=d` },
  { id:'geo',    name:'', col:'#6B7280', ltr:'⋯', show:() => IS_ANDROID,
    url:(la, lo, nm) => `geo:${la},${lo}?q=${la},${lo}(${encodeURIComponent(nm || 'Fuel station')})` },
];
const navName = a => a.id === 'geo' ? t('navOther') : a.name;
let navPref = store.get('efp_nav', 'ask');
let _navSt = null;
function openNavApp(a, st) {
  trackD('nav_go', a.id === 'geo' ? 'other' : a.id);
  const url = a.url(st.lat, st.lon, st.name || st.brand);
  if (a.id === 'geo') location.href = url; else window.open(url, '_blank', 'noopener');
}
function doNav(id) { navTo(findStation(id)); }
function navTo(st) {                                     // st = { lat, lon, name, address?, city? }: a pump or a charging post
  if (!st || !st.lat || !st.lon) return;
  const pref = NAV_APPS.find(x => x.id === navPref && x.show());
  if (pref) { openNavApp(pref, st); return; }
  _navSt = st;
  document.getElementById('nav-sub').textContent = [st.name || st.brand, st.address, st.city].filter(Boolean).join(' · ');
  const apps = NAV_APPS.filter(x => x.show());
  document.getElementById('nav-list').innerHTML = apps.map(a =>
    `<button class="nav-row" data-on-click="pickNav('${a.id}')"><span class="nav-ico" style="background:${a.col}">${a.id === 'apple' ? '' : a.ltr}</span>${esc(navName(a))}</button>`).join('') +
    `<button class="nav-row" data-on-click="copyAddr()"><span class="nav-ico" style="background:#9AA1AC">⧉</span>${t('navCopy')}</button>`;
  document.getElementById('nav-rem').checked = false;
  document.getElementById('nav-overlay').classList.add('on');
  buzz(8);
}
function closeNav() { document.getElementById('nav-overlay').classList.remove('on'); }
function pickNav(id) {
  const a = NAV_APPS.find(x => x.id === id);
  if (document.getElementById('nav-rem').checked) setNavPref(id);
  closeNav();
  if (a && _navSt) openNavApp(a, _navSt);
}
async function copyAddr() {
  const st = _navSt; if (!st) return;
  const txt = [st.name || st.brand, st.address, st.city].filter(Boolean).join(', ') + `\n${st.lat},${st.lon}`;
  closeNav();
  try { await navigator.clipboard.writeText(txt); toast(t('navCopied')); } catch (_) { toast(txt); }
}
function setNavPref(v) { navPref = v; store.set('efp_nav', v); fillNavPref(); }
function fillNavPref() {
  const sel = document.getElementById('navPref'); if (!sel) return;
  sel.innerHTML = `<option value="ask">${t('navAsk')}</option>` + NAV_APPS.filter(a => a.show() && a.id !== 'geo').map(a => `<option value="${a.id}">${a.name}</option>`).join('');
  sel.value = NAV_APPS.some(a => a.id === navPref && a.show() && a.id !== 'geo') ? navPref : 'ask';
}

// ════════════════════════════════════════════════════
// Markers — viewport renderer
// ════════════════════════════════════════════════════
// Only what is on screen is ever a Leaflet object. The ~120 000 stations stay plain data; on every
// pan/zoom we grid-cluster the stations inside the (padded) viewport and draw a few hundred markers.
// (The old approach kept one marker per station — 120k DOM-less-but-heavy objects, ~360 MB, and every
// filter change rebuilt all of them. That is what froze iPhones.)
// Price colour: where this station's headline price falls within ITS OWN country's distribution
// (quintiles of per-station cheapest price for the same fuel). Countries differ too much in level
// and currency for a global scale, so this answers "is this cheap for here?".
// 5 quintiles drawn with the 4 Nordic Paper bands (cheapest 40 % share the green band). RAMP = fill (cluster discs, legend), RAMP_U = strong colour (dots, underlines)
const RAMP   = ['var(--b-g)','var(--b-g)','var(--b-y)','var(--b-o)','var(--b-r)'];
const RAMP_U = ['var(--bu-g)','var(--bu-g)','var(--bu-y)','var(--bu-o)','var(--bu-r)'];
const _qCache = {};
function quintiles(cc, key) {
  const k = cc + '|' + key;
  if (k in _qCache) return _qCache[k];
  const v = [];
  for (const s of (data[cc] || [])) { const p = minOfTrusted(s, key); if (p) v.push(p.price); }
  let q = null;
  if (v.length >= 25) { v.sort((a,b) => a-b); q = [.2,.4,.6,.8].map(f => v[Math.floor(f * v.length)]); }
  return (_qCache[k] = q);
}
function fuelKeyOf(p) { return isP95(p) ? 'P95' : isP98(p) ? 'P98' : p.fuel_type; }
function qIndex(s, cp) {
  if (!cp) return null;
  const q = quintiles(s.country, fuelKeyOf(cp));
  return q ? q.filter(x => cp.price > x).length : null;
}
function markerCol(s, cp) {
  if (!cp) return '#334155';
  if (colorBy === 'price') {
    const i = qIndex(s, cp);
    if (i != null) return RAMP_U[i];
  }
  return GRADE_COL[gradeOf(s)] || '#f59e0b';
}

// Station → normalised web-mercator (0..1), once, when its country loads
function prepStations(arr) {
  for (const s of arr) {
    if (!s.lat || !s.lon) continue;
    s._x = (s.lon + 180) / 360;
    const sn = Math.sin(s.lat * Math.PI / 180);
    s._y = 0.5 - Math.log((1 + sn) / (1 - sn)) / (4 * Math.PI);
  }
}
let _qVer = 0, _sig = '';
const _cv = {};                              // country → data version. A country finishing its download only invalidates ITS stations (a global counter recoloured all 120k on every load)
// headline price / colour / price-level of a station, cached until the filter, colour mode or its country's data changes
function lvl(s) {
  const cv = _cv[s.country] | 0;
  if (s._ck !== _sig || s._cv !== cv) {
    const cp = cheapest(s);
    s._cp = cp;
    const susA = !!cp && suspectLow(s.country, cp); s._sus = susA;
    const sus = susA && colorBy === 'price';     // an unverified price must not look "cheap": neutral grey, not part of the cluster tint
    s._qi = cp && !sus && colorBy === 'price' ? qIndex(s, cp) : null;
    s._col = sus ? '#94A3B8' : markerCol(s, cp);
    s._ck = _sig; s._cv = cv;
  }
  return s;
}

const viewLayer = L.layerGroup().addTo(map);
let shown = new Map();                       // key → L.marker currently on the map
let _peekBest = null, _bestEl = null;        // cheapest trusted price in the exact viewport (peek card + inverted tag)
const CELL_PX = 56, CELL_PX_NEAR = 26, NOCLUSTER_ZOOM = 16, MAX_SHOWN = 700;

function mkMarker(s) {
  const cp = s._cp, col = s._col;
  const sz = cp ? 12 : 7, op = cp ? 1 : 0.45;
  // The price tag is part of the icon itself (shown from zoom 13 by CSS, thinned out by declutter()): paper tag, ink border, number, band underline.
  // Unverified prices keep a dashed, struck-through tag. The cheapest in view gets .best (inverted) from renderMarkers.
  let lbl = '';
  if (cp) {
    const fl = fFuel ? '' : `<em>${isP95(cp) ? '95' : isP98(cp) ? '98' : cp.fuel_type === 'DIESEL' ? 'D' : esc(cp.fuel_type)}</em>`;
    lbl = `<span class="lbl${s._sus ? ' unv' : ''}"><span>${fl}<b>${cNum(cp.price, cp.currency)}</b>${tagU(cp.currency)}</span><i style="--ub:${col}"></i></span>`;
  }
  // 30 px transparent hit box around the (7–12 px) dot so it can be tapped with a thumb; the dot stays centred on the anchor
  const icon = L.divIcon({
    className:'',
    html:`<div class="mk"><div class="dot" style="width:${sz}px;height:${sz}px;background:${col};opacity:${op}"></div>${lbl}</div>`,
    iconSize:[30,30], iconAnchor:[15,15],
  });
  const m = L.marker([s.lat, s.lon], { icon, riseOnHover:false });
  m.on('click', () => selectStation(s.id, true));
  return m;
}

// tint = median price level (0 cheap … 4 dear, per-country quintiles) of the priced stations inside; untinted when too few are priced
function clusterTint(c) {
  const tot = c.h[0] + c.h[1] + c.h[2] + c.h[3] + c.h[4];
  if (colorBy === 'price' && tot >= 3 && tot >= c.n * 0.3) {
    let acc = 0, i = 0;
    for (; i < 5; i++) { acc += c.h[i]; if (acc >= tot / 2) break; }
    return ` style="--cc:${RAMP[i]}"`;
  }
  return '';
}
function mkClusterMarker(c, tint) {
  const n = c.n;
  const sz = n < 50 ? 'small' : n < 200 ? 'medium' : 'large';
  const m = L.marker([c.lat / n, c.lon / n], {
    icon: L.divIcon({ html:`<div${tint}>${fmtCount(n)}</div>`, className:`marker-cluster marker-cluster-${sz}`, iconSize:[40,40] }),
    keyboard:false,
  });
  const lat0 = c.minLat, lat1 = c.maxLat, lon0 = c.minLon, lon1 = c.maxLon;
  m.on('click', () => {
    if (lat1 - lat0 < 1e-5 && lon1 - lon0 < 1e-5) map.setView(m.getLatLng(), Math.min(map.getZoom() + 3, 17));
    else map.fitBounds([[lat0, lon0], [lat1, lon1]], { padding:[48, 48], maxZoom:17 });
  });
  return m;
}

// Zoomed out, only the country in the middle is downloaded (a phone must not fetch 8 MB to show a continent), so the rest
// of Europe used to look EMPTY. Countries that are not loaded yet are drawn as one bubble each (flag, station count, typical
// 95 price from meta.json); tapping one zooms in and loads it. Greedy, biggest first, so bubbles never pile up.
const bubbleLayer = L.layerGroup().addTo(map);
let bubbleKey = '';
function renderBubbles() {
  const z = map.getZoom();
  if (z >= BUBBLE_ZOOM || fCountry || !metaCountries.length) { if (bubbleKey) { bubbleLayer.clearLayers(); bubbleKey = ''; } return; }
  const b = map.getBounds().pad(0.15);
  const items = metaCountries.filter(c => !loaded.has(c.country) && CPT[c.country] && c.station_count > 0 && b.contains(CPT[c.country]))
    .sort((a, c) => c.station_count - a.station_count);
  const placed = [], keep = [];
  for (const c of items) {
    const p = map.latLngToContainerPoint(CPT[c.country]);
    if (placed.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 62)) { placed.push(p); keep.push(c); }
  }
  const key = z + '|' + curMode + cardPct + homeCur() + lang + '|' + keep.map(c => c.country + c.station_count).join(',');
  if (key === bubbleKey) return;
  bubbleKey = key; bubbleLayer.clearLayers();
  for (const c of keep) {
    const med = c.stats_eur?.p95?.median, cur = c.currency || 'EUR', r0 = rateOf(cur);
    // country average in the same currency as the tags; the other currency small underneath (euro countries: just the euro figure)
    let avg = '', two = '';
    if (med && cur !== 'EUR' && r0) {
      const loc = med * r0, a = `${loc.toFixed(3)} ${curLbl(cur)}`, e = `€${cEur(loc, cur).toFixed(3)}`;
      avg = curMode === 'eur' ? `<small>${p3(e)}</small><small class="al">${p3(a)}</small>` : `<small>${p3(a)}</small><small class="al">${p3(e)}</small>`; two = ' two';
    } else if (med) avg = `<small>${p3('€' + med.toFixed(3))}</small>`;
    const m = L.marker(CPT[c.country], {
      icon: L.divIcon({ className:'', html:`<div class="cty-b${two}" title="${esc(CNAMES[c.country] || c.country)}">${FLAGS[c.country] || ''}<b>${fmtCount(c.station_count)}</b>${avg}</div>`, iconSize:[66, 66], iconAnchor:[33, 33] }),
      keyboard:false,
    });
    const cc = c.country;
    // load it explicitly: big countries (NO, ES, SE, TR) fit at zoom 4 on a phone, where the viewport loader deliberately loads nothing
    m.on('click', () => { failedCC.delete(cc); loadCC(cc); if (CB[cc]) map.fitBounds(CB[cc], { padding:[24, 24] }); });
    bubbleLayer.addLayer(m);
  }
}

// Zoom tiers (v2.0): below REG_ZOOM one price tag per region cell (the cheapest TRUSTED price there), instead of cluster discs.
// Cells are computed once per country, cell size, fuel/colour signature and data version, so panning only walks the cells of the view.
const REG_ZOOM = 9;
const regSize = z => z <= 4 ? 3 : z === 5 ? 1.5 : z === 6 ? 1 : z === 7 ? 0.5 : 0.25;
const _reg = new Map();
// one fuel for every region tag: the active chip, else the car profile's fuel, else petrol 95
const regFuel = () => fFuel || ({ diesel:'DIESEL', petrol:'P95', hev:'P95', phev:'P95', ev:'P95' })[(store.get('efp_car', {}) || {}).type] || 'P95';
function regCells(cc, size) {
  const rf = regFuel(), cv = _cv[cc] | 0, k = cc + '|' + size + '|' + _sig + '|' + rf + '|' + cv;
  let g = _reg.get(k); if (g) return g;
  for (const [kk, v] of _reg) if (v.cc === cc && (v.sig !== _sig || v.cv !== cv)) _reg.delete(kk);
  g = new Map(); g.cc = cc; g.sig = _sig; g.cv = cv;
  for (const s of data[cc]) {
    if (!s.lat || !s.lon) continue;
    lvl(s);
    const cp = minOf(s, rf);
    if (!cp || suspectLow(s.country, cp)) continue;
    const key = (Math.floor(s.lat / size) + 1000) * 100000 + Math.floor(s.lon / size) + 1000;
    const c = g.get(key);
    const mo = memberOnly(s);   // a members-only shop may sit on the map but never represents its cell as "cheapest"
    if (!c) g.set(key, { s, cp, n:1, mo }); else { c.n++; if (c.mo ? !mo : (!mo && cp.price < c.cp.price)) { c.s = s; c.cp = cp; c.mo = false; } }
  }
  _reg.set(k, g);
  return g;
}
function mkRegMarker(c, col, size) {
  const s = c.s, cp = c.cp, ub = col || 'var(--line)';
  const m = L.marker([s.lat, s.lon], { icon: L.divIcon({ className:'', iconSize:[30, 30], iconAnchor:[15, 15],
    html:`<div class="mk reg"><div class="dot" style="width:8px;height:8px;background:${ub}"></div><span class="lbl"><span><em>${isP95(cp) ? '95' : isP98(cp) ? '98' : cp.fuel_type === 'DIESEL' ? 'D' : esc(cp.fuel_type)}</em><b>${cNum(cp.price, cp.currency)}</b>${tagU(cp.currency)}</span><i style="--ub:${ub}"></i></span></div>` }), riseOnHover:false });
  m.on('click', () => {
    const lat0 = Math.floor(s.lat / size) * size, lon0 = Math.floor(s.lon / size) * size, b = L.latLngBounds([lat0, lon0], [lat0 + size, lon0 + size]);
    map.setView(b.getCenter(), Math.min(Math.max(map.getBoundsZoom(b), map.getZoom() + 1), REG_ZOOM + 1));
  });
  return m;
}
// visible region cells with their band: EUR price (fx) ranked among the cells in view, so a tag is "cheap" relative to what is on screen
function regVisible(bd, z, pk, vb) {
  const size = regSize(z), out = [];
  for (const cc in data) {
    if (fCountry && cc !== fCountry) continue;
    const bb = CB[cc]; if (bb && !bd.intersects(bb)) continue;
    const r = fxRank(cc);
    for (const c of regCells(cc, size).values()) {
      const s = c.s; if (!bd.contains([s.lat, s.lon])) continue;
      out.push({ c, eur: r ? c.cp.price * r : null });
      if (!c.mo && vb.contains([s.lat, s.lon])) { const o = pk[c.cp.currency] || (pk[c.cp.currency] = { n:0, s:null, p:Infinity }); o.n += c.n; if (c.cp.price < o.p) { o.p = c.cp.price; o.s = s; o.cp = c.cp; } }
    }
  }
  const v = out.filter(x => x.eur != null).map(x => x.eur).sort((a, b) => a - b);
  const q = v.length >= 5 ? [.2, .4, .6, .8].map(f => v[Math.floor(f * v.length)]) : null;
  for (const x of out) x.col = x.eur == null || !q ? 'var(--line)' : RAMP_U[q.filter(t => x.eur > t).length];
  return { out, size };
}

function renderMarkers() {
  const _t0 = performance.now();
  _sig = fFuel + '|' + colorBy + '|' + curMode + cardPct + homeCur() + lang;
  renderBubbles();
  const z = map.getZoom();
  const vb = map.getBounds(), vn = vb.getNorth(), vs = vb.getSouth(), vw = vb.getWest(), ve = vb.getEast(), pk = {};   // pk: cheapest trusted price in the exact viewport, per currency
  const bd = vb.pad(0.3);
  const n = bd.getNorth(), so = bd.getSouth(), w = bd.getWest(), e = bd.getEast();
  const cell = z >= NOCLUSTER_ZOOM ? 0 : z >= CLUSTER_ZOOM ? CELL_PX_NEAR : CELL_PX;
  const world = 256 * Math.pow(2, z);
  const cells = new Map(), singles = [], muted = [], reg = z < REG_ZOOM;
  if (!reg) for (const cc in data) {
    if (fCountry && cc !== fCountry) continue;
    const bb = CB[cc]; if (bb && !bd.intersects(bb)) continue;
    for (const s of data[cc]) {
      const la = s.lat, lo = s.lon;
      if (!la || !lo || la > n || la < so || lo < w || lo > e) continue;
      if (fFuel && !s.prices?.some(p => inFuel(p, fFuel))) { if (z >= 12) muted.push(lvl(s)); continue; }   // no price for the chosen fuel: not ranked or clustered, but findable as a muted dot when zoomed in
      lvl(s);
      if (s._cp && !s._sus && !memberOnly(s) && la <= vn && la >= vs && lo >= vw && lo <= ve) { const o = pk[s._cp.currency] || (pk[s._cp.currency] = { n:0, s:null, p:Infinity }); o.n++; if (s._cp.price < o.p) { o.p = s._cp.price; o.s = s; } }
      if (!cell) { singles.push(s); continue; }
      const key = Math.floor(s._x * world / cell) * 10000000 + Math.floor(s._y * world / cell);
      let c = cells.get(key);
      if (!c) { c = { n:0, lat:0, lon:0, minLat:90, maxLat:-90, minLon:180, maxLon:-180, h:[0,0,0,0,0], first:s, key }; cells.set(key, c); }
      c.n++; c.lat += la; c.lon += lo;
      if (la < c.minLat) c.minLat = la; if (la > c.maxLat) c.maxLat = la;
      if (lo < c.minLon) c.minLon = lo; if (lo > c.maxLon) c.maxLon = lo;
      if (s._qi != null) c.h[s._qi]++;
    }
  }
  const want = new Map();
  const add = (key, make) => { const old = shown.get(key); want.set(key, old || make()); };
  const sk = s => 's|' + s.id + '|' + _sig + '|' + (_cv[s.country] | 0);   // a changed country version (fresh prices) must rebuild its markers
  const regKey = new Map();
  if (reg) {
    const { out, size } = regVisible(bd, z, pk, vb);
    for (const { c, col } of out) {
      const k = 'r|' + c.s.id + '|' + size + '|' + _sig + '|' + (_cv[c.s.country] | 0) + '|' + col + '|' + c.cp.price + '|' + regFuel();
      regKey.set(c.s.id, k); add(k, () => mkRegMarker(c, col, size));
    }
  } else if (cell) {
    for (const c of cells.values()) {
      if (c.n === 1) add(sk(c.first), () => mkMarker(c.first));
      else { const tint = clusterTint(c); add('c|' + c.key + '|' + c.n + '|' + tint, () => mkClusterMarker(c, tint)); }   // only built when it is new
    }
  } else {
    let list = singles;
    if (list.length > MAX_SHOWN) {                     // a stack of thousands only happens at absurd zoom-outs of dense areas; keep the nearest
      const c = map.getCenter();
      list = list.map(s => [(s.lat - c.lat) ** 2 + (s.lon - c.lng) ** 2, s]).sort((a, b) => a[0] - b[0]).slice(0, MAX_SHOWN).map(x => x[1]);
    }
    for (const s of list) add(sk(s), () => mkMarker(s));
  }
  if (!reg) for (const s of muted.slice(0, 400)) add(sk(s), () => mkMarker(s));
  for (const [k, m] of shown) if (!want.has(k)) viewLayer.removeLayer(m);
  for (const [k, m] of want) if (!shown.has(k)) viewLayer.addLayer(m);
  shown = want;
  const best = pickBest(pk);
  updPeek(best);
  if (_bestEl) { _bestEl.classList.remove('best'); _bestEl = null; }
  if (best) { const mk = (shown.get(sk(best.s)) || shown.get(regKey.get(best.s.id)))?.getElement?.()?.querySelector('.mk'); if (mk) { mk.classList.add('best'); _bestEl = mk; } }
  schedDeclutter();
  window._efpMs = Math.round(performance.now() - _t0);
}
let _rdT = null;
function schedRender(ms = 60) { clearTimeout(_rdT); _rdT = setTimeout(renderMarkers, ms); }
map.on('moveend zoomend', () => schedRender(30));

// Hide price labels that would overlap a label already shown (greedy, DOM order), so dense cities stay readable.
let _dcT = null;
function schedDeclutter() { clearTimeout(_dcT); _dcT = setTimeout(declutter, 180); }
function declutter() {
  const mc = map.getContainer();
  const els = mc.querySelectorAll(mc.classList.contains('hide-prices') ? '.mk.reg .lbl' : '.mk .lbl');
  els.forEach(e => e.classList.remove('off'));
  const rects = Array.from(els, e => e.getBoundingClientRect());
  // Map chrome (buttons, peek card, chips, tab bar) and the screen edge are obstacles too: a tag under a button or half cut off is noise.
  const kept = [...mc.ownerDocument.querySelectorAll('#rcol > *, #peek:not([hidden]), #chips, #tabbar, #brandbar')]
    .map(e => e.getBoundingClientRect()).filter(r => r.width && r.height);
  const mr = mc.getBoundingClientRect(), order = rects.map((_, i) => i);
  const bi =Array.prototype.findIndex.call(els, e => e.parentNode.classList.contains('best'));
  if (bi > 0) { order.splice(bi, 1); order.unshift(bi); }
  for (const i of order) {
    const r = rects[i];
    if (!r.width) continue;
    let hit = r.left < mr.left || r.right > mr.right || r.top < mr.top || r.bottom > mr.bottom;
    if (hit) { els[i].classList.add('off'); continue; }
    for (const k of kept) { if (r.left < k.right + 2 && r.right + 2 > k.left && r.top < k.bottom + 1 && r.bottom + 1 > k.top) { hit = true; break; } }
    if (hit) els[i].classList.add('off'); else kept.push(r);
  }
}

// ════════════════════════════════════════════════════
// Map chrome (v2.0): peek card, fuel chips, search field, start screen
// ════════════════════════════════════════════════════
const $id = id => document.getElementById(id);
// cheapest trusted price in the viewport, in the currency of the country under the map centre (else the currency with most priced stations)
// Members-only shops (Costco: the source writes "medlemskap krävs" into the brand) stay on the map and in the list but never win a "cheapest" headline: most drivers cannot use that price.
const memberOnly = s => /medlemskap|members?\s*only|membership|mitgliedschaft|abonnement requis/i.test(s.brand || s.name || '');
function pickBest(pk) {
  const cc = map.getZoom() >= 5 ? centerCountry() : null;
  const cur = cc && (metaOf[cc]?.currency || metaCountries.find(c => c.country === cc)?.currency);
  let o = cur ? pk[cur] : null;
  if (!o) for (const k in pk) if (!o || pk[k].n > o.n) o = pk[k];
  return o && o.s ? { s:o.s, p:o.cp || o.s._cp, n:o.n } : null;
}
// ONE peek card: "Cheapest in view" (hidden while a sheet is open or nothing is priced in view)
function updPeek(best) {
  _peekBest = best;
  const el = $id('peek'); if (!el) return;
  if (!best) { el.hidden = true; return; }
  const s = best.s, p = best.p, sy = cUn(p.currency);
  const km = myLat != null && s.lat ? dist(myLat, myLon, s.lat, s.lon) : null;
  $id('pk-n').textContent = [s.name || s.brand || '—', s.city, km != null && km < 500 ? fmtDist(km) : ''].filter(Boolean).join(' · ');
  $id('pk-v').innerHTML = cNum(p.price, p.currency);
  $id('pk-u').textContent = `${sy}${UNIT[p.unit] || '/L'} · ${fuelLabel(p)}`;
  $id('pk-p').style.setProperty('--pk-b', s._col || 'var(--line)');
  el.hidden = false;
}
function peekTap() { if (_peekBest) openStation(_peekBest.s, false); else cheapestInView(); }
function chipTap(el, val) { setFuel(null, fFuel === val ? '' : val); }
function toggleMore(open) {
  const m = $id('chips-more'); if (!m) return;
  const o = open === undefined ? m.hidden : open;
  m.hidden = !o; $id('chip-more')?.setAttribute('aria-expanded', String(!!o));
}
function openSearch() {
  toggleMore(false);
  $id('topbar').classList.add('s-on');
  goTab('search');
  setTimeout(() => $id('mobSearch')?.focus(), 60);
}
function closeSearch() {
  $id('topbar').classList.remove('s-on');
  try { document.activeElement?.blur(); } catch (_) {}
  if (activeTab === 'search') { if (DESK.matches) goTab('stations'); else closePanel(); }
}
function showFavs() { goTab('stations'); setListMode('saved'); }
// First visit: calm start screen over the map (remembered in localStorage; never blocks — Skip, Escape, or any button leaves it)
// On phones the start screen covers everything: keep keyboard focus and screen readers out of what is hidden behind it (desktop leaves the sidebar usable)
function startBehind(on) { document.querySelectorAll('#map-wrap, #tabbar, #brandbar, .panel').forEach(e => { if (on && !DESK.matches) e.setAttribute('inert', ''); else e.removeAttribute('inert'); }); }
function showStart() { const el = $id('start'); if (!el) return; el.hidden = false; startBehind(true); try { localStorage.setItem('efp_start_seen', '1'); } catch (_) {} }
function closeStart() { const el = $id('start'); if (el) el.hidden = true; startBehind(false); }
function startSearch() {
  const q = $id('startQ').value.trim(); closeStart();
  openSearch();
  if (q) { $id('mobSearch').value = q; runSearch(true); }
}
function startGo(k) {
  closeStart();
  if (k === 'nearby') goNearby();
  else if (k === 'route') goTab('route');
  else showFavs();
}
map.on('click', () => toggleMore(false));

// Open a station's details at its position (independent of whether its marker is currently drawn).
// Desktop: a map popup. Phones/tablets: a bottom sheet — a popup did not fit a 573 px-tall iPhone screen (the zoom buttons, country
// badge and Near Me button covered its name, close button and Go button), and a sheet keeps Go / ♥ / share always reachable.
function openStation(s, zoomTo) {
  if (!s || !s.lat) return;
  const ll = [s.lat, s.lon];
  if (DESK.matches) {
    if (zoomTo && map.getZoom() < 14) map.setView(ll, 14);
    L.popup({ maxWidth:290, offset:[0, -6], autoPanPadding:[12, 70] }).setLatLng(ll).setContent(mkPopup(s)).openOn(map);
    return;
  }
  openStationSheet(s, zoomTo);
}

// Desktop: the station popup can be dragged by its title row (it often covers the pin it belongs to). The CSS `translate` property is used on purpose:
// Leaflet moves the popup with `transform`, so the two never fight; the arrow towards the pin is hidden once the card has been moved away.
Object.assign(I18N.en, { popMove:'Drag to move' }); Object.assign(I18N.sv, { popMove:'Dra för att flytta' }); Object.assign(I18N.de, { popMove:'Zum Verschieben ziehen' });
Object.assign(I18N.fr, { popMove:'Glisser pour déplacer' }); Object.assign(I18N.es, { popMove:'Arrastra para mover' });
map.on('popupopen', e => {
  const c = DESK.matches && e.popup.getElement && e.popup.getElement(), zone = c && c.querySelector('.pop > :first-child'); if (!zone) return;
  let x = 0, y = 0, sx = 0, sy = 0, ox = 0, oy = 0, drag = false;
  zone.style.cursor = 'grab'; zone.style.touchAction = 'none'; zone.title = t('popMove');
  zone.addEventListener('pointerdown', ev => {
    if (ev.button || ev.target.closest('button, a, input, select, textarea, summary')) return;
    drag = true; sx = ev.clientX; sy = ev.clientY; ox = x; oy = y; zone.setPointerCapture(ev.pointerId); zone.style.cursor = 'grabbing'; ev.preventDefault();
  });
  zone.addEventListener('pointermove', ev => {
    if (!drag) return;
    x = ox + ev.clientX - sx; y = oy + ev.clientY - sy; c.style.translate = x + 'px ' + y + 'px';
    const r = c.querySelector('.leaflet-popup-content-wrapper').getBoundingClientRect(), dx = Math.max(8 - r.left, Math.min(0, innerWidth - 8 - r.right)), dy = Math.max(8 - r.top, Math.min(0, innerHeight - 8 - r.bottom));
    if (dx || dy) { x += dx; y += dy; c.style.translate = x + 'px ' + y + 'px'; }                // never drag it out of the window
    const tip = c.querySelector('.leaflet-popup-tip-container'); if (tip && (Math.abs(x) > 12 || Math.abs(y) > 12)) tip.style.display = 'none';
  });
  const end = () => { drag = false; zone.style.cursor = 'grab'; };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
});

let stId = null, stPrev = null, selRing = null;
function setSelRing(s) {
  clearSelRing();
  selRing = L.marker([s.lat, s.lon], { icon:L.divIcon({ className:'', html:'<div class="sel-ring"></div>', iconSize:[0, 0] }), interactive:false, keyboard:false, zIndexOffset:800 }).addTo(map);
}
function clearSelRing() { if (selRing) { map.removeLayer(selRing); selRing = null; } }
function clearStationUi() { stId = null; clearSelRing(); }

function openStationSheet(s, zoomTo, custom) {   // custom = { head, body } html for something that is not a pump (a charging post)
  const p = document.getElementById('p-station'); if (!p) return;
  track(custom ? 'charger_opened' : 'station_opened');
  stId = custom ? null : s.id; selId = custom ? null : s.id;
  document.getElementById('st-head').innerHTML = custom ? custom.head : stHead(s);
  const body = document.getElementById('st-body');
  body.innerHTML = `<div class="pop">${custom ? custom.body : stBody(s)}</div>`; body.scrollTop = 0;
  // remember the sheet that was open underneath (list / near me / search at some height) so ✕ brings it back untouched
  if (curPanel && curPanel.id !== 'p-station') stPrev = { panel:curPanel, state:sheetState };
  Object.values(PANEL_MAP).forEach(pid => { if (pid !== 'p-station') document.getElementById(pid)?.classList.remove('open'); });
  p.classList.add('open'); document.body.classList.add('sheet'); curPanel = p; histPush();
  setSheet('half');
  setSelRing(s);
  // one move only: a zoom animation and a separate reveal-pan fight each other (the pump ended up hidden behind the sheet)
  if (zoomTo && map.getZoom() < 14) viewAbove([s.lat, s.lon], 14, p, 'half'); else revealAbove([s.lat, s.lon], p, 'half');
  try { document.getElementById('st-name')?.focus({ preventScroll:true }); } catch (_) {}
}
// ✕ returns to the sheet underneath (if any); a tap on the empty map (toMap) just dismisses everything
function closeStation(toMap) {
  const prev = toMap ? null : stPrev; stPrev = null;
  document.getElementById('p-station')?.classList.remove('open');
  clearStationUi();
  if (prev && prev.panel) { prev.panel.classList.add('open'); curPanel = prev.panel; document.body.classList.add('sheet'); setSheet(prev.state); }
  else closePanel();
}
// The free map area above a sheet: from just under the chip row down to a little above the sheet's top edge
function freeBand(sheetEl, state) {
  const size = map.getSize(), tb = document.getElementById('tabbar').offsetHeight;
  const top = size.y - tb - (sheetEl.offsetHeight - sheetOffset(sheetEl, state));
  const y0 = 104;
  return { size, y0, y1: Math.max(y0 + 40, top - 24) };
}
// pan the map just enough that the selected pump sits in that band
function revealAbove(ll, sheetEl, state) {
  const { size, y0, y1 } = freeBand(sheetEl, state);
  const pt = map.latLngToContainerPoint(ll);
  const ty = (pt.y < y0 || pt.y > y1) ? (y0 + y1) / 2 : pt.y, tx = Math.min(Math.max(pt.x, 30), size.x - 30);
  if (Math.abs(tx - pt.x) > 1 || Math.abs(ty - pt.y) > 1) map.panBy([pt.x - tx, pt.y - ty], { animate:true, duration:0.3 });
}
// zoom to z AND offset the view in one move, so the pump lands in the middle of the band above the sheet
function viewAbove(ll, z, sheetEl, state) {
  const { size, y0, y1 } = freeBand(sheetEl, state);
  const px = map.project(ll, z); px.y -= (y0 + y1) / 2 - size.y / 2;
  map.setView(map.unproject(px, z), z);
}

// ════════════════════════════════════════════════════
// Popup
// ════════════════════════════════════════════════════
// What a station's details contain — identical in the desktop popup and the phone sheet. FIXED ORDER:
// header (stHead) · price rows · vehicle strip · action row (report / share / save / go) · other options nearby · facilities · cost + provenance
function noonStHtml(s) {   // DE/AT only (RT_NOON); wording from docs/NOON_RULE: no cent figures, "usually"
  if (!s.prices?.length) return '';
  const n = rtNoonClock(s.country, Date.now()); if (!n) return '';
  const h = Math.floor(n.min / 60), tm = h ? `${h} h ${n.min % 60} min` : `${n.min} min`;
  return `<div class="pv-r noon-note">${esc(t(n.before ? 'noonIn' : 'noonPast', { t: tm }))}</div>`;
}
function stBody(s) {
  const fk = fFuel || (cheapest(s) ? fuelKeyOf(cheapest(s)) : '');
  const missing = fFuel && (s.prices || []).length && !(s.prices || []).some(p => inFuel(p, fFuel));
  const rows = (s.prices||[]).map(p => {
    const sp = sheetPrice(p.price, p.currency);
    const e10 = p.fuel_type === 'E10' ? ` <span title="E10" style="font-size:0.62rem;opacity:.75">${t('e10ok')}</span>` : '';
    const np = p.plausible === false;
    const sus = np ? '' : suspectMsg(s.country, p);       // not flagged by the pipeline, but the data contradicts it: shown, marked, never ranked first
    return `<tr class="${np ? 'np' : ''}"><td class="ft">${np ? ico('warn', 'sm') + ' ' : ''}${fuelLabel(p)}${e10}</td><td class="pr">${p3(sp.n)}</td><td class="un">${esc(sp.u)}${UNIT[p.unit]||''}${sp.alt ? `<small>${p3(esc(sp.alt))}${UNIT[p.unit]||''}</small>` : ''}</td></tr>`
      + (np ? `<tr class="np"><td class="pv npnote" colspan="3"><b>${npHead(p)}</b> — ${npWhy(p)}. ${t('npExcluded')}</td></tr>`
            : (sus ? `<tr><td class="pv" colspan="3"><span class="sus-note">${ico('warn', 'sm')} ${sus}</span></td></tr>` : ''));
  }).join('') + (missing ? `<tr><td class="ft">${fFuel === 'P95' ? '95' : fFuel === 'P98' ? '98' : esc(fFuel)}</td><td colspan="2" style="text-align:right"><span class="nobadge">${t('noPriceRep')}</span></td></tr>` : '');
  const noP   = !s.prices?.length ? `<div style="margin:4px 0"><span class="nobadge">${t('noPriceRep')}</span></div>` : '';
  const src = (s.prices || []).filter(p => p.plausible !== false).map(p => { const pv = provHtml(p); return pv ? `<div class="pv-r"><b>${fuelLabel(p)}</b> ${pv}</div>` : ''; }).join('');
  return `${actRow(s)}<table class="pop-tbl">${rows}</table>${noP}${noonStHtml(s)}${no95Html(s)}
    ${nearOpts(s, fk)}
    <details class="st-more"><summary>${t('stMore')}<small>${t('stMoreS')}</small></summary>
    ${fillHtml(car.type === 'phev' ? minOf(s, 'P95') : cheapest(s) || minOf(s, 'P95') || minOf(s, 'DIESEL'))}
    ${vehStrip(s)}
    ${facHtml(s)}
    <div class="worth" id="worth-${esc(s.id)}">${worthHtml(s, fFuel || _worthKey || (fk || 'P95'))}</div>
    ${src}${fxFootHtml(s)}
    ${ageHtml(s)}</details>`;
}
function fxFootHtml(s) { const f = fxFoot(metaOf[s.country]?.currency || (s.prices || []).find(p => p.currency)?.currency); return f ? `<div class="fx-foot">${esc(f)}</div>` : ''; }

// vehicle strip: what the headline fuel costs for the profile in My car, or a quiet link to set one up
function vehStrip(s) {
  if (!CAR_FUEL[car.type]) return `<div class="veh-strip"><button type="button" data-on-click="goTab('car')">${t('vehSet')}</button></div>`;
  const p = minOf(s, CAR_FUEL[car.type]);
  if (!p || (p.unit && p.unit !== 'L')) return `<div class="veh-strip">${esc(t('vehNoPrice'))}</div>`;
  const L = [];
  if (car.cons) L.push(t('vehFuel', { v: '<b>' + money(car.cons * p.price, p.currency) + '</b>' }));
  if (isEl(car.type) && car.batt && car.range && car.elec) {
    const eC = car.elecCur || homeDefaultCur(), a = rateOf(eC), b = rateOf(p.currency), price = eC === p.currency ? car.elec : (a > 0 && b > 0 ? car.elec / a * b : null);   // your price is in your currency; the station may be in another
    if (price != null) L.push(t('vehElec', { v: '<b>' + money(carKwh100(100 / (car.eff || 90)) * price, p.currency) + '</b>' }));
  }
  if (!L.length) L.push(`<button type="button" data-on-click="goTab('car')">${t('vehMore')}</button>`);
  return `<div class="veh-strip">${L.join('<br>')}</div>`;
}

// action row: share · save · go
function actRow(s) {
  const id = escId(s.id);
  return `<div class="acts4">
    <button type="button" data-on-click="shareStation('${id}')">${ico('share')}<span>${t('share')}</span></button>
    <button type="button" class="fav-btn${favs[s.id] ? ' on' : ''}" aria-pressed="${!!favs[s.id]}" data-fav="${esc(s.id)}" data-on-click="toggleFav('${id}')">${ico('star')}<span>${t('saved')}</span></button>
    ${(s.lat && s.lon) ? `<button type="button" class="go" data-on-click="doNav('${id}')">${ico('go')}<span>${t('go')}</span></button>` : '<span></span>'}
  </div>`;
}
// other options nearby: the 3 nearest stations (<= 15 km) with a trusted price for this fuel, shown as a price difference
function nearOpts(s, key) {
  if (!s.lat || !s.lon || !key) return '';
  const base = minOfTrusted(s, key), dLat = NEARBY_RADIUS_KM / 111, dLon = dLat / Math.max(0.2, Math.cos(s.lat * Math.PI / 180));
  const c = [];
  for (const o of (data[s.country] || [])) {
    if (o.id === s.id || !o.lat || Math.abs(o.lat - s.lat) > dLat || Math.abs(o.lon - s.lon) > dLon) continue;
    const q = minOfTrusted(o, key); if (!q) continue;
    const km = dist(s.lat, s.lon, o.lat, o.lon);
    if (km <= NEARBY_RADIUS_KM) c.push({ o, q, km });
  }
  if (!c.length) return '';
  c.sort((a, b) => a.km - b.km);
  const rows = c.slice(0, 3).map(({ o, q, km }) => {
    let d = '', cls = '';
    if (base && base.currency === q.currency) {
      const df = q.price - base.price;
      if (Math.abs(df) < 0.0005) d = t('nbSame'); else { d = (df < 0 ? '-' : '+') + cTxtH(Math.abs(df), q.currency); cls = df < 0 ? ' less' : ''; }
    } else d = cTxtH(q.price, q.currency);
    return `<button type="button" class="nb-row" data-on-click="openStation(findStation('${escId(o.id)}'), false)"><span>${esc(o.brand || o.name || '—')} · ${fmtDist(km)}</span><span class="d${cls}">${d}</span></button>`;
  }).join('');
  return `<div class="nb-h">${t('nbTitle')}</div>${rows}`;
}

// nearby facilities: loaded ON TAP ONLY, from OpenStreetMap Overpass, around the STATION (the user's position is never sent)
const _fac = new Map();
const ATTR_OSM = '<div class="at">&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors</div>';
function facHtml(s) {
  if (!s.lat || !s.lon) return '';
  return `<button type="button" class="fac-b" aria-expanded="false" data-on-click="toggleFac(this,'${escId(s.id)}')"><span>${t('facTitle')}</span>${ico('chev-d', 'sm')}</button><div class="fac-body" hidden></div>`;
}
function toggleFac(btn, id) {
  const body = btn.nextElementSibling, open = body.hidden;
  body.hidden = !open; btn.setAttribute('aria-expanded', String(open));
  if (open && !body.dataset.done && !body.dataset.busy) loadFac(findStation(id), body);
}
const FAC_MAX = 40;      // stations kept: one storage key, the oldest dropped first, so it can never crowd out the user's settings
const facCache = () => { try { const c = JSON.parse(localStorage.getItem('efp_fac') || '{}'); return c && typeof c === 'object' ? c : {}; } catch (_) { return {}; } };
function facCacheSet(id, items) {
  try {
    const c = facCache(); c[id] = { t: Date.now(), i: items };
    const keep = Object.entries(c).sort((a, b) => b[1].t - a[1].t).slice(0, FAC_MAX);
    localStorage.setItem('efp_fac', JSON.stringify(Object.fromEntries(keep)));
  } catch (_) {}
}
try { Object.keys(localStorage).filter(k => k.startsWith('efp_fac_')).forEach(k => localStorage.removeItem(k)); } catch (_) {}   // per-station keys of the first version
const FAC_TTL = 7 * 864e5;   // facilities hardly change: a good answer is kept a week on this device (nothing about the user is stored, only the station id and what was found around it)
const FAC_G = [['food', ['cafe', 'restaurant', 'fast_food']], ['shops', ['convenience', 'supermarket', 'kiosk']], ['toilets', ['toilets']]];
const FAC_MIRRORS = ['https://overpass.openstreetmap.fr/api/interpreter', 'https://overpass-api.de/api/interpreter'];   // the Worker no longer asks Overpass (the mirrors refuse its address); the two others answered HTML error pages with status 200
async function loadFac(s, body) {
  if (!s) return;
  track('facilities_opened');
  if (!_fac.has(s.id)) { const c = facCache()[s.id]; if (c && Date.now() - c.t < FAC_TTL && Array.isArray(c.i)) _fac.set(s.id, c.i); }
  if (!_fac.has(s.id)) {
    body.innerHTML = `<p class="empty">${esc(t('loadingEllipsis'))}</p>`; body.dataset.busy = '1';
    const t0 = Date.now();
    try {
      const q = `[out:json][timeout:6];(nwr(around:200,${s.lat},${s.lon})[amenity~"^(cafe|restaurant|fast_food|toilets)$"];nwr(around:200,${s.lat},${s.lon})[shop~"^(convenience|supermarket|kiosk)$"];);out center tags 60;`;
      // The browser asks the public mirrors itself (they refuse the Worker's address). A mirror's HTML error page arrives with status 200, so the body must parse as JSON with an elements list, else the next mirror is tried. Needs the mirrors in connect-src (meta CSP and the Cloudflare header).
      let j = null;
      for (const m of FAC_MIRRORS) {
        try {
          const r = await fetch(`${m}?data=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(8000) });
          const x = r.ok ? await r.json() : null;
          if (x && Array.isArray(x.elements) && !x.remark) { j = x; break; }
        } catch (_) {}
      }
      if (!j) throw new Error('overpass');
      _fac.set(s.id, (j.elements || []).map(e => {
        const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon, tg = e.tags || {};
        return la == null ? null : { n: tg.name || '', k: tg.amenity || tg.shop, d: dist(s.lat, s.lon, la, lo) };
      }).filter(Boolean).sort((a, b) => a.d - b.d));
      facCacheSet(s.id, _fac.get(s.id));
    } catch (_) { body.innerHTML = `<p class="empty">${esc(t('facErr'))}</p><button type="button" class="st-go" style="width:100%" data-on-click="loadFac(findStation('${escId(s.id)}'), this.parentNode)">${esc(t('facRetry'))}</button>${ATTR_OSM}`; return; }
    finally { delete body.dataset.busy; }
  }
  const items = _fac.get(s.id);
  const h = FAC_G.map(([g, ks]) => {
    const l = items.filter(x => ks.includes(x.k)).slice(0, 6);
    return l.length ? `<h4>${t('fac_' + g)}</h4>` + l.map(x => `<div class="r"><span>${esc(x.n || t('fk_' + x.k))}</span><span>${Math.round(x.d * 100) * 10} m</span></div>`).join('') : '';
  }).join('');
  body.dataset.done = '1';
  body.innerHTML = (h || `<p class="empty">${esc(t('facNone'))}</p>`) + ATTR_OSM;
}

// Two-question survey card (answers are counted anonymously by worker/route; asked from the 3rd visit, once, "not now" waits 30 days)
const POLL_Q = { use: ['cheapest', 'route', 'ev', 'compare', 'other'], next: ['alerts', 'countries', 'ev', 'route', 'speed'] };
function pollRender() {
  const el = document.getElementById('poll-card'); if (!el) return;
  const st = store.get('efp_poll', {}) || {};
  const q = !st.use ? 'use' : !st.next ? 'next' : null;
  if (!q || !TRACK_ON() || (st.snooze && Date.now() < st.snooze)) { fbRender(el); return; }
  el.innerHTML = `<b>${esc(t('poll_' + q))}</b><div class="po">${POLL_Q[q].map(a => `<button type="button" data-on-click="pollAns('${q}','${a}')">${esc(t('poll_' + q + '_' + a))}</button>`).join('')}</div><button type="button" class="px" data-on-click="pollSnooze()">${esc(t('poll_later'))}</button>`;
  el.hidden = false;
}
// Follow card: from the 2nd visit, when no survey question is showing. "Not now" waits 30 days, a tap on the button is the end of it.
const FB_PAGE = 'https://www.facebook.com/eurofuelprices';
function fbRender(el) {
  const st = store.get('efp_fb', {}) || {};
  if (st.done || (st.snooze && Date.now() < st.snooze) || (store.get('efp_visits', 0) | 0) < 2) { el.hidden = true; return; }
  el.innerHTML = `<b>${esc(t('fb_h'))}</b>${esc(t('fb_sub'))}<div class="po"><a class="fbgo" href="${FB_PAGE}" target="_blank" rel="noopener" data-on-click="fbClick()">${esc(t('fb_btn'))}</a></div><button type="button" class="px" data-on-click="fbSnooze()">${esc(t('fb_later'))}</button>`;
  el.hidden = false; track('fb_follow_shown');
}
function fbClick() { store.set('efp_fb', { done: 1 }); track('fb_follow_click'); const el = document.getElementById('poll-card'); if (el) setTimeout(() => { el.hidden = true; }, 400); }
function fbSnooze() { store.set('efp_fb', { snooze: Date.now() + 30 * 864e5 }); const el = document.getElementById('poll-card'); if (el) el.hidden = true; }
function pollAns(q, a) {
  const st = store.get('efp_poll', {}) || {}; st[q] = a; store.set('efp_poll', st);
  try { navigator.sendBeacon && navigator.sendBeacon('/api/poll?q=' + q + '&a=' + a); } catch (_) {}
  if (q === 'next') { const el = document.getElementById('poll-card'); if (el) { el.innerHTML = `<b>${esc(t('poll_thanks'))}</b>`; el.hidden = false; setTimeout(() => { el.hidden = true; }, 3500); } } else pollRender();
}
function pollSnooze() { const st = store.get('efp_poll', {}) || {}; st.snooze = Date.now() + 30 * 864e5; store.set('efp_poll', st); pollRender(); }
(function pollInit() {
  try { if (!sessionStorage.getItem('efp_vis')) { sessionStorage.setItem('efp_vis', '1'); store.set('efp_visits', (store.get('efp_visits', 0) | 0) + 1); track('visit'); if (/(^|\.)(facebook\.com|fb\.me|fb\.com)$/.test((document.referrer.match(/^https?:\/\/([^\/]+)/) || [])[1] || '')) track('visit_fb'); } } catch (_) {}
  if ((store.get('efp_visits', 0) | 0) >= 2) setTimeout(pollRender, 4000);
})();

// Desktop map popup: same header + body as the phone sheet
function mkPopup(s) {
  return `<div class="pop">${stHead(s, true)}${stBody(s)}</div>`;
}

// Station header (never scrolls away on the phone sheet): name, brand, address, distance
function stHead(s, popup) {
  const flag = FLAGS[s.country] || '';
  const km = myLat != null && s.lat ? dist(myLat, myLon, s.lat, s.lon) : null;
  const sub = [s.brand && s.brand !== s.name ? s.brand : '', s.address, s.city, km != null && km < 500 ? fmtDist(km) : '', cleanSrc(s.source)].filter(Boolean).join(' · ');
  return `<div class="st-top">
      <div class="st-id"><div class="st-name"${popup ? '' : ' id="st-name"'} tabindex="-1">${flag} ${esc(s.name||s.brand||'—')}</div>${sub ? `<div class="st-sub">${esc(sub)}</div>` : ''}</div>
      ${popup ? '' : `<button class="st-x" aria-label="${esc(t('close'))}" data-on-click="closeStation()">${ico('close')}</button>`}
    </div>`;
}

// ════════════════════════════════════════════════════
// Station card
// ════════════════════════════════════════════════════
function mkCard(s, km) {
  const flag = FLAGS[s.country] || '';
  const fc   = freshCls(s);
  const isSel= s.id === selId ? ' sel' : '';
  const cp   = cheapest(s);
  const chips = (s.prices||[]).map(p => {
    const sym = cUn(p.currency);
    const sus = p.plausible === false ? '' : suspectMsg(s.country, p);
    const best = cp && p === cp && !sus;
    const tip = [p.source && srcName(p.source), p.basis === 'regulated_max' ? t('regulatedMax') : '', (p.source || p.basis === 'regulated_max') ? ageTxt(p.updated_at) : '', sus].filter(Boolean).join(' · ');
    if (p.plausible === false) return `<span class="pc np" title="${esc(npHead(p) + ' — ' + npWhy(p))}"><span class="t">${ico('warn', 'sm')} ${fuelLabel(p)}</span><span class="v">${cNum(p.price, p.currency)}</span><span class="u">${sym}</span><span class="npl">${npHead(p)}</span></span>`;
    return `<span class="pc${best?' best':''}${sus?' sus':''}"${tip ? ` title="${esc(tip)}"` : ''}>
      <span class="t">${fuelLabel(p)}</span>
      <span class="v">${cNum(p.price, p.currency)}</span>
      <span class="u">${sym}</span>${sus ? '<span class="q" aria-label="' + esc(sus) + '">?</span>' : ''}
    </span>`;
  }).join('');
  const noPin = (!s.lat||!s.lon) ? ` <span class="nogps" title="${t('noGpsTitle')}">${ico('pin', 'sm')}</span>` : '';
  const goBtn = (s.lat && s.lon)
    ? `<button class="go-btn" data-on-click="event.stopPropagation();doNav('${escId(s.id)}')">${ico('go', 'sm')} ${t('go')}</button>` : '';
  const favBtn = `<button class="fav-btn${favs[s.id] ? ' on' : ''}" aria-pressed="${!!favs[s.id]}" data-fav="${esc(s.id)}" aria-label="${t('saved')}" data-on-click="event.stopPropagation();toggleFav('${escId(s.id)}')">${ico('star')}</button>`;
  const distHtml = km != null
    ? `<span class="dist-badge">${ico('ruler', 'sm')} ${fmtDist(km)}</span>` : '';
  const nameTxt = [s.name || s.brand || '—', s.city].filter(Boolean).join(', ');
  return `<div class="scard ${fc}${isSel}" id="c-${esc(s.id)}" role="button" tabindex="0" aria-label="${esc(nameTxt)}" data-on-click="selectStation('${escId(s.id)}')" data-on-keydown="if(event.target===this&&(event.key==='Enter'||event.key===' ')){event.preventDefault();selectStation('${escId(s.id)}')}">
    <div class="scard-top">
      <div class="scard-name">${flag} ${esc(s.name||s.brand||'—')}${noPin}</div>
      ${favBtn}${goBtn}
    </div>
    <div class="scard-meta">${esc([s.city,cleanSrc(s.source)].filter(Boolean).join(' · '))}${distHtml ? ' '+distHtml : ''}</div>
    <div class="pchips">${chips||`<span style="color:var(--text3);font-size:0.71rem">${t('noPricesShort')}</span>`}</div>
    ${fillHtml(cp)}
    ${ageHtml(s)}
  </div>`;
}

// ════════════════════════════════════════════════════
// Data loading
// ════════════════════════════════════════════════════
// meta.json tells us each country's data version; `<cc>.json?v=<version>` is immutable, so the service
// worker serves repeat visits from cache and a changed version simply becomes a new URL.
let metaIdx = {};
function fetchMeta(fresh) {
  const go = () => fetch('meta.json', fresh ? { cache:'no-store' } : {}).then(r => r.ok ? r.json() : null).catch(() => null);
  return go().then(m => m || _sleep(1500).then(go)).then(m => {
    if (m) { metaAt = m.fetched_at; metaTotal = m.total_stations || 0; metaCountries = m.countries || []; metaFx = m.fx && m.fx.rates ? m.fx : null; _ro = {}; curUi(); metaIdx = Object.fromEntries(metaCountries.map(c => [c.country, c.fetched_at])); schedRender(); }
    return m;
  }).catch(() => null);
}
let metaReady = null;
const _sleep = ms => new Promise(r => setTimeout(r, ms));

// At most N downloads at once (1 on Save-Data/2G/3G), nearest-to-map-centre first — a 4G connection
// gets the country you are looking at in about a second instead of 10 countries fighting for bandwidth.
const _conn = navigator.connection || {};
const MAX_DL = (_conn.saveData || /(^|-)(2g|3g)$/.test(_conn.effectiveType || '')) ? 1 : 3;
let _dlActive = 0; const _dlWait = [];
function dlSlot(cc) {
  if (_dlActive < MAX_DL) { _dlActive++; return Promise.resolve(); }
  return new Promise(res => _dlWait.push({ cc, res }));
}
function dlRelease() {
  const c = map.getCenter();
  if (_dlWait.length) {
    let bi = 0, bd = Infinity;
    _dlWait.forEach((w, i) => { const m = CB[w.cc]?.getCenter(); const d = m ? (m.lat - c.lat) ** 2 + (m.lng - c.lng) ** 2 : 1e9; if (d < bd) { bd = d; bi = i; } });
    _dlWait.splice(bi, 1)[0].res();
  } else _dlActive--;
}

const failedCC = new Set();
function showNetBanner() {
  const el = document.getElementById('net-banner'); if (!el) return;
  if (!failedCC.size) { el.classList.remove('on'); return; }
  const names = [...failedCC].map(c => CNAMES[c] || c);
  const list = names.slice(0, 2).join(', ') + (names.length > 2 ? ' +' + (names.length - 2) : '');
  el.querySelector('span').textContent = navigator.onLine === false ? t('offlineNote') : t('loadFail', { c: list });
  el.classList.add('on');
}
function retryFailed() { const l = [...failedCC]; failedCC.clear(); showNetBanner(); l.forEach(c => loadCC(c)); }
window.addEventListener('online', () => { if (failedCC.size) retryFailed(); });
window.addEventListener('offline', showNetBanner);
// Up to 3 tries (1 s, 3 s back-off), 45 s timeout each — a flaky mobile link shouldn't leave a country silently empty.
async function fetchJSONRetry(url, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 45000);
    try {
      const r = await fetch(url, { signal: ac.signal });
      if (!r.ok) throw new Error(r.status);
      return await r.json();
    } catch (e) { last = e; if (i < tries - 1) await _sleep(1000 * Math.pow(3, i)); }
    finally { clearTimeout(to); }
  }
  throw last;
}

async function loadCC(cc, opts) {
  const force = !!(opts && opts.force);
  if ((loaded.has(cc) && !force) || loading.has(cc)) return;
  loading.add(cc); updStatus();
  await dlSlot(cc);
  try {
    if (metaReady) await Promise.race([metaReady, _sleep(2500)]);
    const v = metaIdx[cc];
    const j = await fetchJSONRetry(`${cc.toLowerCase()}.json${v ? '?v=' + encodeURIComponent(v) : ''}`);
    failedCC.delete(cc);
    if (j.meta?.fetched_at && !metaAt) metaAt = j.meta.fetched_at;
    data[cc] = j.stations || [];
    metaOf[cc] = j.meta || {};
    loaded.add(cc);
    loading.delete(cc);   // before onNewData(): its "loading is done, rebuild the list" test never passed for a big country, leaving the list on its empty first render
    prepStations(data[cc]);
    for (const k in _qCache) if (k.startsWith(cc + '|')) delete _qCache[k];
    delete _cs[cc];
    _cv[cc] = (_cv[cc] | 0) + 1; _qVer++; _ro = {};
    if (!force) { schedRender(); onNewData(); }
    evictFar();
    (window.requestIdleCallback || setTimeout)(acIndex);   // search index built while idle, not on the first keystroke
  } catch(e) {
    console.warn(`[${cc}] ${e.message}`);
    failedCC.add(cc);
  } finally {
    dlRelease();
    loading.delete(cc); updStatus(); showNetBanner();
  }
}

// A long session over several regions used to keep every country file in memory (Germany alone is ~15k stations): on a phone that can end in a killed tab.
// Above MAX_LOADED countries, drop the ones farthest from the map that are not in view, selected, the user's own, or on the planned route.
const MAX_LOADED = 6;
function evictFar() {
  if (loaded.size <= MAX_LOADED) return;
  const keep = new Set([fCountry, myCountry, centerCountry()]);
  if (typeof rt !== 'undefined' && rt.res) [...(rt.res.countries || []), ...(rt.res.cc || [])].forEach(c => keep.add(c));
  if (stId) keep.add(findStation(stId)?.country);
  const view = map.getBounds().pad(0.25), c = map.getCenter();
  const far = [...loaded].filter(cc => !keep.has(cc) && !loading.has(cc) && CB[cc] && !view.intersects(CB[cc]))
    .map(cc => { const m = CB[cc].getCenter(); return [cc, hKm(c.lat, c.lng, m.lat, m.lng)]; }).sort((a, b) => b[1] - a[1]);
  let n = 0;
  while (loaded.size > MAX_LOADED && far.length) {
    const [cc] = far.shift();
    delete data[cc]; loaded.delete(cc); delete _cs[cc];
    for (const k in _qCache) if (k.startsWith(cc + '|')) delete _qCache[k];
    _cv[cc] = (_cv[cc] | 0) + 1; n++;
  }
  if (n) { _qVer++; schedRender(); }
}

// Pull-to-refresh / "last updated": only countries whose version changed are downloaded again.
let _refreshing = false;
async function refreshData(manual) {
  if (_refreshing) return;
  _refreshing = true; buzz(10);
  const ind = document.querySelectorAll('.ptr'); ind.forEach(e => e.classList.add('spin-on'));
  let n = 0, m = null;
  try {
    m = await fetchMeta(true);
    if (m) {
      const jobs = [];
      for (const cc of [...loaded]) if (metaIdx[cc] && metaIdx[cc] !== metaOf[cc]?.fetched_at) jobs.push(loadCC(cc, { force:true }).then(() => n++));
      await Promise.all(jobs);
      if (n) { applyFilters(); if (activeTab === 'stations' && myLat != null) showNearby(); }
      renderCompare();
    }
  } finally {
    ind.forEach(e => { e.classList.remove('spin-on'); e.style.transform = ''; e.style.opacity = ''; });   // opacity too: it was left at 1 and the circle stayed on the sheet
    _refreshing = false; updLabel();
  }
  if (manual) toast(m ? t(n ? 'updDone' : 'updNone', { n }) : t('updFail'));
}
function updLabel() {
  const el = document.getElementById('upd-lbl'), line = document.getElementById('upd-line');
  if (!el) return;
  const cc = centerCountry();
  ctyNote(cc);
  // ONE clock: the oldest data file among the loaded countries that are on screen (the page used to flip between the centre country's time and a global time as you panned)
  let iso = null;
  const vb = map.getBounds();
  for (const c of loaded) {
    if (CB[c] && !vb.intersects(CB[c])) continue;
    const f = metaOf[c]?.fetched_at;
    if (f && (!iso || tsDate(f) < tsDate(iso))) iso = f;
  }
  if (!iso) iso = (cc && metaOf[cc]?.fetched_at) || metaAt;
  if (!iso) { el.textContent = ''; return; }
  const h = (Date.now() - tsDate(iso)) / 3600000;
  el.textContent = h > 2 ? t('updOld', { t: fmtAgo(iso) }) : t('updAgo', { t: fmtAgo(iso) });
  line.classList.toggle('old', h > 2);
}
setInterval(updLabel, 30000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { window._hiddenAt = Date.now(); return; }
  if (window._hiddenAt && Date.now() - window._hiddenAt > 10 * 60000) refreshData(false);
  updLabel();
});
function initPTR(sc) {
  let y0 = null, dy = 0; const ind = sc.parentElement.querySelector('.ptr');
  sc.addEventListener('touchstart', e => { y0 = sc.scrollTop <= 0 ? e.touches[0].clientY : null; dy = 0; }, { passive:true });
  sc.addEventListener('touchmove', e => {
    if (y0 == null || !ind) return;
    dy = e.touches[0].clientY - y0;
    if (dy > 0 && sc.scrollTop <= 0) { ind.style.opacity = Math.min(1, dy / 70); ind.style.transform = `translateY(${Math.min(dy, 100) * 0.5}px) rotate(${dy * 3}deg)`; }
  }, { passive:true });
  sc.addEventListener('touchend', () => {
    if (y0 != null && dy > 75) refreshData(true);
    if (ind && !ind.classList.contains('spin-on')) { ind.style.opacity = ''; ind.style.transform = ''; }
    y0 = null;
  }, { passive:true });
}

function onNewData() {
  updStatus();
  // Rebuild sidebar only if count is small or loading is done
  const tot = Object.values(data).reduce((s,a) => s+a.length, 0);
  if (tot < 2000 || loading.size === 0) rebuildList();
  else updCounts();
  if (activeTab === 'stations' && myLat != null) showNearby();
}

// ════════════════════════════════════════════════════
// Viewport lazy load
// ════════════════════════════════════════════════════
let _vpt = null;
function schedVP() { clearTimeout(_vpt); _vpt = setTimeout(checkVP, 150); }
function checkVP() {
  const b = map.getBounds(), z = map.getZoom();
  const here = z >= 5 ? centerCountry() : null;
  if (here && z >= 6) trackD('country_view', String(here).toUpperCase());   // the country in the middle of the screen, once per session
  for (const [cc, bbox] of Object.entries(CB)) {
    if (loaded.has(cc) || loading.has(cc)) continue;
    if (fCountry && cc !== fCountry) continue;
    if (!b.intersects(bbox)) continue;
    if (z < 6 && cc !== here) continue;          // continental view: only the country in the middle
    loadCC(cc);
  }
}
map.on('moveend zoomend', schedVP);

// ════════════════════════════════════════════════════
// Filters
// ════════════════════════════════════════════════════
function setCountry(val) {
  fCountry = val;
  ['mobCountry'].forEach(id => { const e=document.getElementById(id); if(e) e.value=val; });
  applyFilters();
  if (val && !loaded.has(val)) loadCC(val);
  if (val && CB[val]) map.fitBounds(CB[val], { padding:[24, 24] });   // the Filter panel's country list left the map on the old country
}

function setFuel(chipEl, val, noSave) {
  if (!noSave) trackD('fuel_filter', val ? String(val).toLowerCase() : 'all');
  fFuel = val; if (!noSave) store.set('efp_fuel', val);
  document.querySelectorAll('.chip[data-f]').forEach(c => c.classList.remove('on'));
  if (chipEl) chipEl.classList.add('on');
  else { const c = document.querySelector(`.chip[data-f="${val}"]`); if(c) c.classList.add('on'); }
  $id('chip-more')?.classList.toggle('on', ['HVO100', 'E85', 'LPG', 'CNG'].includes(val));
  ['mobFuel'].forEach(id => { const e=document.getElementById(id); if(e) e.value=val; });
  applyFilters();
  ctyNote(centerCountry());
}

function applyFilters() {
  renderMarkers();
  rebuildList();
  updPriceLbls();
  schedVP();
}

// Reset to factory settings: first tap arms the button (6 s), the second deletes every efp_* key on this device and reloads the bare page
async function factoryReset() {
  const b = $id('factory-btn'), l = $id('factory-lbl'); if (!b || !l) return;
  if (!b.dataset.arm) {
    b.dataset.arm = '1'; b.classList.add('danger'); l.removeAttribute('data-i18n'); l.textContent = t('factoryConfirm');
    setTimeout(() => { delete b.dataset.arm; b.classList.remove('danger'); l.dataset.i18n = 'factoryReset'; l.textContent = t('factoryReset'); }, 6000);
    return;
  }
  try { Storage.prototype.setItem = () => {}; } catch (_) {}   // nothing may write a setting back while the page unloads
  try { localStorage.clear(); sessionStorage.clear(); } catch (_) {}   // everything this site ever saved on the device, not only the efp_ keys
  try { const rs = (await navigator.serviceWorker?.getRegistrations?.()) || []; await Promise.all(rs.map(r => r.unregister())); } catch (_) {}   // back to a first visit: no offline copy, no worker
  try { const ks = (await window.caches?.keys?.()) || []; await Promise.all(ks.map(k => caches.delete(k))); } catch (_) {}
  location.replace(location.pathname);
}
function resetAll() {
  fCountry=''; fFuel=''; store.set('efp_fuel', '');
  ['mobCountry','mobFuel'].forEach(id => {
    const e=document.getElementById(id); if(e) e.value='';
  });
  document.querySelectorAll('.chip[data-f]').forEach(c => c.classList.remove('on'));
  document.querySelector('.chip[data-f=""]')?.classList.add('on');
  applyFilters();
}

// ════════════════════════════════════════════════════
// List management
// ════════════════════════════════════════════════════
// Priced stations always come first (sorted the way the user asked), unpriced stations follow
// in a second group sorted the same way where that's meaningful — never interleaved.
function splitPricedFirst(arr, pricedCmp, unpricedCmp) {
  const priced = [], unpriced = [];
  for (const item of arr) (cheapest(item.s ?? item) ? priced : unpriced).push(item);
  if (pricedCmp) priced.sort(pricedCmp);
  if (unpricedCmp) unpriced.sort(unpricedCmp);
  return priced.concat(unpriced);
}

// Same filter as the list, but only counts (the tab label and header update on every pan — they must not build and sort arrays)
function countAll() {
  const view = sortMode === 'view' && map.getZoom() >= 8;
  const b = view ? map.getBounds().pad(0.1) : null;
  const n = view ? b.getNorth() : 0, so = view ? b.getSouth() : 0, w = view ? b.getWest() : 0, e = view ? b.getEast() : 0;
  let c = 0;
  for (const arr of Object.values(data))
    for (const s of arr) {
      if (favOnly ? !favs[s.id] : !matches(s)) continue;
      if (view && !(s.lat && s.lon && s.lat <= n && s.lat >= so && s.lon >= w && s.lon <= e)) continue;
      c++;
    }
  return c;
}
function getAll() {
  const all = [];
  const view = sortMode === 'view' && map.getZoom() >= 8;
  const b = view ? map.getBounds().pad(0.1) : null;
  const n = view ? b.getNorth() : 0, so = view ? b.getSouth() : 0, w = view ? b.getWest() : 0, e = view ? b.getEast() : 0;
  for (const arr of Object.values(data))
    for (const s of arr) {
      if (favOnly ? !favs[s.id] : !matches(s)) continue;
      if (view && !(s.lat && s.lon && s.lat <= n && s.lat >= so && s.lon >= w && s.lon <= e)) continue;
      all.push(s);
    }
  // Priced stations first (sorted as asked), unpriced after — never interleaved. Sort keys are computed ONCE per station (a
  // comparator that called cheapest() twice per comparison made "By price" take 420 ms and "By distance" 670 ms on 120k stations),
  // and prices of different countries are ordered in EUR: raw numbers put every euro station before the first krona.
  const priced = [], unpriced = [];
  for (const s of all) (headline(s) ? priced : unpriced).push(s);
  if (view) {
    const cc = centerCountry();              // what the map shows, cheapest first — own country before neighbours
    return sortBy(priced, s => (s.country === cc ? 0 : 1e9) + eurPrice(s)).concat(unpriced);
  }
  if (sortMode === 'distance' && myLat != null) {
    const dk = s => (s.lat && s.lon) ? dist(myLat, myLon, s.lat, s.lon) : 99999;   // distance is meaningful for both groups
    return sortBy(priced, dk).concat(sortBy(unpriced, dk));
  }
  if (sortMode === 'price') return sortBy(priced, eurPrice).concat(unpriced);       // unpriced keep their original order
  return priced.concat(unpriced);
}

function updCounts() {
  const n = countAll();
  document.getElementById('mobCount').textContent   = n.toLocaleString();
  document.getElementById('tb-list-lbl').textContent = n > 0 ? t('tabListCount', { n: fmtCount(n) }) : t('tabList');   // compact: "List (123,169)" wrapped onto two lines and shoved the icon up
}

let lastAll = [];                            // the list as last built — "Load more" pages through it instead of re-filtering and re-sorting everything
function rebuildList() {
  vpOff = 0;
  const all = lastAll = getAll();
  updCounts();
  renderPage(all, 0, true);
}

function renderPage(all, offset, reset) {
  vpOff = offset;
  const page = all.slice(offset, offset + PAGE);
  const isMob = true;
  const listId = 'mobList';
  const list = document.getElementById(listId);
  if (!list) return;

  const html = page.map(s => {
    const km = (myLat!=null && s.lat && s.lon) ? dist(myLat,myLon,s.lat,s.lon) : null;
    return mkCard(s, km);
  }).join('');

  if (reset || offset === 0) {
    if (!all.length) {
      list.innerHTML = favOnly && !Object.keys(favs).length ? `<p class="empty">${t('noFavs')}</p>`
        : loading.size ? `<p class="empty">${t('loadingData')}</p>`
        : `<p class="empty">${t('noMatch')}</p>`;
      return;
    }
    list.innerHTML = html;
  } else {
    list.querySelector('.load-more')?.remove();
    list.insertAdjacentHTML('beforeend', html);
  }

  if (offset + PAGE < all.length) {
    const rem = all.length - offset - PAGE;
    list.insertAdjacentHTML('beforeend',
      `<div class="load-more" role="button" tabindex="0" data-on-click="loadMore()">${t('loadMore', { n: Math.min(PAGE,rem), rem: rem.toLocaleString() })}</div>`);
  }
}

function loadMore() {
  renderPage(lastAll, vpOff + PAGE, false);
}

function cycleSort() {
  const modes = ['view','price','distance','default'];
  sortMode = modes[(modes.indexOf(sortMode)+1) % modes.length];
  document.getElementById('mob-sort-lbl').textContent =
    { view: t('sortView'), default: t('sortDefault'), price: t('sortPrice'), distance: t('sortDistance') }[sortMode];
  rebuildList();
}

// ════════════════════════════════════════════════════
// Station select
// ════════════════════════════════════════════════════
function selectStation(id, fromMap) {
  document.getElementById(`c-${selId}`)?.classList.remove('sel');
  selId = id;
  const card = document.getElementById(`c-${id}`);
  if (card) {
    card.classList.add('sel');
    // Scroll only the open sheet's own list. scrollIntoView() on a card in a closed (off-screen)
    // sheet scrolled the whole fixed page upward and pushed the tab bar out of view.
    const sc = card.closest('.panel.open .panel-scroll');
    if (sc) sc.scrollTo({ top: Math.max(0, card.offsetTop - sc.clientHeight / 3), behavior:'smooth' });
  }
  const st = findStation(id);
  if (st) openStation(st, !fromMap);   // phones: the station sheet takes the place of whatever sheet was open (✕ brings that one back)
}

// ════════════════════════════════════════════════════
// Near Me
// ════════════════════════════════════════════════════
// "Near Me" never crosses a border: resolve the user's own country via reverse geocoding
// (falls back, in showNearby(), to the nearest already-loaded station's country if this fails).
async function detectCountry(lat, lon) {
  // 2.5 s at most: a slow geocoder used to hold the whole Near Me flow hostage (the tap seemed to do nothing for as long as it took)
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 2500);
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${(+lat).toFixed(2)}&lon=${(+lon).toFixed(2)}&format=json&zoom=5&accept-language=en`, { signal: ac.signal });
    if (r.ok) {
      const j = await r.json();
      const cc = (j.address?.country_code || '').toUpperCase();
      if (cc && CNAMES[cc]) return cc;
    }
  } catch (_) {} finally { clearTimeout(to); }
  return null;
}

const NEARBY_RADIUS_KM = 15;
let _nearBest = null, _locating = false;
function nearGo() { if (_nearBest) doNav(_nearBest.id); }
// the Nearby section sits at the top of the List sheet; the round locate button only centres the map and fills it
function nearbyNote(html) {
  const el = document.getElementById('nearby-note'); if (el) el.innerHTML = html;
  const s = document.getElementById('nearby-summary'); if (s) s.style.display = 'none';
}
const nearBtn = () => `<button class="btn-line" type="button" data-on-click="goNearby()">${ico('locate')}<span>${t('locateMe')}</span></button>`;

function goNearby() {
  if (!navigator.geolocation) { toast(t('geoNotSupported')); return; }
  if (_locating) return;
  track('nearby_used');
  _locating = true;
  const fab = document.getElementById('fab');
  fab.classList.add('busy'); fab.setAttribute('aria-busy', 'true');
  if (myLat == null) nearbyNote(`<p class="empty"><i class="spin"></i> ${t('locating')}</p>`);
  // watchdog: a browser that never answers the permission prompt (Firefox "Not now") would leave "Locating…" on and block every retry
  let wd; const done = () => { clearTimeout(wd); _locating = false; fab.classList.remove('busy'); fab.removeAttribute('aria-busy'); };
  wd = setTimeout(() => { if (_locating) done(); }, 25000);

  navigator.geolocation.getCurrentPosition(async pos => {
    myLat = pos.coords.latitude; myLon = pos.coords.longitude;

    if (myMark) { map.removeLayer(myMark); map.removeLayer(myCirc); }
    myMark = L.marker([myLat,myLon], {
      icon: L.divIcon({ className:'', html:'<div class="loc-dot"></div>', iconSize:[14,14], iconAnchor:[7,7] }),
      zIndexOffset:1000,
    }).addTo(map).bindPopup(t('youAreHere'));
    myCirc = L.circle([myLat,myLon], {
      radius:Math.min(pos.coords.accuracy,500), color:'#0B8F6E', fillColor:'#0B8F6E', fillOpacity:0.08, weight:1,
    }).addTo(map);

    map.setView([myLat,myLon], 13, { animate:false });
    if (curPanel && curPanel.classList.contains('open') && !DESK.matches) revealAbove([myLat, myLon], curPanel, sheetState);   // keep "you are here" above the sheet, not under it
    schedVP();
    myCountry = await detectCountry(myLat, myLon);
    done();
    showNearby();
    updPeek(_peekBest);
  }, err => {
    done();
    const why = { 1:t('permDenied'), 2:t('posUnavailable'), 3:t('timedOut') }[err.code] || err.message;
    if (myLat == null) nearbyNote(`<p class="empty">${esc(t('locErrorPrefix') + why)}<br>${esc(t('locHelp'))}</p>${nearBtn()}`);
    toast(t('locErrorPrefix') + why);
  }, { timeout:10000, maximumAge:60000 });
}

function showNearby() {
  if (myLat == null) return;
  // Only the ~30 km around you matters: pre-filter on a lat/lon box so 120k stations are never measured and sorted
  const dLat = 0.28, dLon = 0.28 / Math.max(0.2, Math.cos(myLat * Math.PI / 180));
  const all = [];
  for (const arr of Object.values(data))
    for (const s of arr) {
      if (!s.lat || !s.lon || Math.abs(s.lat - myLat) > dLat || Math.abs(s.lon - myLon) > dLon) continue;
      all.push({ s, km: dist(myLat,myLon,s.lat,s.lon) });
    }
  all.sort((a,b) => a.km-b.km);   // only used below to find the nearest country; final order comes from splitPricedFirst

  // Same-country only: the user's own country (reverse-geocoded), falling back to whatever
  // country the nearest already-loaded station belongs to. Never suggests a cross-border station.
  const country = myCountry || all.find(c => c.km <= NEARBY_RADIUS_KM * 2)?.s.country || null;
  const byKm = (a,b) => a.km - b.km;
  const cands = splitPricedFirst(
    all.filter(c => c.km <= NEARBY_RADIUS_KM && (!country || c.s.country === country) && matches(c.s)),
    byKm, byKm,
  );

  if (!cands.length) {
    const cname = country ? (CNAMES[country] || country) : t('yourCountry');
    nearbyNote(`<p class="empty">${t('noStationsNearby', { r: NEARBY_RADIUS_KM, c: cname })}\n${t('panMore')}</p>`);
    return;
  }

  let bestGlobal = null, bestGlobalKm = null, bestSt = null, skipped = 0;
  const seen = [];
  for (const {s,km} of cands) {
    const cp = cheapest(s);
    if (!cp) continue;
    if (suspectLow(s.country, cp) || memberOnly(s)) { skipped++; continue; }      // see "Headline claims": stays in the list, can't win the headline
    seen.push(cp);
    if (!bestGlobal || cp.price < bestGlobal.price) { bestGlobal = cp; bestGlobalKm = km; bestSt = s; }
  }
  _nearBest = bestSt;

  const sumEl = document.getElementById('nearby-summary');
  const priceEl = document.getElementById('ns-price');
  const detailEl = document.getElementById('ns-detail');
  if (bestGlobal) {
    priceEl.textContent = `${cTxt(bestGlobal.price, bestGlobal.currency)}/${bestGlobal.unit||'L'} ${fuelLabel(bestGlobal)}`;
    detailEl.textContent = t('bestWithinDetail', { d: fmtDist(bestGlobalKm), n: cands.length, r: NEARBY_RADIUS_KM, c: CNAMES[country]||country||t('yourCountry') })
      + (skipped ? ' · ' + t('cheapSkipped', { n: skipped }) : '');
    // Compare like with like: same fuel bucket, same currency
    const same = seen.filter(p => p.currency === bestGlobal.currency && fuelKeyOf(p) === fuelKeyOf(bestGlobal));
    const avg = same.length >= 3 ? same.reduce((a, p) => a + p.price, 0) / same.length : null;
    const diff = avg != null ? avg - bestGlobal.price : 0;
    document.getElementById('ns-save').textContent = diff >= 0.01 && diff / avg >= 0.01      // below 1 % it is noise ("0.05 kr/L below average — saves 2 kr")
      ? t('nearSave', { d: cTxt(diff, bestGlobal.currency), a: cTxt(avg, bestGlobal.currency), s: money(diff * tank, bestGlobal.currency), l: tank }) : '';
    document.getElementById('ns-go').innerHTML = ico('go') + '<span>' + esc(t('nearGo')) + '</span>';
    sumEl.style.display = 'flex';
  } else {
    sumEl.style.display = 'none';
  }

  const note = document.getElementById('nearby-note'); if (note) note.innerHTML = '';      // the list below already shows distances once a position is known
}

// ════════════════════════════════════════════════════
// Search
// ════════════════════════════════════════════════════
function setSMode(el, mode) {
  sMode = mode;
  document.querySelectorAll('.stab').forEach(t => t.classList.remove('on'));
  el.classList.add('on');
  document.getElementById('mobSearch').placeholder = mode==='addr' ? t('searchPhAddr') : t('searchPhName');
  document.getElementById('search-results').innerHTML = `<p class="empty" style="padding:18px 0">${t('enterSearchQuery')}</p>`;
}

async function runSearch(isMob) {
  const q = document.getElementById('mobSearch')?.value.trim();
  if (!q) return;
  track('search_used');                                    // a count only: the search text is never sent anywhere but the geocoder
  try { document.getElementById('mobSearch').blur(); } catch (_) {}     // closes the on-screen keyboard so the results are visible
  const resEl = document.getElementById('search-results');

  // Station name search
  if (sMode === 'name' || (!isMob)) {
    const hits = [];
    for (const arr of Object.values(data)) {
      for (const s of arr) {
        if ((s.name||s.brand||'').toLowerCase().includes(q.toLowerCase())) {
          const km = (myLat!=null && s.lat&&s.lon) ? dist(myLat,myLon,s.lat,s.lon) : null;
          hits.push({ s, km });
        }
      }
    }
    if (hits.length) {
      const byKm = (a,b) => (a.km??99999)-(b.km??99999);
      const sorted = splitPricedFirst(hits, byKm, byKm);
      hits.length = 0; hits.push(...sorted);
      if (isMob) {
        resEl.innerHTML = hits.slice(0,40).map(({s,km}) => mkCard(s,km)).join('');
      } else {
        const first = hits[0].s;
        if (first.lat && first.lon) map.setView([first.lat,first.lon], 14);
        selectStation(first.id);
      }
      return;
    }
  }

  // Address search (Nominatim)
  try {
    if (isMob && resEl) resEl.innerHTML = `<p class="empty">${t('searching')}</p>`;
    const r    = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=5&countrycodes=${NOM_CC}&accept-language=${lang}`);
    const rows = await r.json();
    if (!rows.length) {
      if (isMob) resEl.innerHTML = `<p class="empty">${t('nothingFoundFor', { q: esc(q) })}</p>`;
      else alert(`"${q}" not found.`);
      return;
    }
    const { lat, lon, display_name } = rows[0];   // display_name comes live from Nominatim — not trusted
    map.setView([+lat,+lon], 13);
    if (isMob) { if (resEl) resEl.innerHTML = `<p class="empty">${esc(display_name)}</p>`; autoClose(); }   // never leave "Searching…" behind the peeking sheet
    L.popup().setLatLng([+lat,+lon]).setContent(`<div style="font-size:0.82rem;max-width:220px">${esc(display_name)}</div>`).openOn(map);
  } catch(e) {
    const msg = t('searchErrorPrefix') + esc(e.message);
    if (isMob) resEl.innerHTML = `<p class="empty">${msg}</p>`; else alert(msg);
  }
}

// ════════════════════════════════════════════════════
// Autocomplete for the search boxes (map search, start screen, route From/To)
// Local suggestions come from the country files already loaded (towns, brands, stations): instant and private.
// Addresses come from Photon (photon.komoot.io, OpenStreetMap data) after 3 characters, unless switched off in Settings.
// ════════════════════════════════════════════════════
// AC-PURE-BEGIN  (no DOM, no globals: extracted and tested by tools/test_autocomplete.js)
const acNorm = s => String(s == null ? '' : s).toLowerCase().replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// every query word must start a word of the key (or at least occur in it); higher = better, 0 = no match. key and q are acNorm'ed.
function acScore(q, key) {
  if (!q || !key) return 0;
  const qs = q.split(' '); let sum = 0, ws = null;
  for (const t of qs) {
    if (key.startsWith(t)) sum += 3;
    else if (!key.includes(t)) return 0;   // cheap reject first: nearly all of 50k+ keys end here without allocating
    else if ((ws || (ws = key.split(' '))).some(w => w.startsWith(t))) sum += 2;
    else if (t.length < 2) return 0;   // a lone letter only counts at the start of a word ("a b c" matched half the country)
    else sum += 1;
  }
  return sum / qs.length + (key === q ? 5 : 0);
}
// towns from the stations' city field: one entry per country and normalised name, position = mean of its stations, n = station count (a size proxy)
function acBuildCities(byCc) {
  const m = new Map();
  for (const cc of Object.keys(byCc || {})) for (const s of byCc[cc] || []) {
    const name = String(s.city || '').trim(); if (!name || !s.lat || !s.lon) continue;
    const k = cc + '|' + acNorm(name); let e = m.get(k);
    if (!e) m.set(k, e = { name, cc, k: acNorm(name), n: 0, la: [], lo: [] });
    e.n++; e.la.push(s.lat); e.lo.push(s.lon);
  }
  // median, not mean: many towns share a name ("Lund" in Skåne and a dozen hamlets), and the mean of scattered points lands in the middle of nowhere
  const med = a => { a.sort((x, y) => x - y); const h = a.length >> 1; return a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2; };
  return [...m.values()].map(e => ({ kind: 'city', name: e.name, cc: e.cc, k: e.k, n: e.n, lat: med(e.la), lon: med(e.lo) }));
}
function acBuildStations(byCc) {
  const out = [];
  for (const cc of Object.keys(byCc || {})) for (const s of byCc[cc] || []) {
    if (!s.lat || !s.lon) continue;
    const nm = String(s.name || s.brand || '').trim(); if (!nm) continue;
    out.push({ kind: 'station', id: s.id, name: nm, sub: [s.city, s.address].filter(Boolean).join(', '), cc, k: acNorm(nm + ' ' + (s.city || '')), lat: s.lat, lon: s.lon });
  }
  return out;
}
// best local suggestions: towns first (bigger first on equal score), then stations; max items in total
function acLocal(q, cities, stations, max) {
  const qn = acNorm(q); if (qn.length < 2) return [];
  const take = (list, lim, bias) => list.map(e => ({ e, sc: acScore(qn, e.k) })).filter(x => x.sc > 0)
    .sort((a, b) => b.sc - a.sc || (bias ? (b.e.n || 0) - (a.e.n || 0) : 0) || a.e.name.length - b.e.name.length).slice(0, lim).map(x => x.e);
  const c = take(cities, Math.min(max, 5), true);
  return [...c, ...(qn.length >= 3 ? take(stations, max - c.length, false) : [])].slice(0, max);
}
// remote address hits: drop towns we already list locally (same normalised name and country), keep the rest after the local ones
function acMerge(local, remote, max) {
  const have = new Set(local.filter(e => e.kind === 'city').map(e => e.cc + '|' + acNorm(e.name)));
  const seen = new Set();   // Photon sometimes returns the same place twice
  const extra = (remote || []).filter(r => { const k = acNorm(r.name) + '|' + acNorm(r.sub); if (seen.has(k)) return false; seen.add(k); return !(r.place && have.has((r.cc || '') + '|' + acNorm(r.name))); });
  return [...local, ...extra].slice(0, max);
}
// Photon feature -> suggestion (or null when it has no usable point)
function acPhoton(f) {
  const p = (f && f.properties) || {}, c = f && f.geometry && f.geometry.coordinates;
  if (!c || !isFinite(c[0]) || !isFinite(c[1])) return null;
  const street = [p.street, p.housenumber].filter(Boolean).join(' '), name = p.name || street; if (!name) return null;
  const place = ['city', 'town', 'village', 'municipality', 'locality', 'district', 'suburb'].includes(p.type) || p.osm_key === 'place';
  return { kind: 'addr', place, name, sub: [p.name && street ? street : '', p.city || p.district || p.county || p.state || '', p.country || ''].filter(Boolean).join(', '),
    cc: String(p.countrycode || '').toUpperCase(), lat: +c[1], lon: +c[0] };
}
// AC-PURE-END

let acNet = store.get('efp_acnet', true) !== false;
const ac = { el: null, input: null, items: [], sel: -1, seq: 0, ctl: null, timer: null, sig: '', cities: [], stations: [] };
// per-country cache: loading one more country only indexes that country (the whole index took ~270 ms with 55k stations, on the first keystroke)
const acCc = {};
function acIndex() {
  let changed = false;
  for (const cc of Object.keys(acCc)) if (!data[cc]) { delete acCc[cc]; changed = true; }   // evicted by evictFar()
  for (const cc of Object.keys(data)) {
    const a = data[cc] || [], c = acCc[cc];
    if (!c || c.n !== a.length) { acCc[cc] = { n: a.length, cities: acBuildCities({ [cc]: a }), stations: acBuildStations({ [cc]: a }) }; changed = true; }
  }
  if (changed) { const v = Object.values(acCc); ac.cities = v.flatMap(c => c.cities); ac.stations = v.flatMap(c => c.stations); }
}
function acEnsure() {
  if (ac.el) return ac.el;
  const u = document.createElement('ul'); u.id = 'ac-list'; u.setAttribute('role', 'listbox'); u.hidden = true; document.body.appendChild(u);
  u.addEventListener('mousedown', e => e.preventDefault());           // keep focus in the field
  u.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) acPick(+li.dataset.i); });
  return ac.el = u;
}
function acHide() {
  clearTimeout(ac.timer); if (ac.ctl) ac.ctl.abort(); ac.seq++;
  if (ac.el) ac.el.hidden = true;
  if (ac.input) { ac.input.setAttribute('aria-expanded', 'false'); ac.input.removeAttribute('aria-activedescendant'); }
  ac.items = []; ac.sel = -1;
}
function acKindLbl(it) { return t(it.kind === 'city' ? 'acCity' : it.kind === 'station' ? 'acStation' : it.place ? 'acCity' : 'acAddr'); }
function acRender(foot) {
  const u = acEnsure(), inp = ac.input; if (!inp) return;
  if (!ac.items.length) { u.hidden = true; inp.setAttribute('aria-expanded', 'false'); return; }
  u.innerHTML = ac.items.map((it, i) => `<li role="option" id="ac-o${i}" data-i="${i}" aria-selected="${i === ac.sel}"><span class="ac-n">${esc(it.name)}</span><span class="ac-k">${esc(acKindLbl(it))}</span><span class="ac-s">${esc([it.sub, it.kind !== 'addr' && it.cc ? (CNAMES[it.cc] || it.cc) : ''].filter(Boolean).join(' · '))}</span></li>`).join('')
    + (foot ? `<li role="presentation" class="ac-foot">${esc(t('acFoot'))}</li>` : '');
  const r = inp.getBoundingClientRect();
  u.style.left = Math.max(8, r.left) + 'px'; u.style.top = (r.bottom + 4) + 'px'; u.style.width = Math.min(innerWidth - 16, Math.max(r.width, 260)) + 'px';
  u.style.maxHeight = Math.max(120, Math.min(innerHeight * 0.5, innerHeight - r.bottom - 16)) + 'px';
  u.hidden = false; inp.setAttribute('aria-expanded', 'true');
  if (ac.sel >= 0) inp.setAttribute('aria-activedescendant', 'ac-o' + ac.sel); else inp.removeAttribute('aria-activedescendant');
}
function acQuery(inp) {
  ac.input = inp; const q = inp.value.trim(), seq = ++ac.seq; clearTimeout(ac.timer); if (ac.ctl) ac.ctl.abort();
  if (q.length < 2) { acHide(); return; }
  acIndex(); ac.sel = -1;
  const local = acLocal(q, ac.cities, ac.stations, 6); ac.items = local; acRender(false);
  if (!acNet || q.length < 3 || navigator.onLine === false) return;
  ac.timer = setTimeout(async () => {
    ac.ctl = new AbortController(); const to = setTimeout(() => ac.ctl.abort(), 4000);
    try {
      const c = map.getCenter(), pl = ['de', 'fr', 'it'].includes(lang) ? lang : 'en';
      const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=5&lang=${pl}&lat=${c.lat.toFixed(1)}&lon=${c.lng.toFixed(1)}`, { signal: ac.ctl.signal });
      if (!r.ok || seq !== ac.seq) return;
      const j = await r.json(); if (seq !== ac.seq) return;
      const remote = (j.features || []).map(acPhoton).filter(Boolean);
      ac.items = acMerge(local, remote, 8); acRender(remote.length > 0);
    } catch (_) {} finally { clearTimeout(to); }
  }, 350);
}
const acLabel = it => it.kind === 'city' ? [it.name, CNAMES[it.cc] || it.cc].filter(Boolean).join(', ') : [it.name, it.sub].filter(Boolean).join(', ');
function acPick(i) {
  const it = ac.items[i], inp = ac.input; if (!it || !inp) return;
  const label = acLabel(it);
  const mode = inp.dataset.ac; acHide();
  if (mode === 'from' || mode === 'to') {
    rt[mode] = { lat: it.lat, lon: it.lon }; rt[mode + 'Txt'] = label; inp.value = label;
    try { inp.blur(); } catch (_) {}
    return;
  }
  const vm = /^via(\d)$/.exec(mode);
  if (vm && rt.vias[+vm[1]]) {                                           // a stop on the way picked from the list: coordinates known, no geocoding later
    rt.vias[+vm[1]] = { txt: label, ll: { lat: it.lat, lon: it.lon } }; inp.value = label;
    try { inp.blur(); } catch (_) {}
    return;
  }
  inp.value = label; try { inp.blur(); } catch (_) {}
  if (inp.id === 'startQ') { closeStart(); openSearch(); }
  closeSearch();
  map.setView([it.lat, it.lon], it.kind === 'city' || it.place ? 12 : 15);
  if (it.kind === 'station' && it.id) selectStation(it.id, true);
  else { L.popup().setLatLng([it.lat, it.lon]).setContent(`<div style="font-size:0.82rem;max-width:220px">${esc(label)}</div>`).openOn(map); autoClose(); }
}
function setAcNet(on) { acNet = !!on; store.set('efp_acnet', acNet); acUi(); acHide(); }
function acUi() { document.querySelectorAll('.ac-btn').forEach(b => { const on = (b.dataset.on === '1') === acNet; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
// INP: the keystroke paints first, the suggestion search runs right after (a phone needs 100+ ms to search 50k stations)
let acRaf = 0;
document.addEventListener('input', e => { if (e.target.matches && e.target.matches('input[data-ac]')) { const el = e.target; cancelAnimationFrame(acRaf); acRaf = requestAnimationFrame(() => setTimeout(() => acQuery(el), 0)); } });
document.addEventListener('keydown', e => {
  if (!ac.el || ac.el.hidden || e.target !== ac.input) return;
  const n = ac.items.length;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); ac.sel = ((ac.sel + 1 + (e.key === 'ArrowDown' ? 1 : -1) + (n + 1)) % (n + 1)) - 1;   // -1 (nothing) .. n-1
    acRender(!!ac.el.querySelector('.ac-foot')); ac.el.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter' && ac.sel >= 0) { e.preventDefault(); e.stopImmediatePropagation(); acPick(ac.sel); }
  else if (e.key === 'Escape') acHide();
}, true);
document.addEventListener('focusout', e => { if (e.target === ac.input) setTimeout(() => { if (document.activeElement !== ac.input) acHide(); }, 150); });
addEventListener('resize', () => acHide());
addEventListener('scroll', e => { if (ac.el && !ac.el.hidden && e.target !== ac.el) acHide(); }, true);
acUi();

// ════════════════════════════════════════════════════
// Tab / Panel management
// ════════════════════════════════════════════════════
// Tabs: map (no panel) | stations (List + Nearby section) | compare (Trip: Prices | Border run | Route) | car (My car). search / filter / station open from the map.
const PANEL_MAP = { search:'p-search', stations:'p-stations', compare:'p-compare', route:'p-route', car:'p-car', charge:'p-charge', filter:'p-filter', station:'p-station' };

function goTab(tab) {
  if (tab === 'map' && DESK.matches) tab = 'stations';   // desktop has no separate map tab
  activeTab = tab;
  clearStationUi(); stPrev = null;
  if (tab !== 'map' && tab !== 'stations') map.closePopup();   // a pump popup must not hang over the route or other tabs
  document.querySelectorAll('.tb').forEach(b => b.classList.remove('on'));
  document.querySelectorAll('.tb').forEach(b => b.removeAttribute('aria-current'));
  const tbEl = document.getElementById(`tb-${tab}`) || document.getElementById('tb-map');     // filter + search belong to the Map tab
  tbEl?.classList.add('on'); tbEl?.setAttribute('aria-current', 'page');
  if (tab !== 'search') document.getElementById('topbar')?.classList.remove('s-on');
  toggleMore(false);

  if (tab === 'map') { closePanel(); return; }

  Object.values(PANEL_MAP).forEach(pid => document.getElementById(pid)?.classList.remove('open'));
  const pid = PANEL_MAP[tab];
  if (pid) { document.getElementById(pid)?.classList.add('open'); document.body.classList.add('sheet'); curPanel = document.getElementById(pid); histPush(); setSheet(SHEET_DEFAULT[tab] || 'full'); }

  if (tab === 'route') renderRoute();
  if (tab === 'car') { track('mycar_opened'); vehLoad(); evAll(); }
  if (tab === 'charge') { vehLoad(); evAll(); }
  if (tab === 'stations') {
    rebuildList();
    if (myLat != null) showNearby();
  }
}

function openTrust() { document.getElementById('trust-overlay')?.classList.add('on'); document.querySelector('#trust-overlay .trust-dismiss')?.focus(); }
const stOpen = () => !!document.getElementById('p-station')?.classList.contains('open');   // the sheet is open for a pump or a charging post; stId only knows pumps
document.addEventListener('keydown', e => { const rb = e.target.closest?.('div[role=button][data-on-click]'); if (rb && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); rb.click(); } });   // div rows are real buttons for the keyboard too
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeStart(); closeTrust(); closeNav(); if (stOpen() && !DESK.matches) closeStation(true); } });
function closeTrust() {
  document.getElementById('trust-overlay')?.classList.remove('on');
  try { localStorage.setItem('efp_seen_trust_intro', '1'); } catch (_) {}
}

const DESK = window.matchMedia('(min-width:1000px)');
// Phones/tablets: a sheet covers the map, so selecting something closes it. Desktop: the sidebar stays.
function autoClose() { if (!DESK.matches && curPanel) setSheet('peek'); }

// Phones: the Back button closes an open sheet instead of leaving the site. One history entry marks "a sheet is open"; closing a sheet by hand removes it again.
let _histQuiet = false;
function histPush() { if (DESK.matches) return; try { if (!history.state || !history.state.efp) history.pushState({ efp: 1 }, ''); } catch (_) {} }
function histPop() { try { if (history.state && history.state.efp) { _histQuiet = true; history.back(); } } catch (_) {} }
addEventListener('popstate', () => {
  if (_histQuiet) { _histQuiet = false; return; }
  if (DESK.matches) return;
  if (stOpen()) closeStation(true); else if (curPanel) closePanel();
});
function closePanel() {
  clearStationUi(); stPrev = null; histPop();
  document.body.classList.remove('sheet', 'sheet-peek');
  curPanel = null;
  Object.values(PANEL_MAP).forEach(pid => document.getElementById(pid)?.classList.remove('open'));
  document.getElementById('bd').classList.remove('on');
  document.getElementById('topbar')?.classList.remove('s-on');
  document.querySelectorAll('.tb').forEach(b => b.classList.remove('on'));
  document.getElementById('tb-map')?.classList.add('on');
  activeTab = 'map';
}

// Only a deliberate gesture (tap or drag on the map) shrinks a full sheet — popup auto-pan or a flyTo finishing
// right after a tab tap used to collapse the Prices sheet to half height.
map.on('click dragstart', () => { if (!DESK.matches && curPanel && sheetState === 'full') setSheet('half'); });
map.on('click', () => { if (stOpen() && !DESK.matches) closeStation(true); });   // a tap on empty map dismisses the station sheet

// ── Draggable sheets: full / half / peek (phones & tablets). Drag the handle; swipe past peek to close. ──
let sheetState = 'full', curPanel = null;
const SHEET_DEFAULT = { stations:'half', search:'half', compare:'full', route:'full', car:'full', charge:'full', filter:'full' };
function sheetOffset(p, st) {
  const h = p.offsetHeight;
  if (st === 'full') return 0;
  if (st === 'half') return Math.max(0, h - Math.round(innerHeight * 0.46));
  // peek: handle + the station header (name, Go, ♥, share) for the station sheet; a fixed 124 px for the others
  const keep = p.id === 'p-station' ? 40 + (p.querySelector('.st-head')?.offsetHeight || 94) + 6 : 134;
  return Math.max(0, h - keep);
}
function setSheet(st) {
  const p = curPanel; if (!p) return;
  sheetState = st;
  p.dataset.sheet = st;
  handleHint();
  document.body.classList.toggle('sheet-peek', st === 'peek');
  p.style.setProperty('--sy', DESK.matches ? '0px' : sheetOffset(p, st) + 'px');
  document.getElementById('bd').classList.toggle('on', st === 'full' && !DESK.matches);
}
// One-time nudge of the handle, once the start screen is gone, so people learn the sheet can be dragged.
function handleHint() {
  if (DESK.matches) return;
  try {
    if (!localStorage.getItem('efp_start_seen') || localStorage.getItem('efp_handle_hint')) return;
    localStorage.setItem('efp_handle_hint', '1');
  } catch (_) { return; }
  setTimeout(() => { document.body.classList.add('hint-handle'); setTimeout(() => document.body.classList.remove('hint-handle'), 2600); }, 600);
}
Object.assign(I18N.en, { sheetToggle:'Expand or collapse the panel' });
Object.assign(I18N.sv, { sheetToggle:'Fäll ut eller ihop panelen' });
Object.assign(I18N.de, { sheetToggle:'Bereich ein- oder ausklappen' });
Object.assign(I18N.fr, { sheetToggle:'Déplier ou replier le panneau' });
Object.assign(I18N.es, { sheetToggle:'Expandir o contraer el panel' });
document.querySelectorAll('.panel').forEach(p => {
  const h = p.querySelector('.drag-handle');
  if (!h) return;
  // Chevron: one big tap target (48 x 40 px) that steps peek -> half -> full -> peek
  const tg = document.createElement('button');
  tg.type = 'button'; tg.className = 'sheet-toggle'; tg.setAttribute('data-i18n-aria', 'sheetToggle'); tg.setAttribute('aria-label', t('sheetToggle'));
  tg.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';
  tg.addEventListener('click', () => { curPanel = p; setSheet({ peek:'half', half:'full', full:'peek' }[sheetState] || 'half'); buzz(8); });
  h.appendChild(tg);
  // The drag zone is the handle plus the title row under it (never its buttons)
  const zones = [h, p.querySelector('.phead')].filter(Boolean);
  let y0 = 0, off0 = 0, t0 = 0, moved = false, cur = 0, tapToggles = false;
  const end = e => {
    if (!p.classList.contains('dragging')) return;
    p.classList.remove('dragging');
    if (!moved) { if (tapToggles) setSheet(sheetState === 'full' ? 'half' : 'full'); return; }   // tap on the handle toggles
    const v = (e.clientY - y0) / Math.max(1, Date.now() - t0);                     // px/ms, + = down
    const proj = cur + v * 180;                                                   // a flick carries further
    const cand = { full: 0, half: sheetOffset(p, 'half'), peek: sheetOffset(p, 'peek'), close: p.offsetHeight };
    let best = 'full', bd = 1e9;
    for (const [k, o] of Object.entries(cand)) { const d = Math.abs(proj - o); if (d < bd) { bd = d; best = k; } }
    if (best === 'close') closePanel(); else setSheet(best);
  };
  zones.forEach(z => {
    z.addEventListener('pointerdown', e => {
      if (DESK.matches || e.target.closest('button, a, input, select, textarea')) return;
      curPanel = p; y0 = e.clientY; t0 = Date.now(); moved = false; tapToggles = z === h;
      off0 = sheetOffset(p, sheetState); cur = off0;
      p.classList.add('dragging'); z.setPointerCapture(e.pointerId);
    });
    z.addEventListener('pointermove', e => {
      if (!p.classList.contains('dragging')) return;
      const dy = e.clientY - y0; if (Math.abs(dy) > 4) moved = true;
      cur = Math.min(p.offsetHeight, Math.max(0, off0 + dy));
      p.style.setProperty('--sy', cur + 'px');
    });
    z.addEventListener('pointerup', end);
    z.addEventListener('pointercancel', end);
  });
});
if (window.ResizeObserver) {
  const ro = new ResizeObserver(() => { if (curPanel && curPanel.classList.contains('open')) setSheet(sheetState); });
  document.querySelectorAll('.panel').forEach(p => ro.observe(p));
}

// ════════════════════════════════════════════════════
// Fun + useful: toast, vibration, fill-up cost, favourites, share, cheapest-in-view
// ════════════════════════════════════════════════════
let _toastT = null;
function toast(msg, ms = 3600) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg; el.classList.add('on');
  clearTimeout(_toastT); _toastT = setTimeout(() => el.classList.remove('on'), ms);
}
function buzz(ms = 18) { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms); } catch (_) {} }   // Chrome logs an error when vibrating before the first tap
function money(v, cur) {
  const x = cShow(v, cur);
  return `${x.v >= 100 ? Math.round(x.v) : dec(x.v.toFixed(2))} ${curLbl(x.cur)}`.trim();
}
function fillHtml(cp) {
  if (!cp || (cp.unit && cp.unit !== 'L') || !tank) return '';
  return `<div class="fill-line">${ico('pump', 'sm')} ${t('fillLine', { l: tank, c: '<b>' + money(cp.price * tank, cp.currency) + '</b>' })}</div>`;
}
// ── Country notes: stale-feed notice (meta.json status + newest_price_at / fetched_at) and neutral source-gap lines (meta.json source_gap, optional) ──
function ctyNote(cc) {
  const el = document.getElementById('cty-note'); if (!el) return;
  const m = (cc && metaCountries.find(c => c.country === cc)) || {};
  let h = '';
  const when = String(m.newest_price_at || m.fetched_at || '').slice(0, 10);
  if (m.status === 'stale' && when) h += `<div class="stale">${esc(t('staleCty', { c: CNAMES[cc] || cc, d: when }))}</div>`;
  if (m.station_count >= 50 && m.priced_count > 0 && m.priced_count / m.station_count < 0.7) h += `<div><b>${esc(CNAMES[cc] || cc)}</b>: ${esc(t('covLow', { p: Math.round(100 * m.priced_count / m.station_count), n: m.station_count }))}</div>`;   // locations-only countries (0 priced) have their own wording
  if (fFuel && data[cc]) {   // stations list this fuel but every price failed the plausibility check: say why the map shows no tags
    let n = 0, ok = false;
    for (const s of data[cc]) if ((s.prices || []).some(p => inFuel(p, fFuel))) { n++; if (minOf(s, fFuel)) { ok = true; break; } }
    if (n >= 5 && !ok) h += `<div><b>${esc(CNAMES[cc] || cc)}</b>: ${esc(t('fuelNoTrust', { n }))}</div>`;
  }
  if (Array.isArray(m.source_gap)) for (const g of m.source_gap) {
    if (!g || (g.fuel !== 'p95' && g.fuel !== 'diesel') || typeof g.median_pct !== 'number' || !isFinite(g.median_pct) || !(g.n > 0) || !g.primary || !g.other) continue;
    h += `<div>${esc(t('gapLine', { f: t(g.fuel === 'p95' ? 'gapP95' : 'gapDiesel'), n: g.n, o: g.other, p: g.primary, x: (g.median_pct > 0 ? '+' : '') + (+g.median_pct).toFixed(1) + '%' }))}</div>`;
  }
  if (cc === 'DE') {   // the meter's own rule (owner decision 2026-11-14): >= 2000 station-day checks, >= 95 % within 1 ct, median difference < 0.5 ct; withdraws itself when the numbers slip
    if (!rtAccData && !ctyNote.tried) { ctyNote.tried = true; rtAccLoad().then(ok => { if (ok) ctyNote(cc); else setTimeout(() => { ctyNote.tried = false; }, 60000); }); }   // a failed load is tried again a minute later, on the next country change
    const a = rtAccData;
    if (a && a.n >= 2000 && a.within_1ct_pct >= 95 && Math.abs(a.bias_median_ct) < 0.5) h += `<div>${esc(t('deVerified', { p: dec(String(a.within_1ct_pct)), n: a.n, d: a.days }))}</div>`;
  }
  try {
    const L = rtCycData && cc ? trdLines(rtCycData, cc) : [];
    if (L.length) {
      const when = l => new Date(2024, 0, 1 + l.wd).toLocaleDateString(lang, { weekday: 'long' }) + ' ' + t('trd_' + l.part);
      const x = L.length === 2 && L[0].wd === L[1].wd && L[0].part === L[1].part ? when(L[0]) : L.map(l => (l.fuel === 'p95' ? '95' : t('fuelOptDiesel')) + ': ' + when(l)).join(' · ');
      h += `<div>${esc(t('trdLine', { x }))}</div>`;
    }
  } catch (_) {}   // the cycles file is not loaded yet: nothing to say
  el.innerHTML = h;
}

Object.assign(I18N.en, { typeQ:'What drives your car?', typeIce:'Petrol or diesel', typeIceD:'Fuel prices, trip and route', typeHev:'Hybrid (no plug)', typeHevD:'Charges itself: fuel prices, trip and route', typePhev:'Plug-in hybrid', typePhevD:'Fuel and electricity: what is cheaper today?', typeEv:'Electric', typeEvD:'Charging: where, when and what it costs', carHev:'Hybrid (no plug)', mcGoCharge:'Charging, the electricity price and the results are in the Charge tab', mcIntro:'Tell us about your car: pick your model and we fill in the details.', mcSum_hev:'A hybrid without a plug charges itself while you drive, so there is nothing to charge or to compare. Fuel prices, Trip and Route work for your car. For plug-in hybrids and electric cars choose that type under My car.', tabCharge:'Charge', chIntro:'Where to charge today: at home, on the road, or drive on petrol?', chSetup:'Set your car in My car', chDay:'Your day', chToDay:'Battery level, distances and charges per week are in the Charge tab', wtcTitle:'Your Where-to-charge settings', wtcBody:'Where to charge today? is now part of My car. Import your car, prices, consumption log and distances from there? Nothing leaves your device.', wtcImport:'Import', wtcSkip:'Not now', wtcDone:'Imported. Check your car and prices below.', vehProfiles:'Typical profiles (no model)', evTom:'Distance tomorrow (km)', evTrip:'Round trip with a charging stop (km)', mcTripH:'Optional. Shows whether the trip works with one stop.', evStop:'Charging stop (hours)', xtTom:'Tomorrow', xtTomEnough:'{km} km needs about {need} kWh from the battery; it holds {have} kWh: enough, nothing to charge.', xtTomLong:'{km} km is more than one battery ({range} km on electricity). Charge on the way, or drive the rest on petrol.', xtTomCharge:'{km} km needs about {need} kWh from the battery; it holds {have} kWh. Charge about {short} kWh ({h} h, {cost}).', xtTrip:'Round trip with a charging stop', xtTripBatt:'The battery now covers about {km} km.', xtTripAc:'With a stop of {h} h at {kw} kW you can drive about {km} km on electricity.', xtTripDc:'With a fast-charging stop of {h} h at about {kw} kW you can drive about {km} km on electricity.', xtTripYes:'The {km} km trip works fully on electricity.', xtTripNoBev:'About {km} km are missing: roughly {kwh} kWh more, so plan a second stop.', xtTripNoPhev:'About {km} km are missing: they run on petrol, about {l} L ({cost}).', evWk:'Charges per week', mcWkH:'Used for the yearly estimate. Empty means 5 (an electric car: 2).', mcYear:'Per year: {w} charges a week (about {n} charges, half the year at summer and half at winter values) saves about {s} against petrol.', xtSpeed:'How fast can you charge?', xtSource:'Source', xtFull:'Full charge', xtKmH:'Added per hour', xtLimit:'Limited by your car\'s AC charger: {k} kW.', xtNoLimit:'Your car\'s AC charging power is not set (the field in Advanced settings), so the power of each source is shown as it is.', xtDc:'Fast charging 10 to 80 %', xtAvg:'Average power', xtMin:'Time', xtDcNote:'Your car\'s peak is {p} kW. The average over 10 to 80 % is about two thirds of the lower of the car\'s and the station\'s power: a rough estimate.', xtPub:'Public charging prices in Sweden', xtPubLine:'List prices of the big operators per kWh: AC {ac}, fast charging (DC) {dc} kr, checked {d}. No price per station.', xtLog:'Consumption log', xtLogH:'Enter what the socket (or wallbox) delivered and the kilometres you drove on electricity after that charge. With a few entries you get your real consumption.', xtLogKwh:'kWh at the socket', xtLogKm:'km on electricity', xtLogAdd:'Add to the log', xtDel:'Delete', xtSummer:'Summer', xtWinter:'Winter', xtLogRes:'Measured: summer {s}, winter {w} kWh per 100 km (needs at least 20 km per season).', xtLogUse:'Use {s} value ({v} kWh/100 km)', kmFind:'Find my municipality (price area, tax, grid fee)', kmGrid:'grid fee {g} öre/kWh', kmTax:'reduced energy tax', kmAttr:'Borders: SCB (CC0). Price areas and energy tax zone: Boio El, boio.se/el (CC BY 4.0). Grid fees: Energimarknadsinspektionen (Ei), operator per municipality: Boio El (CC BY 4.0). Only the municipality is saved, never your position.', kmNone:'No Swedish municipality found at your position.', kmErr:'Could not look up your municipality.', kmWait:'Looking up your position…', kmDenied:'Your position was not shared.', factoryReset:'Reset everything to factory settings', factoryConfirm:'Tap again to delete everything saved on this device', factoryHint:'Deletes your car, prices, favourites, language, appearance and all other settings saved on this device. Nothing is stored on a server.', mcSum_trustRef:'Petrol price: the national average for Sweden (EU Weekly Oil Bulletin, week of {d}){tax}. This is an estimate, because station prices near you are not up to date.', mcRefTax:', plus the petrol tax rise of {a} per litre since then', evSoc:'Battery level now (%)', mcSocH:'Optional. Empty means the battery is at its lowest level, so a full charge is counted.', evHold:'Hybrid-mode level (%)', mcHoldH:'Where a plug-in hybrid starts the engine and stops driving on the battery alone (an electric car: the reserve you keep). Empty means 10.',
  mcVerF:'The battery is already (nearly) full: there is nothing worth charging.', mcSum_f:'Your battery is at {s} %, close to full, so there is almost nothing to charge for {car}. Plugging in now would add very little.',
  mcCharge:'One charge {from}: about {kwh} kWh, {km} km on electricity, {cost} to charge, about {saved} saved against petrol{time}.', mcFromSoc:'from {s} %', mcFromEmpty:'from the lowest level to full', mcChargeTime:', about {h} h at {kw} kW',
  vehTank:'Tank size {l} L for the usual version, from the manufacturer ({s}). Other versions can differ.', vehTankR:'Tank size {l} L for the usual version, from the manufacturer ({s}). Versions range from {a} to {b} L.', mcVerC:'Close call: charging and filling up cost nearly the same once the effort of plugging in is counted.', mcSum_c:'Close call for {car}: about {e} per 100 km on electricity and {p} on petrol. The gain is too small to be sure, because prices and consumption are estimates. Charging is clearly worth the effort below about {w} per kWh (break-even {b}).', carEv:'Electric car', carConsEv:'Petrol use of a comparable petrol car (litres per 100 km)', mcConsHEv:'Which petrol car would you drive instead? Example: 7 means it uses 7 litres of petrol per 100 km.', vehEv:'Electric cars (manufacturer data)', vehElec2:'Hyundai electric',
  mcTypeH:'A plug-in hybrid runs on petrol and on a battery you charge from a socket. Plug-in hybrids and electric cars can be compared with petrol.', mcSum_notphev:'Electricity can be compared for plug-in hybrids and electric cars. Choose one of them under "What does your car run on?" if that is your car.',
  mcEvNote:'The petrol side is a comparable petrol car with the consumption you entered. Route planning for electric cars is not available yet.' });
Object.assign(I18N.sv, { typeQ:'Vad drivs din bil med?', typeIce:'Bensin eller diesel', typeIceD:'Bränslepriser, resa och rutt', typeHev:'Hybrid (utan sladd)', typeHevD:'Laddar sig själv: bränslepriser, resa och rutt', typePhev:'Laddhybrid', typePhevD:'Bränsle och el: vad är billigast idag?', typeEv:'Elbil', typeEvD:'Laddning: var, när och vad det kostar', carHev:'Hybrid (utan sladd)', mcGoCharge:'Laddning, elpriset och resultaten finns under fliken Ladda', mcIntro:'Berätta om din bil: välj modell så fyller vi i uppgifterna.', mcSum_hev:'En hybrid utan sladd laddar sig själv när du kör, så det finns inget att ladda eller jämföra. Bränslepriser, Resa och Rutt fungerar för din bil. För laddhybrider och elbilar väljer du den typen under Min bil.', tabCharge:'Ladda', chIntro:'Var ska jag ladda idag: hemma, på vägen eller köra på bensin?', chSetup:'Ange din bil under Min bil', chDay:'Din dag', chToDay:'Batterinivå, sträckor och laddningar per vecka finns under fliken Ladda', wtcTitle:'Dina inställningar från Var ladda idag', wtcBody:'Var ladda idag? är nu en del av Min bil. Vill du importera din bil, dina priser, din förbrukningslogg och dina sträckor därifrån? Inget lämnar din enhet.', wtcImport:'Importera', wtcSkip:'Inte nu', wtcDone:'Importerat. Kontrollera bil och priser nedan.', vehProfiles:'Typiska profiler (ingen modell)', evTom:'Sträcka imorgon (km)', evTrip:'Rundtur med laddstopp (km)', mcTripH:'Valfritt. Visar om turen går med ett stopp.', evStop:'Laddstopp (timmar)', xtTom:'Imorgon', xtTomEnough:'{km} km kräver ca {need} kWh från batteriet; det rymmer {have} kWh: räcker, inget att ladda.', xtTomLong:'{km} km är mer än ett batteri ({range} km på el). Ladda på vägen, eller kör resten på bensin.', xtTomCharge:'{km} km kräver ca {need} kWh från batteriet; det rymmer {have} kWh. Ladda ca {short} kWh ({h} h, {cost}).', xtTrip:'Rundtur med laddstopp', xtTripBatt:'Batteriet räcker nu ca {km} km.', xtTripAc:'Med ett stopp på {h} h vid {kw} kW kan du köra ca {km} km på el.', xtTripDc:'Med ett snabbladdningsstopp på {h} h vid ca {kw} kW kan du köra ca {km} km på el.', xtTripYes:'Turen på {km} km går helt på el.', xtTripNoBev:'Ca {km} km saknas: ungefär {kwh} kWh till, planera ett andra stopp.', xtTripNoPhev:'Ca {km} km saknas: de går på bensin, ca {l} L ({cost}).', evWk:'Laddningar per vecka', mcWkH:'Används för årsuppskattningen. Tomt betyder 5 (elbil: 2).', mcYear:'Per år: {w} laddningar i veckan (ca {n} laddningar, ett halvår med sommar- och ett halvår med vintervärden) sparar ca {s} mot bensin.', xtSpeed:'Hur snabbt kan du ladda?', xtSource:'Källa', xtFull:'Full laddning', xtKmH:'Tillförs per timme', xtLimit:'Begränsat av bilens AC-laddare: {k} kW.', xtNoLimit:'Bilens AC-laddeffekt är inte angiven (fältet i Avancerade inställningar), så varje källas effekt visas som den är.', xtDc:'Snabbladdning 10 till 80 %', xtAvg:'Medeleffekt', xtMin:'Tid', xtDcNote:'Bilens toppeffekt är {p} kW. Medelvärdet över 10 till 80 % är ungefär två tredjedelar av den lägre av bilens och stationens effekt: en grov uppskattning.', xtPub:'Publika laddpriser i Sverige', xtPubLine:'Listpriser hos de stora aktörerna per kWh: AC {ac}, snabbladdning (DC) {dc} kr, kontrollerat {d}. Inget pris per station.', xtLog:'Förbrukningslogg', xtLogH:'Ange vad uttaget (eller laddboxen) levererade och hur många kilometer du körde på el efter laddningen. Med några poster får du din riktiga förbrukning.', xtLogKwh:'kWh vid uttaget', xtLogKm:'km på el', xtLogAdd:'Lägg till i loggen', xtDel:'Ta bort', xtSummer:'Sommar', xtWinter:'Vinter', xtLogRes:'Uppmätt: sommar {s}, vinter {w} kWh per 100 km (kräver minst 20 km per säsong).', xtLogUse:'Använd {s}värdet ({v} kWh/100 km)', kmFind:'Hitta min kommun (elområde, skatt, nätavgift)', kmGrid:'nätavgift {g} öre/kWh', kmTax:'reducerad energiskatt', kmAttr:'Gränser: SCB (CC0). Elområden och energiskattezon: Boio El, boio.se/el (CC BY 4.0). Nätavgifter: Energimarknadsinspektionen (Ei), nätägare per kommun: Boio El (CC BY 4.0). Bara kommunen sparas, aldrig din position.', kmNone:'Ingen svensk kommun hittades vid din position.', kmErr:'Kunde inte slå upp din kommun.', kmWait:'Slår upp din position…', kmDenied:'Din position delades inte.', factoryReset:'Återställ allt till fabriksinställningar', factoryConfirm:'Tryck igen för att radera allt som sparats på den här enheten', factoryHint:'Raderar din bil, priser, favoriter, språk, utseende och alla andra inställningar som sparats på den här enheten. Inget lagras på någon server.', mcSum_trustRef:'Bensinpris: rikssnittet för Sverige (EU Weekly Oil Bulletin, vecka från {d}){tax}. Det är en uppskattning, eftersom stationspriserna nära dig inte är aktuella.', mcRefTax:', plus bensinskattehöjningen på {a} per liter sedan dess', evSoc:'Batterinivå nu (%)', mcSocH:'Valfritt. Tomt betyder att batteriet är på lägsta nivå, så en full laddning räknas.', evHold:'Nivå för hybridläge (%)', mcHoldH:'Där en laddhybrid startar motorn och slutar köra enbart på batteriet (elbil: reserven du sparar). Tomt betyder 10.',
  mcVerF:'Batteriet är redan (nästan) fullt: det finns inget som är värt att ladda.', mcSum_f:'Ditt batteri är på {s} %, nästan fullt, så det finns knappt något att ladda för {car}. Att ladda nu skulle ge mycket lite.',
  mcCharge:'En laddning {from}: ca {kwh} kWh, {km} km på el, {cost} att ladda, ca {saved} sparat mot bensin{time}.', mcFromSoc:'från {s} %', mcFromEmpty:'från lägsta nivå till full', mcChargeTime:', ca {h} h vid {kw} kW',
  vehTank:'Tankstorlek {l} L för den vanligaste versionen, från tillverkaren ({s}). Andra versioner kan skilja sig.', vehTankR:'Tankstorlek {l} L för den vanligaste versionen, från tillverkaren ({s}). Versionerna varierar från {a} till {b} L.', mcVerC:'Knappt: att ladda och att tanka kostar nästan lika mycket när man räknar in besväret med att ladda.', mcSum_c:'Knappt för {car}: ca {e} per 100 km på el och {p} på bensin. Vinsten är för liten för att vara säker, eftersom priser och förbrukning är uppskattningar. Det är tydligt värt besväret att ladda under ca {w} per kWh (break-even {b}).', carEv:'Elbil', carConsEv:'Bensinförbrukning hos en jämförbar bensinbil (liter per 100 km)', mcConsHEv:'Vilken bensinbil skulle du köra i stället? Exempel: 7 betyder att den drar 7 liter bensin per 100 km.', vehEv:'Elbilar (tillverkardata)', vehElec2:'Hyundai el',
  mcTypeH:'En laddhybrid går på bensin och på ett batteri du laddar i ett vägguttag. Laddhybrider och elbilar kan jämföras med bensin.', mcSum_notphev:'El kan jämföras för laddhybrider och elbilar. Välj en av dem under "Vad drivs din bil med?" om det är din bil.',
  mcEvNote:'Bensinsidan är en jämförbar bensinbil med den förbrukning du angett. Ruttplanering för elbilar finns inte ännu.' });
Object.assign(I18N.de, { typeQ:'Womit fährt dein Auto?', typeIce:'Benzin oder Diesel', typeIceD:'Spritpreise, Trip und Route', typeHev:'Hybrid (ohne Stecker)', typeHevD:'Lädt sich selbst: Spritpreise, Trip und Route', typePhev:'Plug-in-Hybrid', typePhevD:'Sprit und Strom: was ist heute günstiger?', typeEv:'Elektro', typeEvD:'Laden: wo, wann und was es kostet', carHev:'Hybrid (ohne Stecker)', mcGoCharge:'Laden, Strompreis und Ergebnisse findest du im Tab „Laden“', mcIntro:'Erzähl uns von deinem Auto: Wähle dein Modell, wir füllen die Angaben aus.', mcSum_hev:'Ein Hybrid ohne Stecker lädt sich beim Fahren selbst, es gibt also nichts zu laden oder zu vergleichen. Spritpreise, Trip und Route funktionieren für dein Auto. Für Plug-in-Hybride und Elektroautos wähle diesen Typ unter „Mein Auto“.', tabCharge:'Laden', chIntro:'Wo heute laden: zu Hause, unterwegs oder mit Benzin fahren?', chSetup:'Auto unter „Mein Auto“ einstellen', chDay:'Dein Tag', chToDay:'Akkustand, Strecken und Ladungen pro Woche findest du im Tab „Laden“', wtcTitle:'Deine Einstellungen aus „Wo laden?“', wtcBody:'„Wo laden heute?“ ist jetzt Teil von „Mein Auto“. Auto, Preise, Verbrauchslog und Strecken von dort übernehmen? Nichts verlässt dein Gerät.', wtcImport:'Übernehmen', wtcSkip:'Jetzt nicht', wtcDone:'Übernommen. Prüfe unten dein Auto und die Preise.', vehProfiles:'Typische Profile (ohne Modell)', evTom:'Strecke morgen (km)', evTrip:'Rundstrecke mit Ladestopp (km)', mcTripH:'Optional. Zeigt, ob die Strecke mit einem Stopp geht.', evStop:'Ladestopp (Stunden)', xtTom:'Morgen', xtTomEnough:'{km} km brauchen etwa {need} kWh aus dem Akku; er hält {have} kWh: reicht, nichts zu laden.', xtTomLong:'{km} km sind mehr als ein Akku ({range} km elektrisch). Unterwegs laden oder den Rest mit Benzin fahren.', xtTomCharge:'{km} km brauchen etwa {need} kWh aus dem Akku; er hält {have} kWh. Lade etwa {short} kWh ({h} h, {cost}).', xtTrip:'Rundstrecke mit Ladestopp', xtTripBatt:'Der Akku reicht jetzt etwa {km} km.', xtTripAc:'Mit einem Stopp von {h} h bei {kw} kW kommst du etwa {km} km elektrisch.', xtTripDc:'Mit einem Schnellladestopp von {h} h bei etwa {kw} kW kommst du etwa {km} km elektrisch.', xtTripYes:'Die {km} km gehen rein elektrisch.', xtTripNoBev:'Es fehlen etwa {km} km: rund {kwh} kWh mehr, plane einen zweiten Stopp.', xtTripNoPhev:'Es fehlen etwa {km} km: sie laufen mit Benzin, etwa {l} L ({cost}).', evWk:'Ladungen pro Woche', mcWkH:'Für die Jahresschätzung. Leer heißt 5 (Elektroauto: 2).', mcYear:'Pro Jahr: {w} Ladungen pro Woche (etwa {n} Ladungen, ein halbes Jahr mit Sommer- und ein halbes mit Winterwerten) sparen etwa {s} gegenüber Benzin.', xtSpeed:'Wie schnell kannst du laden?', xtSource:'Quelle', xtFull:'Volle Ladung', xtKmH:'Dazu pro Stunde', xtLimit:'Begrenzt durch das AC-Ladegerät deines Autos: {k} kW.', xtNoLimit:'Die AC-Ladeleistung deines Autos ist nicht gesetzt (Feld in den erweiterten Einstellungen), deshalb wird die Leistung jeder Quelle unverändert gezeigt.', xtDc:'Schnellladen 10 bis 80 %', xtAvg:'Mittlere Leistung', xtMin:'Zeit', xtDcNote:'Die Spitzenleistung deines Autos ist {p} kW. Der Mittelwert über 10 bis 80 % ist etwa zwei Drittel der niedrigeren Leistung von Auto und Säule: eine grobe Schätzung.', xtPub:'Öffentliche Ladepreise in Schweden', xtPubLine:'Listenpreise der großen Anbieter pro kWh: AC {ac}, Schnellladen (DC) {dc} kr, geprüft am {d}. Kein Preis pro Säule.', xtLog:'Verbrauchslog', xtLogH:'Trage ein, was die Steckdose (oder Wallbox) geliefert hat und wie viele Kilometer du danach elektrisch gefahren bist. Mit einigen Einträgen erhältst du deinen echten Verbrauch.', xtLogKwh:'kWh an der Steckdose', xtLogKm:'km elektrisch', xtLogAdd:'Ins Log eintragen', xtDel:'Löschen', xtSummer:'Sommer', xtWinter:'Winter', xtLogRes:'Gemessen: Sommer {s}, Winter {w} kWh pro 100 km (mindestens 20 km je Jahreszeit nötig).', xtLogUse:'{s}wert verwenden ({v} kWh/100 km)', kmFind:'Meine Gemeinde finden (Preiszone, Steuer, Netzentgelt)', kmGrid:'Netzentgelt {g} öre/kWh', kmTax:'ermäßigte Energiesteuer', kmAttr:'Grenzen: SCB (CC0). Preiszonen und Energiesteuerzone: Boio El, boio.se/el (CC BY 4.0). Netzentgelte: Energimarknadsinspektionen (Ei), Netzbetreiber je Gemeinde: Boio El (CC BY 4.0). Gespeichert wird nur die Gemeinde, nie dein Standort.', kmNone:'An deiner Position wurde keine schwedische Gemeinde gefunden.', kmErr:'Deine Gemeinde konnte nicht ermittelt werden.', kmWait:'Position wird ermittelt…', kmDenied:'Dein Standort wurde nicht freigegeben.', factoryReset:'Alles auf Werkseinstellungen zurücksetzen', factoryConfirm:'Nochmal tippen, um alles auf diesem Gerät Gespeicherte zu löschen', factoryHint:'Löscht dein Auto, Preise, Favoriten, Sprache, Darstellung und alle anderen auf diesem Gerät gespeicherten Einstellungen. Auf einem Server wird nichts gespeichert.', mcSum_trustRef:'Benzinpreis: der Landesdurchschnitt für Schweden (EU Weekly Oil Bulletin, Woche ab {d}){tax}. Das ist eine Schätzung, weil die Stationspreise in deiner Nähe nicht aktuell sind.', mcRefTax:', plus die Benzinsteuererhöhung von {a} pro Liter seitdem', evSoc:'Akkustand jetzt (%)', mcSocH:'Optional. Leer heißt: Der Akku ist auf dem niedrigsten Stand, es wird eine volle Ladung gerechnet.', evHold:'Hybridmodus-Schwelle (%)', mcHoldH:'Ab hier startet ein Plug-in-Hybrid den Motor und fährt nicht mehr nur mit dem Akku (Elektroauto: die Reserve, die du behältst). Leer heißt 10.',
  mcVerF:'Der Akku ist schon (fast) voll: Laden lohnt nicht.', mcSum_f:'Dein Akku steht bei {s} %, fast voll, deshalb gibt es bei {car} kaum etwas zu laden. Jetzt anstecken bringt sehr wenig.',
  mcCharge:'Eine Ladung {from}: etwa {kwh} kWh, {km} km mit Strom, {cost} zum Laden, etwa {saved} gespart gegenüber Benzin{time}.', mcFromSoc:'ab {s} %', mcFromEmpty:'vom niedrigsten Stand bis voll', mcChargeTime:', etwa {h} h bei {kw} kW',
  vehTank:'Tankgröße {l} L für die übliche Version, laut Hersteller ({s}). Andere Versionen können abweichen.', vehTankR:'Tankgröße {l} L für die übliche Version, laut Hersteller ({s}). Die Versionen reichen von {a} bis {b} L.', mcVerC:'Knapp: Laden und Tanken kosten fast gleich viel, wenn man den Aufwand des Ansteckens mitrechnet.', mcSum_c:'Knapp bei {car}: etwa {e} pro 100 km mit Strom und {p} mit Benzin. Der Vorteil ist zu klein, um sicher zu sein, weil Preise und Verbrauch Schätzwerte sind. Laden lohnt sich deutlich unter etwa {w} pro kWh (Break-even {b}).', carEv:'Elektroauto', carConsEv:'Benzinverbrauch eines vergleichbaren Benziners (Liter pro 100 km)', mcConsHEv:'Welchen Benziner würdest du stattdessen fahren? Beispiel: 7 heißt 7 Liter Benzin auf 100 km.', vehEv:'Elektroautos (Herstellerdaten)', vehElec2:'Hyundai elektrisch',
  mcTypeH:'Ein Plug-in-Hybrid fährt mit Benzin und mit einer Batterie, die du an der Steckdose lädst. Plug-in-Hybride und Elektroautos lassen sich mit Benzin vergleichen.', mcSum_notphev:'Strom lässt sich für Plug-in-Hybride und Elektroautos vergleichen. Wähle eines davon unter "Womit fährt dein Auto?", wenn das dein Auto ist.',
  mcEvNote:'Die Benzinseite ist ein vergleichbarer Benziner mit dem eingegebenen Verbrauch. Routenplanung für Elektroautos gibt es noch nicht.' });
// ── My car: optional profile (nothing is pre-filled). Tank litres reuse efp_tank, consumption reuses the Trip tab's trip.cons ──
let car = (v => v && typeof v === 'object' ? v : {})(store.get('efp_car', {}));
const CAR_FUEL = { petrol:'P95', hev:'P95', phev:'P95', ev:'P95', diesel:'DIESEL' };   // ev: the petrol side is a comparable petrol car
const isEl = ty => ty === 'phev' || ty === 'ev';   // cars that can be compared with electricity
function carInit() {
  for (const k of ['type', 'cons', 'batt', 'range', 'elec', 'eff', 'chg', 'acp']) { const e = document.getElementById('car-' + k); if (e) e.value = car[k] != null ? dec(String(car[k])) : ''; }
  const e = document.getElementById('car-tank'); if (e && car.tank) e.value = tank;
  carUi();
}
function carUi() {
  const ph = document.getElementById('car-phev'); if (ph) ph.style.display = isEl(car.type) ? '' : 'none';
  const p2 = document.getElementById('car-phev2'); if (p2) p2.style.display = isEl(car.type) ? '' : 'none';
  for (const [id, k] of [['car-cons', 'carCons'], ['h-cons', 'mcConsH']]) { const e = id === 'car-cons' ? document.querySelector('label[for="car-cons"]') : document.getElementById(id), key = car.type === 'ev' ? k + 'Ev' : k; if (e) { e.dataset.i18n = key; e.textContent = t(key); } }   // electric car: the field is the petrol use of a comparable petrol car
  renderCarCard(); evAll();
}
function carSet(k, raw) {
  if (k === 'batt' || k === 'range') { delete car.kwh100; delete car.kwhBasis; }   // a manual edit makes the catalogue consumption stale
  if (k === 'type') {
    if (CAR_FUEL[raw]) { car.type = raw; setFuel(null, CAR_FUEL[raw]); } else delete car.type;
  } else {
    if (k === 'eff') { delete ev.loss; store.set('efp_ev', ev); }      // one place for charging loss: the efficiency field wins over an older loss factor
    const v = String(raw).trim() === '' ? null : +String(raw).replace(',', '.');
    if (v === null) delete car[k];
    else if (!isFinite(v) || v <= 0 || (k === 'eff' && v > 100)) return;        // ignore NaN / negative / zero
    else {
      car[k] = v;
      if (k === 'tank') setTank(v);
      if (k === 'cons') { trip.cons = Math.min(20, Math.max(2, v)); tripSave(); }
      if (k === 'elec' && !car.elecCur) car.elecCur = homeDefaultCur();   // not the country pill: a price typed while Germany was selected used to be stored as EUR
      if (k === 'acp' && !car.acpCur) car.acpCur = homeDefaultCur();
    }
  }
  store.set('efp_car', car); carUi();
}
const ctyCc = () => fCountry || myCountry || centerCountry() || 'SE';
const CUR_DEF = { SE:'SEK', NO:'NOK', DK:'DKK', IS:'ISK', PL:'PLN', CZ:'CZK', HU:'HUF', RO:'RON', BG:'BGN', CH:'CHF', GB:'GBP', UK:'GBP' };   // used until meta.json has loaded, so a Swede never stores EUR
const ctyCur = () => { const cc = ctyCc(); return metaCountries.find(c => c.country === cc)?.currency || metaOf[cc]?.currency || CUR_DEF[cc] || 'EUR'; };
const homeDefaultCur = () => homeCur() || (lang === 'sv' ? 'SEK' : lang === 'de' || lang === 'fr' ? 'EUR' : ctyCur());   // where you live, not what you are looking at on the map
function curChoices() { return [...new Set(['EUR', ...Object.values(CUR_DEF), ...metaCountries.map(c => c.currency).filter(Boolean)])].sort(); }
function carCur(k, v) { car[k === 'elec' ? 'elecCur' : 'acpCur'] = v; store.set('efp_car', car); carUi(); }
function curSelFill(id, cur) { const el = $id(id); if (!el) return; const want = cur || homeDefaultCur(), list = curChoices(); if (!list.includes(want)) list.push(want);
  const sig = list.join() + '|' + want; if (el.dataset.sig === sig) return; el.dataset.sig = sig; el.innerHTML = list.map(c => `<option value="${c}"${c === want ? ' selected' : ''}>${c}</option>`).join(''); }
function renderCarCard() { mcStaticHelps(); mcSummary(); typeSync(); dcRender(); }
// What drives your car? Four cards (also on the start screen); the Charge tab only exists for cars that charge
const TYPE_CARDS = [['ice', 'typeIce', 'typeIceD', ['petrol', 'diesel']], ['hev', 'typeHev', 'typeHevD', ['hev']], ['phev', 'typePhev', 'typePhevD', ['phev']], ['ev', 'typeEv', 'typeEvD', ['ev']]];
function typePick(k) { if (k === 'ice') carSet('type', car.type === 'diesel' ? 'diesel' : 'petrol'); else carSet('type', k); chgAuto(); const e = $id('car-type'); if (e) e.value = car.type || ''; }
function typeSync() {
  for (const id of ['mc-type', 'st-type']) {
    const el = $id(id); if (!el) continue;
    el.innerHTML = TYPE_CARDS.map(([k, l, d, ts]) => `<button type="button" class="${ts.includes(car.type) ? 'on' : ''}" aria-pressed="${ts.includes(car.type)}" data-on-click="typePick('${k}')"><b>${esc(t(l))}</b><span>${esc(t(d))}</span></button>`).join('');
  }
  const charges = !car.type || isEl(car.type), tb = $id('tb-charge'); if (tb) tb.style.display = charges ? '' : 'none';
  const g = $id('mc-gochg'); if (g) g.hidden = !isEl(car.type);
  const d = $id('ch-day'); if (d) d.hidden = !isEl(car.type);
}

// ── Petrol or electricity? Cost per km on electricity vs petrol 95 (average of the 5 nearest priced stations) ──
// EV-PURE-BEGIN  (no DOM, no globals: extracted and tested by tools/test_ev_compare.js)
// kwh100 = kWh from the wall per 100 km, elec = price per kWh, cons = L/100 km on petrol, petrol = price per L (same currency), km = trip, elecKm = km the battery covers (0 = no limit)
// base = catalogue kWh/100 km (preferred: battery capacity is often gross); else battery / range, which overstates when the capacity is gross
function evKwh100(batt, range, loss, base) { const b = base > 0 ? base : batt > 0 && range > 0 ? batt / range * 100 : 0; return b > 0 && loss > 0 ? b * loss : null; }
function evCompare(o) {
  const heat = o.heat > 0 ? o.heat : 0;      // optional: cost per 100 km of the petrol the engine burns to heat the cabin while the battery is in use
  const e100 = o.kwh100 > 0 && o.elec > 0 ? o.kwh100 * o.elec + heat : null, p100 = o.cons > 0 && o.petrol > 0 ? o.cons * o.petrol : null;
  const r = { elec100: e100, petrol100: p100, breakEven: o.kwh100 > 0 && p100 != null ? Math.max(0, p100 - heat) / o.kwh100 : null, cheaper: null, pct: null, trip: null };
  if (e100 == null || p100 == null) return r;
  r.cheaper = Math.abs(e100 - p100) < p100 * 0.005 ? 'same' : e100 < p100 ? 'electric' : 'petrol';
  r.pct = r.cheaper === 'same' ? 0 : (1 - Math.min(e100, p100) / Math.max(e100, p100)) * 100;      // how much cheaper the winner is
  if (o.km > 0) {
    const eKm = o.elecKm > 0 ? Math.min(o.km, o.elecKm) : o.km;
    r.trip = { km: o.km, elec: eKm / 100 * e100 + (o.km - eKm) / 100 * p100, petrol: o.km / 100 * p100, elecKm: eKm, limited: eKm < o.km };
  }
  return r;
}
// list = [{km, price, tier}] (tier 2 = not verified, never used); the n nearest usable ones and their mean price
function evNearest(list, n) {
  const s = [...list].sort((a, b) => a.km - b.km), picked = s.filter(x => x.tier < 2).slice(0, n);
  const last = picked.length ? picked[picked.length - 1].km : Infinity;
  return { picked, avg: picked.length ? picked.reduce((a, x) => a + x.price, 0) / picked.length : null, setAside: s.filter(x => x.tier >= 2 && x.km <= last).length };
}
// EV-PURE-END
// TF-PURE-BEGIN  (no DOM, no globals: extracted and tested by tools/test_tariff.js)
// Home tariff, SEK per kWh EXCLUDING VAT unless a name says inc. Invoice structure: retail = spot + variable costs + markup - discount; grid = transfer + energy tax; monthly fees; VAT on all of it.
// The defaults are an example tariff until the owner replaces every number (the form says so).
// discUntil / feeUntil (YYYY-MM-DD, '' = never ends): discount and the waived retail fee apply to every month up to and including the month of that date (month granularity). retailFee = the fee once it is no longer waived.
// Checked against the Nov 2026 invoices (docs/INVOICE_CHECK_2026-11.md): varCost was 0.07, now 0.09458 (retailer's "rörliga kostnader", Nov); gridFee was 656, 668 until 27 Nov and 510 from 28 Nov (current rate used). The other fields matched to the öre.
const TF_DEFAULT = { area:'SE4', varCost:0.09458, markup:0.06, discount:0.06, discUntil:'2027-05-31', retailFee:39.2, feeUntil:'2027-05-31', transfer:0.2584, tax:0.36, gridFee:510, vat:25, kwh:500 };
function tfClean(raw) {
  const o = { ...TF_DEFAULT }; if (!raw || typeof raw !== 'object') return o;
  for (const k of Object.keys(TF_DEFAULT)) {
    if (k === 'area') { if (/^[A-Z]{2}[1-9]?$/.test(raw.area)) o.area = raw.area; continue; }
    if (k === 'discUntil' || k === 'feeUntil') { if (raw[k] === '' || /^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(raw[k])) o[k] = raw[k]; continue; }
    const v = Number(raw[k]); if (raw[k] != null && raw[k] !== '' && isFinite(v) && v >= 0 && (k !== 'vat' || v <= 100) && (k !== 'kwh' || v > 0)) o[k] = v;
  }
  return o;
}
// ym = 'YYYY-MM' of the month the price is for; without it the discount and the fee waiver are assumed to still apply
const tfOn = (until, ym) => !until || !ym || ym <= until.slice(0, 7);
const tfFixedKwh = (tf, ym) => (tf.markup - (tfOn(tf.discUntil, ym) ? tf.discount : 0) + tf.transfer + tf.tax) * (1 + tf.vat / 100);   // the part of one more kWh that does not depend on spot, inc VAT
const tfMarginal = (tf, spot, ym) => (spot + tf.varCost) * (1 + tf.vat / 100) + tfFixedKwh(tf, ym);        // inc VAT
const tfSpotFor = (tf, price, ym) => (price - tfFixedKwh(tf, ym)) / (1 + tf.vat / 100) - tf.varCost;       // inverse: the spot price that gives this marginal price
const tfMonthlyFee = (tf, ym) => ((tfOn(tf.feeUntil, ym) ? 0 : tf.retailFee) + tf.gridFee) * (1 + tf.vat / 100);   // inc VAT
const tfAllIn = (tf, spot, kwh, ym) => kwh > 0 ? tfMarginal(tf, spot, ym) + tfMonthlyFee(tf, ym) / kwh : null;
// Price file data/elpris.json (src/elpris.py, docs/ELPRIS_PIPELINE.md), schema 1, SEK/kWh ex VAT:
// { "schema":1, "updated":ISO, "source":"...", "areas": { "SE4": {
//     "today":{"date":"2026-11-06","sek":[24 hourly means, 23/25 on DST days]}, "tomorrow":{"date":..,"sek":[..]} | null,
//     "monthly":{"2022":[12 means or null], ..., "2026":[...]}, "partial":{"month":"2026-11","days":6} | null,
// } } }
// Anything else is treated as "no data". DST days (23/25 hours) are shown but their hour labels are approximate.
function elHourly(a) {
  if (!Array.isArray(a) || !a.length || a.some(x => typeof x !== 'number' || !isFinite(x))) return null;
  if (a.length % 24) return a; const k = a.length / 24, h = [];
  for (let i = 0; i < 24; i++) h.push(a.slice(i * k, (i + 1) * k).reduce((s, x) => s + x, 0) / k);
  return h;
}
// cheapest run of n consecutive hours starting at hour >= from
function elCheap(h, n, from = 0) {
  let best = null;
  for (let i = Math.max(0, from); i + n <= h.length; i++) { const m = h.slice(i, i + n).reduce((s, x) => s + x, 0) / n; if (!best || m < best.mean - 1e-12) best = { start: i, end: i + n, mean: m }; }
  return best;
}
// Level of the spot price = mean of the last 12 complete months (SE4 backtest 2024-26: error 25-38 % at 1-6 months ahead; the same calendar month of past years: 74 %, because the price level moves from year to year).
// monthly = { "2026": [12 means or null] }, partial = { month } | null  ->  mean SEK/kWh ex VAT, or null when there are not 12 consecutive complete months
function elLevel(monthly, partial) {
  const L = [];
  for (const y of Object.keys(monthly || {}).filter(k => /^\d{4}$/.test(k) && Array.isArray(monthly[k])).sort())
    for (let m = 0; m < 12; m++) { const v = monthly[y][m]; if (typeof v === 'number' && isFinite(v) && !(partial && partial.month === `${y}-${String(m + 1).padStart(2, '0')}`)) L.push({ i: +y * 12 + m, v }); }
  const t = L.slice(-12);
  return t.length === 12 && t[11].i - t[0].i === 11 ? t.reduce((s, x) => s + x.v, 0) / 12 : null;
}
// The n months from curYM ('YYYY-MM') on: { ym, n (months behind it), mean, low, high, far } in spot SEK/kWh ex VAT; no level = no data.
// Free forward prices were tested and rejected (Ei fixed-price offers: no better than the trailing level, docs/OUTLOOK_2026-12.md). Centre = the 12-month level, pulled towards `recent` ({mean} of the latest month known, prev = the last complete month, used for the unknown rest of the current month) with weight 0.5 next month, halving each month after (leave-one-year-out backtest 2024-26: a small gain at 1-2 months, none beyond).
// A seasonal shift of the centre made the out-of-sample error WORSE (32 % -> 43 %), so the centre is not shifted; only the band is seasonal and skewed upward (tools/calibrate_outlook.py):
// low/high = centre x 0.55 / 2.6 for target months Nov-Feb, x 0.4 / 1.7 otherwise = the range that about 9 of 10 past months fell inside (3 years of history, rough). far = 4+ months ahead: shown as a range, not a point.
// part = { ym, mean, days } | null: the current month so far (mean of the days published). The first row then blends it with the level by days known / days in month (band shifts with it) and carries known = days.
const EL_BAND = { w: [0.55, 2.6], s: [0.4, 1.7] }, EL_WIN = [10, 11, 0, 1], EL_W0 = 0.5, EL_WDEC = 0.5, EL_FAR = 4;
const elBand = m0 => EL_WIN.includes(m0) ? EL_BAND.w : EL_BAND.s;   // m0 = month index 0-11 of the month the price is for
function elOutlook(level, curYM, n, part, recent) {
  const out = []; let y = +curYM.slice(0, 4), m = +curYM.slice(5, 7); const ok = typeof level === 'number' && isFinite(level), rc = recent && isFinite(recent.mean) && recent.mean > 0 ? recent.mean : null, pv = recent && isFinite(recent.prev) && recent.prev > 0 ? recent.prev : null;
  for (let i = 0; i < n; i++, m++) {
    if (m > 12) { m = 1; y++; }
    const ym = `${y}-${String(m).padStart(2, '0')}`, bd = elBand(m - 1);
    let c = ok ? level : null;
    if (ok && rc != null && i >= 1) { const w = EL_W0 * Math.pow(EL_WDEC, i - 1); c = (1 - w) * level + w * rc; }
    else if (ok && i === 0 && pv != null) c = (1 - EL_W0) * level + EL_W0 * pv;   // the unknown rest of this month: like next month, towards the last complete month
    const r = { ym, n: ok ? 12 : 0, mean: c, low: ok ? c * bd[0] : null, high: ok ? c * bd[1] : null, far: i >= EL_FAR };
    if (ok && i === 0 && part && part.ym === ym && isFinite(part.mean) && part.days > 0) {
      const dim = new Date(y, m, 0).getDate(), k = Math.min(1, part.days / dim);
      r.mean = k * part.mean + (1 - k) * r.mean; r.low = k * part.mean + (1 - k) * r.low; r.high = k * part.mean + (1 - k) * r.high; r.known = Math.min(part.days, dim); r.dim = dim;
    }
    out.push(r);
  }
  return out;
}
// Probability that the spot price of a month ends ABOVE x, from its band (two-piece lognormal: median = mean, the band edges are the 5 % and 95 % points)
const elPhi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
function elProb(r, x) {
  if (!r || !(r.mean > 0) || !(r.low > 0) || !(r.high > r.mean) || !(r.low < r.mean) || !isFinite(x)) return null;
  if (!(x > 0)) return 1;
  return x >= r.mean ? 1 - elPhi(Math.log(x / r.mean) / (Math.log(r.high / r.mean) / 1.645)) : 1 - elPhi(-Math.log(r.mean / x) / (Math.log(r.mean / r.low) / 1.645));
}
// latest complete month with a value: monthly = { "2026": [12 means or null] }, partial = { month: 'YYYY-MM' } | null  ->  { ym, v } | null
function elLastMonth(monthly, partial) {
  const ys = Object.keys(monthly || {}).filter(k => /^\d{4}$/.test(k) && Array.isArray(monthly[k])).sort().reverse();
  for (const y of ys) for (let m = 11; m >= 0; m--) {
    const v = monthly[y][m], ym = `${y}-${String(m + 1).padStart(2, '0')}`;
    if (typeof v === 'number' && isFinite(v) && !(partial && partial.month === ym)) return { ym, v };
  }
  return null;
}
// Where to charge. Prices are SEK per kWh at the wall, inc VAT. be = the price at which petrol costs the same per km, ext = the external (public) charging price.
// Home beats an alternative priced x while the spot price is below tfSpotFor(tf, x); P comes from the month's band (elProb). rows = elOutlook rows.
function whRows(tf, rows, be, ext) {
  const pr = (r, x) => { if (!(x > 0)) return null; const q = elProb(r, tfSpotFor(tf, x, r.ym)); return q == null ? null : 1 - q; };
  return rows.map(r => ({ ym: r.ym, far: !!r.far, home: r.mean == null ? null : tfMarginal(tf, r.mean, r.ym), pPetrol: pr(r, be), pExt: pr(r, ext) }));
}
// Cheapest place per km at these prices: [{ k: 'home'|'ext'|'petrol', p }] cheapest first (a missing price is left out)
const whOrder = (home, ext, be) => [['home', home], ['ext', ext], ['petrol', be]].filter(x => x[1] > 0).map(([k, p]) => ({ k, p })).sort((a, b) => a.p - b.p);
// 'g' (>= 80 %), 'y' (50-80 %), 'r' (< 50 %) for the chance that home charging beats the alternative; null stays null
const whLevel = p => p == null ? null : p >= 0.8 ? 'g' : p >= 0.5 ? 'y' : 'r';
// TF-PURE-END
// PH-PURE-BEGIN  (no DOM, no globals: extracted and tested by tools/test_phev_blend.js)
// Plug-in hybrid: outside temperature and the blend of battery and petrol. Curve = docs/PHEV_TEMPERATURE_MODEL_2026-11-06.md (engineering synthesis, not Santa Fe measurements).
const PH_T = [-20, -15, -10, -5, 0, 5, 10, 15, 20, 25, 30, 35];
const PH_FE = [.45, .50, .58, .66, .74, .84, .92, .98, 1, .97, .90, .82];     // electric range factor if the heater is all electric
const PH_S = [.65, .60, .55, .45, .35, .20, 0, 0, 0, 0, 0, 0];                // share of the cold excess the engine heats instead of the battery
const PH_MPX = [-20, -10, 0, 10, 20, 30, 35], PH_MP = [1.20, 1.13, 1.08, 1.03, 1, 1.04, 1.07];   // petrol multiplier once the battery is empty
const PH_KHEAT = 0.2;                                                          // litres of petrol per kWh of heat the engine supplies
function phLerp(xs, ys, x) {
  if (x <= xs[0]) return ys[0]; if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
  let i = 0; while (x > xs[i + 1]) i++; return ys[i] + (ys[i + 1] - ys[i]) * (x - xs[i]) / (xs[i + 1] - xs[i]);
}
// T in C (null = unknown: no adjustment). v = 'pess' (engine never helps heating) | 'opt' (range factor +0.05) | undefined.
// f = electric-range factor, mEl = kWh multiplier while on battery, gk = extra litres/100 km per (kWh/100 km) while on battery, mp = petrol multiplier
function phevF(T, v) {
  if (T == null || !isFinite(T)) return { f: 1, mEl: 1, gk: 0, mp: 1 };
  const fe = phLerp(PH_T, PH_FE, T), s = phLerp(PH_T, PH_S, T), mE = 1 / fe, mp = phLerp(PH_MPX, PH_MP, T);
  if (v === 'pess') return { f: fe, mEl: mE, gk: 0, mp };
  const mEl = 1 + (mE - 1) * (1 - s), gk = (mE - 1) * s * PH_KHEAT;
  if (v === 'opt') { const f = Math.min(1, 1 / mEl + 0.05); return { f, mEl: 1 / f, gk, mp }; }
  return { f: 1 / mEl, mEl, gk, mp };
}
// One trip of d km from a full (or soc-share) battery. range = WLTP electric km, kwh100 = kWh/100 km at the wall, cons = L/100 km charge-sustaining, pKwh/pL = prices.
function phevBlend(o) {
  if (!(o.d > 0) || !(o.range > 0) || !(o.kwh100 > 0) || !(o.cons > 0)) return null;
  const x = phevF(o.T, o.v), R = o.range * x.f * (o.soc == null ? 1 : o.soc), e = Math.min(o.d, R), p = o.d - e;
  const kwh = e * o.kwh100 / 100 * x.mEl, litres = e * x.gk * o.kwh100 / 100 + p * o.cons * x.mp / 100;
  const cost = kwh * (o.pKwh || 0) + litres * (o.pL || 0);
  return { R, e, p, kwh, litres, cost, per100: cost / o.d * 100, share: e / o.d };
}
// A typical day of D km (daily distance exponential with mean D, charged every night): electric share = 1 - exp(-R/D)
function phevDay(o) {
  if (!(o.D > 0) || !(o.range > 0) || !(o.kwh100 > 0) || !(o.cons > 0)) return null;
  const x = phevF(o.T, o.v), R = o.range * x.f, share = 1 - Math.exp(-R / o.D);
  const ce = o.kwh100 * x.mEl / 100 * (o.pKwh || 0) + x.gk * o.kwh100 / 100 * (o.pL || 0), cp = o.cons * x.mp / 100 * (o.pL || 0);
  return { share, perKm: share * ce + (1 - share) * cp, day: o.D * (share * ce + (1 - share) * cp) };
}
// years = [[daily T...], ...] for one calendar month: mean cost per day over all days, and the cheapest/dearest single year (the curve is applied per day, then averaged)
function phevBand(o, years) {
  const ys = []; let n = 0, tot = 0;
  for (const a of years || []) {
    if (!a || !a.length) continue;
    let s = 0, sh = 0; for (const T of a) { const r = phevDay({ ...o, T }); if (!r) return null; s += r.day; sh += r.share; }
    ys.push({ day: s / a.length, share: sh / a.length }); n += a.length; tot += s;
  }
  if (!ys.length) return null;
  return { day: tot / n, low: Math.min(...ys.map(y => y.day)), high: Math.max(...ys.map(y => y.day)), share: ys.reduce((s, y) => s + y.share, 0) / ys.length };
}
// PH-PURE-END
const carKwh100 = loss => evKwh100(car.batt, car.range, car.kwhBasis === 'wall' ? 1 : loss, car.kwh100);   // a catalogue value stated from the mains (kwh_basis 'wall') already contains the charging loss
const EV_PUB = { SE: { p: 5.5, cur: 'SEK', asof: '2026-12-08' } };      // owner's default for external charging when no price is given (2026-12-08), shown as an assumption; was 5.8 (docs/EV_PRICE_SOURCES_2026-11-06.md: Hurbra roundup of SE public fast-charge list prices, 5.49-6.09 kr/kWh)
let ev = (v => v && typeof v === 'object' ? v : {})(store.get('efp_ev', {}));
function evSet(k, raw) {
  const v = String(raw).trim() === '' ? null : +String(raw).replace(',', '.');
  if (v === null) delete ev[k]; else if (!isFinite(v) || v <= 0 || (k === 'loss' && v < 1) || ((k === 'soc' || k === 'hold') && v >= 100) || (k === 'wk' && v > 21) || (k === 'tom' && v > 2000) || (k === 'trip' && v > 5000) || (k === 'stop' && v > 24)) { evRender(); return; } else ev[k] = v;
  if (k === 'pub') ev.pubCur = ctyCur();
  if (k.startsWith('dc')) ev.dcCur = ctyCur();
  store.set('efp_ev', ev); evAll();
}
function evSetMode(m) { ev.mode = m; store.set('efp_ev', ev); evAll(); }
function evSetHome(raw) { carSet('elec', raw); const e = $id('car-elec'); if (e) e.value = car.elec != null ? car.elec : ''; }
function evStations(cur) {
  const c = myLat != null ? { lat: myLat, lon: myLon, mine: true } : (g => ({ lat: g.lat, lon: g.lng, mine: false }))(map.getCenter());
  const dLat = 1.5, dLon = 1.5 / Math.max(0.2, Math.cos(c.lat * Math.PI / 180)), list = [];
  for (const arr of Object.values(data)) for (const s of arr) {
    if (!s.lat || !s.lon || Math.abs(s.lat - c.lat) > dLat || Math.abs(s.lon - c.lon) > dLon) continue;
    const p = minOf(s, 'P95'); if (!p || (p.unit && p.unit !== 'L') || p.currency !== cur) continue;
    const age = p.updated_at ? (Date.now() - tsDate(p.updated_at)) / 3600000 : null;
    list.push({ s, p, price: p.price, km: dist(c.lat, c.lon, s.lat, s.lon), tier: age != null && age > FRESH_H ? 2 : rtTier({ age, ps: s.ps, sus: suspectLow(s.country, p), stale: metaOf[s.country]?.status === 'stale' }) });   // a dated price over 36 h old is not verified
  }
  const res = { ...evNearest(list, 5), mine: c.mine }, ref = seRef(cur);   // Sweden has no dated station prices since the crowd source ended (2026-11): a station average clearly below the national figure is not trusted
  if (ref && (res.avg == null || res.avg < ref.price - 1)) { res.avgStations = res.avg; res.avg = ref.price; res.ref = ref; }
  return res;
}
// ── Drive card on the first page: fuel, charge at home, charge on the road, each with its limit ──
// DC-PURE-BEGIN  (no DOM, no globals: extracted and tested by tools/test_drive_card.js)
// o = { fuel: price per litre, cons: L/100 km (0 = electric car), kwh: kWh/100 km at the wall, home / road: price per kWh (null = unknown), lim: { fuel, home, road } own limits (null = automatic) }
// Automatic limits: electricity is worth it below the break-even price (cons * fuel / kwh); fuel is fine below the fuel price at which your cheaper electricity would break even.
// Electric car (no cons): home and road are each other's limit. Status per row: 'g' good, 'y' within 10 % of the limit, 'r' not worth it (null = no price).
function dcDecide(o) {
  const L = o.lim || {}, e = o.kwh > 0 ? o.kwh : 0, c = o.cons > 0 ? o.cons : 0, ok = v => v != null && v > 0;
  const be = e && c && ok(o.fuel) ? c * o.fuel / e : null, ref = ok(o.home) ? o.home : ok(o.road) ? o.road : null;
  const auto = c ? { fuel: e && ref != null ? ref * e / c : null, home: be, road: be } : { fuel: null, home: o.road, road: o.home };
  const lim = { fuel: ok(L.fuel) ? L.fuel : auto.fuel, home: ok(L.home) ? L.home : auto.home, road: ok(L.road) ? L.road : auto.road };
  const st = (v, l) => !ok(v) || !ok(l) ? null : v <= l * 0.9 ? 'g' : v <= l * 1.1 ? 'y' : 'r';   // near the limit: within 10 %
  return { lim, fuel: c ? st(o.fuel, lim.fuel) : null, home: st(o.home, lim.home), road: st(o.road, lim.road) };
}
// DC-PURE-END
Object.assign(I18N.en, { dcTitle:'Fuel or charge today?', dcFuel:'Fuel', dcHome:'Charge at home', dcRoad:'Charge on the road', dcNow:'Now {p}', dcFuelLim:'Fuel is only worth it below {x}', dcChgLim:'Worth it below {x}', dcSetHome:'Add your home price', dcSetRoad:'Add a road price', dcFg:'Fine to drive on fuel', dcFy:'Close call', dcFr:'Avoid fuel', dcCg:'Charge here', dcCy:'Close call', dcCr:'Skip', dcOwn:'My own limits', dcOwnH:'Leave empty for the automatic break-even. Same currency as the prices above.', dcAria:'Fuel or charge summary', dcXFuel:'Your car: {c} L/100 km on fuel, {k} kWh/100 km on electricity. Fuel is fine while it costs less than {x}; above that, charging at your cheapest electricity price costs less per km. Green: well under the limit. Yellow: within 10 %. Red: over it.', dcXChg:'Break-even: {c} L/100 km x {f} per litre / {k} kWh/100 km = {x} per kWh. Below it, every km is cheaper on electricity than on fuel. Green: at least 10 % below. Yellow: within 10 %. Red: above.', dcXEv:'Home and road charging are compared with each other: charge where it is cheaper. Green: at least 10 % cheaper than the other. Yellow: about equal. Red: dearer.', dcXOwn:'You set this limit yourself.', dcTap:'Tap a row to see how it is worked out' });
Object.assign(I18N.sv, { dcTitle:'Bränsle eller ladda idag?', dcFuel:'Bränsle', dcHome:'Ladda hemma', dcRoad:'Ladda på vägen', dcNow:'Nu {p}', dcFuelLim:'Bränsle lönar sig bara under {x}', dcChgLim:'Lönar sig under {x}', dcSetHome:'Lägg till ditt hempris', dcSetRoad:'Lägg till ett vägpris', dcFg:'Okej att köra på bränsle', dcFy:'Jämnt', dcFr:'Undvik bränsle', dcCg:'Ladda här', dcCy:'Jämnt', dcCr:'Hoppa över', dcOwn:'Mina egna gränser', dcOwnH:'Lämna tomt för automatisk break-even. Samma valuta som priserna ovan.', dcAria:'Sammanfattning bränsle eller ladda', dcXFuel:'Din bil: {c} l/100 km på bränsle, {k} kWh/100 km på el. Bränsle är okej så länge det kostar under {x}; över det är det billigare per km att ladda till ditt billigaste elpris. Grön: långt under gränsen. Gul: inom 10 %. Röd: över.', dcXChg:'Break-even: {c} l/100 km x {f} per liter / {k} kWh/100 km = {x} per kWh. Under det är varje km billigare på el än på bränsle. Grön: minst 10 % under. Gul: inom 10 %. Röd: över.', dcXEv:'Hemma och på vägen jämförs med varandra: ladda där det är billigast. Grön: minst 10 % billigare än den andra. Gul: ungefär lika. Röd: dyrare.', dcXOwn:'Du har satt den här gränsen själv.', dcTap:'Tryck på en rad för att se hur det räknas ut' });
Object.assign(I18N.en, {"chgDcChip": "Fast charging (CCS, CHAdeMO)", "chgFastPost": "Fast charging post", "chgConn": "Connectors"});
Object.assign(I18N.sv, {"chgDcChip": "Snabbladdning (CCS, CHAdeMO)", "chgFastPost": "Snabbladdstolpe", "chgConn": "Kontakter"});
Object.assign(I18N.de, {"chgDcChip": "Schnellladen (CCS, CHAdeMO)", "chgFastPost": "Schnellladesäule", "chgConn": "Stecker"});
Object.assign(I18N.fr, {"chgDcChip": "Recharge rapide (CCS, CHAdeMO)", "chgFastPost": "Borne de recharge rapide", "chgConn": "Connecteurs"});
Object.assign(I18N.es, {"chgDcChip": "Carga rápida (CCS, CHAdeMO)", "chgFastPost": "Punto de carga rápida", "chgConn": "Conectores"});
Object.assign(I18N.it, {"chgDcChip": "Ricarica rapida (CCS, CHAdeMO)", "chgFastPost": "Colonnina di ricarica rapida", "chgConn": "Connettori"});
Object.assign(I18N.nl, {"chgDcChip": "Snelladen (CCS, CHAdeMO)", "chgFastPost": "Snellaadpaal", "chgConn": "Connectors"});
Object.assign(I18N.en, {"dcAssume": "{p} (assumed)", "dcNoCar": "Pick your car in My car to see at a glance whether to fuel or charge, at home or on the road.", "dcNoCarBtn": "Pick my car", "dcNeed": "Add your car's fuel and electricity consumption in My car to see the verdict.", "dcNeedBtn": "Finish my car", "dcSFuel": "Fuel", "dcSHome": "Home", "dcSRoad": "Road", "dcMiniAria": "Fuel or charge: open the details"});
Object.assign(I18N.sv, {"dcAssume": "{p} (antaget)", "dcNoCar": "Välj din bil under Min bil för att se på ett ögonkast om du ska tanka eller ladda, hemma eller på vägen.", "dcNoCarBtn": "Välj min bil", "dcNeed": "Lägg till bilens bränsle- och elförbrukning under Min bil för att se domen.", "dcNeedBtn": "Slutför min bil", "dcSFuel": "Bränsle", "dcSHome": "Hemma", "dcSRoad": "Vägen", "dcMiniAria": "Bränsle eller ladda: öppna detaljerna"});
Object.assign(I18N.de, {"dcTitle": "Tanken oder laden heute?", "dcFuel": "Sprit", "dcHome": "Zu Hause laden", "dcRoad": "Unterwegs laden", "dcNow": "Jetzt {p}", "dcFuelLim": "Sprit lohnt sich nur unter {x}", "dcChgLim": "Lohnt sich unter {x}", "dcSetHome": "Heimpreis eintragen", "dcSetRoad": "Preis unterwegs eintragen", "dcFg": "Fahren mit Sprit ist okay", "dcFy": "Knapp", "dcFr": "Sprit meiden", "dcCg": "Hier laden", "dcCy": "Knapp", "dcCr": "Auslassen", "dcOwn": "Eigene Grenzen", "dcOwnH": "Leer lassen für den automatischen Break-even. Gleiche Währung wie die Preise oben.", "dcAria": "Zusammenfassung Tanken oder laden", "dcXFuel": "Dein Auto: {c} l/100 km mit Sprit, {k} kWh/100 km mit Strom. Sprit ist in Ordnung, solange er weniger als {x} kostet; darüber ist Laden zu deinem günstigsten Strompreis pro km billiger. Grün: deutlich unter der Grenze. Gelb: innerhalb von 10 %. Rot: darüber.", "dcXChg": "Break-even: {c} l/100 km x {f} pro Liter / {k} kWh/100 km = {x} pro kWh. Darunter ist jeder km mit Strom billiger als mit Sprit. Grün: mindestens 10 % darunter. Gelb: innerhalb von 10 %. Rot: darüber.", "dcXEv": "Laden zu Hause und unterwegs werden miteinander verglichen: lade dort, wo es billiger ist. Grün: mindestens 10 % billiger als das andere. Gelb: ungefähr gleich. Rot: teurer.", "dcXOwn": "Diese Grenze hast du selbst gesetzt.", "dcTap": "Tippe auf eine Zeile, um zu sehen, wie sie berechnet wird", "dcAssume": "{p} (angenommen)", "dcNoCar": "Wähle unter Mein Auto dein Auto, um auf einen Blick zu sehen, ob du tanken oder laden sollst, zu Hause oder unterwegs.", "dcNoCarBtn": "Mein Auto wählen", "dcNeed": "Trage unter Mein Auto den Spritverbrauch und den Stromverbrauch deines Autos ein, um das Ergebnis zu sehen.", "dcNeedBtn": "Auto vervollständigen", "dcSFuel": "Sprit", "dcSHome": "Zuhause", "dcSRoad": "Unterwegs", "dcMiniAria": "Tanken oder laden: Details öffnen"});
Object.assign(I18N.fr, {"dcTitle": "Carburant ou recharge aujourd'hui ?", "dcFuel": "Carburant", "dcHome": "Recharger à la maison", "dcRoad": "Recharger en route", "dcNow": "Maintenant {p}", "dcFuelLim": "Le carburant ne vaut le coup qu'en dessous de {x}", "dcChgLim": "Intéressant en dessous de {x}", "dcSetHome": "Ajouter votre prix à la maison", "dcSetRoad": "Ajouter un prix en route", "dcFg": "Rouler au carburant, c'est bon", "dcFy": "Serré", "dcFr": "Éviter le carburant", "dcCg": "Recharger ici", "dcCy": "Serré", "dcCr": "Passer", "dcOwn": "Mes propres limites", "dcOwnH": "Laissez vide pour le seuil de rentabilité automatique. Même devise que les prix ci-dessus.", "dcAria": "Résumé carburant ou recharge", "dcXFuel": "Votre voiture : {c} l/100 km au carburant, {k} kWh/100 km à l'électricité. Le carburant convient tant qu'il coûte moins de {x} ; au-delà, recharger à votre prix d'électricité le plus bas coûte moins cher par km. Vert : bien en dessous de la limite. Jaune : à moins de 10 %. Rouge : au-dessus.", "dcXChg": "Seuil de rentabilité : {c} l/100 km x {f} par litre / {k} kWh/100 km = {x} par kWh. En dessous, chaque km coûte moins cher à l'électricité qu'au carburant. Vert : au moins 10 % en dessous. Jaune : à moins de 10 %. Rouge : au-dessus.", "dcXEv": "La recharge à la maison et en route sont comparées entre elles : rechargez là où c'est moins cher. Vert : au moins 10 % moins cher que l'autre. Jaune : à peu près égal. Rouge : plus cher.", "dcXOwn": "Vous avez fixé cette limite vous-même.", "dcTap": "Touchez une ligne pour voir comment elle est calculée", "dcAssume": "{p} (supposé)", "dcNoCar": "Choisissez votre voiture dans Ma voiture pour voir d'un coup d'œil s'il vaut mieux faire le plein ou recharger, à la maison ou en route.", "dcNoCarBtn": "Choisir ma voiture", "dcNeed": "Ajoutez la consommation de carburant et d'électricité de votre voiture dans Ma voiture pour voir le verdict.", "dcNeedBtn": "Compléter ma voiture", "dcSFuel": "Carburant", "dcSHome": "Maison", "dcSRoad": "Route", "dcMiniAria": "Carburant ou recharge : ouvrir les détails"});
Object.assign(I18N.es, {"dcTitle": "¿Combustible o carga hoy?", "dcFuel": "Combustible", "dcHome": "Cargar en casa", "dcRoad": "Cargar en ruta", "dcNow": "Ahora {p}", "dcFuelLim": "El combustible solo compensa por debajo de {x}", "dcChgLim": "Compensa por debajo de {x}", "dcSetHome": "Añade tu precio en casa", "dcSetRoad": "Añade un precio en ruta", "dcFg": "Bien ir con combustible", "dcFy": "Muy justo", "dcFr": "Evita el combustible", "dcCg": "Carga aquí", "dcCy": "Muy justo", "dcCr": "Sáltalo", "dcOwn": "Mis propios límites", "dcOwnH": "Déjalo vacío para el punto de equilibrio automático. Misma moneda que los precios de arriba.", "dcAria": "Resumen combustible o carga", "dcXFuel": "Tu coche: {c} l/100 km con combustible, {k} kWh/100 km con electricidad. El combustible está bien mientras cueste menos de {x}; por encima, cargar a tu precio de electricidad más barato cuesta menos por km. Verde: muy por debajo del límite. Amarillo: a menos del 10 %. Rojo: por encima.", "dcXChg": "Punto de equilibrio: {c} l/100 km x {f} por litro / {k} kWh/100 km = {x} por kWh. Por debajo, cada km sale más barato con electricidad que con combustible. Verde: al menos un 10 % por debajo. Amarillo: a menos del 10 %. Rojo: por encima.", "dcXEv": "La carga en casa y en ruta se comparan entre sí: carga donde sea más barato. Verde: al menos un 10 % más barato que la otra. Amarillo: casi igual. Rojo: más caro.", "dcXOwn": "Has fijado este límite tú mismo.", "dcTap": "Toca una fila para ver cómo se calcula", "dcAssume": "{p} (supuesto)", "dcNoCar": "Elige tu coche en Mi coche para ver de un vistazo si conviene repostar o cargar, en casa o en ruta.", "dcNoCarBtn": "Elegir mi coche", "dcNeed": "Añade el consumo de combustible y de electricidad de tu coche en Mi coche para ver el veredicto.", "dcNeedBtn": "Completar mi coche", "dcSFuel": "Combustible", "dcSHome": "Casa", "dcSRoad": "Ruta", "dcMiniAria": "Combustible o carga: abrir los detalles"});
Object.assign(I18N.it, {"dcTitle": "Carburante o ricarica oggi?", "dcFuel": "Carburante", "dcHome": "Ricarica a casa", "dcRoad": "Ricarica in viaggio", "dcNow": "Ora {p}", "dcFuelLim": "Il carburante conviene solo sotto {x}", "dcChgLim": "Conviene sotto {x}", "dcSetHome": "Aggiungi il tuo prezzo a casa", "dcSetRoad": "Aggiungi un prezzo in viaggio", "dcFg": "Va bene viaggiare a carburante", "dcFy": "Al limite", "dcFr": "Evita il carburante", "dcCg": "Ricarica qui", "dcCy": "Al limite", "dcCr": "Salta", "dcOwn": "I miei limiti", "dcOwnH": "Lascia vuoto per il pareggio automatico. Stessa valuta dei prezzi sopra.", "dcAria": "Riepilogo carburante o ricarica", "dcXFuel": "La tua auto: {c} l/100 km a carburante, {k} kWh/100 km a elettricità. Il carburante va bene finché costa meno di {x}; oltre, ricaricare al tuo prezzo di elettricità più basso costa meno per km. Verde: ben sotto il limite. Giallo: entro il 10 %. Rosso: sopra.", "dcXChg": "Pareggio: {c} l/100 km x {f} al litro / {k} kWh/100 km = {x} per kWh. Sotto, ogni km costa meno a elettricità che a carburante. Verde: almeno il 10 % sotto. Giallo: entro il 10 %. Rosso: sopra.", "dcXEv": "La ricarica a casa e in viaggio sono confrontate tra loro: ricarica dove costa meno. Verde: almeno il 10 % più economica dell'altra. Giallo: più o meno uguale. Rosso: più cara.", "dcXOwn": "Hai impostato tu questo limite.", "dcTap": "Tocca una riga per vedere come viene calcolata", "dcAssume": "{p} (ipotizzato)", "dcNoCar": "Scegli la tua auto in La mia auto per vedere a colpo d'occhio se conviene fare rifornimento o ricaricare, a casa o in viaggio.", "dcNoCarBtn": "Scegli la mia auto", "dcNeed": "Aggiungi il consumo di carburante e di elettricità della tua auto in La mia auto per vedere il verdetto.", "dcNeedBtn": "Completa la mia auto", "dcSFuel": "Carburante", "dcSHome": "Casa", "dcSRoad": "Strada", "dcMiniAria": "Carburante o ricarica: apri i dettagli"});
Object.assign(I18N.nl, {"dcTitle": "Tanken of laden vandaag?", "dcFuel": "Brandstof", "dcHome": "Thuis laden", "dcRoad": "Onderweg laden", "dcNow": "Nu {p}", "dcFuelLim": "Brandstof loont alleen onder {x}", "dcChgLim": "Loont onder {x}", "dcSetHome": "Voeg je thuisprijs toe", "dcSetRoad": "Voeg een prijs onderweg toe", "dcFg": "Prima op brandstof rijden", "dcFy": "Nipt", "dcFr": "Vermijd brandstof", "dcCg": "Laad hier", "dcCy": "Nipt", "dcCr": "Overslaan", "dcOwn": "Mijn eigen grenzen", "dcOwnH": "Laat leeg voor het automatische break-evenpunt. Dezelfde valuta als de prijzen hierboven.", "dcAria": "Samenvatting tanken of laden", "dcXFuel": "Jouw auto: {c} l/100 km op brandstof, {k} kWh/100 km op stroom. Brandstof is prima zolang het minder kost dan {x}; daarboven is laden tegen je goedkoopste stroomprijs goedkoper per km. Groen: ruim onder de grens. Geel: binnen 10 %. Rood: erboven.", "dcXChg": "Break-even: {c} l/100 km x {f} per liter / {k} kWh/100 km = {x} per kWh. Eronder is elke km goedkoper op stroom dan op brandstof. Groen: minstens 10 % eronder. Geel: binnen 10 %. Rood: erboven.", "dcXEv": "Thuis en onderweg laden worden met elkaar vergeleken: laad waar het goedkoper is. Groen: minstens 10 % goedkoper dan het andere. Geel: ongeveer gelijk. Rood: duurder.", "dcXOwn": "Je hebt deze grens zelf ingesteld.", "dcTap": "Tik op een rij om te zien hoe die wordt berekend", "dcAssume": "{p} (aangenomen)", "dcNoCar": "Kies je auto bij Mijn auto om in één oogopslag te zien of je moet tanken of laden, thuis of onderweg.", "dcNoCarBtn": "Mijn auto kiezen", "dcNeed": "Voeg het brandstof- en stroomverbruik van je auto toe bij Mijn auto om de uitslag te zien.", "dcNeedBtn": "Mijn auto afmaken", "dcSFuel": "Brandstof", "dcSHome": "Thuis", "dcSRoad": "Onderweg", "dcMiniAria": "Tanken of laden: details openen"});
const dcOpen = new Set();
document.addEventListener('click', e => {
  const r = e.target.closest && e.target.closest('.dc-row[data-dcx]'); if (!r || e.target.closest('button')) return;
  const k = r.dataset.dcx, o = !dcOpen.has(k); o ? dcOpen.add(k) : dcOpen.delete(k); dcRender();
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.dc-row[data-dcx]')) { e.preventDefault(); e.target.click(); } });
function dcOpenCard() { goTab('stations'); setTimeout(() => $id('dc-card')?.scrollIntoView({ block: 'start' }), 300); }
function dcRender() {
  const el = $id('dc-card'), mini = $id('dc-mini'); if (!el) return;
  const miniOff = () => { if (mini) { mini.hidden = true; mini.innerHTML = ''; } };
  const hide = () => { el.hidden = true; el.innerHTML = ''; miniOff(); };
  const ask = (txt, btn) => { miniOff(); el.innerHTML = `<h3 class="dc-h">${esc(t('dcTitle'))}</h3><p class="ev-note">${esc(t(txt))}</p><button type="button" class="rt-lnk" data-on-click="goTab('car')">${esc(t(btn))}</button>`; el.hidden = false; };
  if (!car.type) return ask('dcNoCar', 'dcNoCarBtn');   // no car yet: recommend filling it in
  if (!isEl(car.type)) return hide();
  const bev = car.type === 'ev', cur = ctyCur(), cc = ctyCc(), kwh = carKwh100(evLoss());
  if (!(kwh > 0) || (!bev && !(car.cons > 0))) return ask('dcNeed', 'dcNeedBtn');
  let fuel = null; try { fuel = bev ? null : evStations(cur).avg; } catch (_) {}   // the map or data may not be ready yet
  if (!bev && fuel == null) return hide();
  const home = car.elec > 0 && (car.elecCur || cur) === cur ? car.elec : null;
  let road = null, asm = false;
  if (bev) { const ref = EV_PUB[cc]; road = ev.pub > 0 && ev.pubCur === cur ? ev.pub : ref && ref.cur === cur ? ref.p : null; asm = !(ev.pub > 0 && ev.pubCur === cur) && road != null; }   // an electric car can fast-charge: the list price of fast charging
  else {   // a plug-in hybrid charges on AC only: your own AC price, else the labelled AC assumption
    let df = null; try { df = RT_AC_DEF[cc]; } catch (_) {}
    const own = car.acp > 0 && (car.acpCur || cur) === cur ? car.acp : null;
    road = own != null ? own : df && df.cur === cur ? df.p : null; asm = own == null && road != null;
  }
  const lims = ev.dcCur === cur ? { fuel: ev.dcFuel, home: ev.dcHome, road: ev.dcRoad } : {};
  const d = dcDecide({ fuel, cons: bev ? 0 : car.cons, kwh, home, road, lim: lims });
  const row = (k, label, v, unit, assumed) => {
    const s = d[k], kind = k === 'fuel' ? 'F' : 'C', lim = d.lim[k];
    const badge = s ? `<b class="dc-b dc-${s}">${esc(t('dc' + kind + s))}</b>` : `<button type="button" class="rt-lnk" data-on-click="goTab('car')">${esc(t(k === 'home' ? 'dcSetHome' : 'dcSetRoad'))}</button>`;
    const note = lim != null && v != null ? t(k === 'fuel' ? 'dcFuelLim' : 'dcChgLim', { x: money(lim, cur) + '/' + unit }) : '';
    const own1 = ev.dcCur === cur && ev['dc' + k[0].toUpperCase() + k.slice(1)] > 0, why = t(bev ? 'dcXEv' : k === 'fuel' ? 'dcXFuel' : 'dcXChg', { c: dec(String(car.cons || 0)), k: dec(kwh.toFixed(1)), f: fuel != null ? money(fuel, cur) : '', x: lim != null ? money(lim, cur) : '' }) + (own1 ? ' ' + t('dcXOwn') : '');
    const pTxt = v != null ? money(v, cur) + '/' + unit : '';
    return `<div class="dc-w"><div class="dc-row" role="button" tabindex="0" aria-expanded="${dcOpen.has(k)}" title="${esc(why)}" data-dcx="${k}"><div><span class="dc-l">${esc(label)}</span>${v != null ? `<span class="dc-p">${esc(t('dcNow', { p: assumed ? t('dcAssume', { p: pTxt }) : pTxt }))}</span>` : ''}${note ? `<span class="dc-n">${esc(note)}</span>` : ''}</div>${badge}</div><p class="dc-x ev-note"${dcOpen.has(k) ? '' : ' hidden'}>${esc(why)}</p></div>`;
  };
  const inp = (k, id, name) => { const lk = name === 'dcFuel' ? 'fuel' : name === 'dcHome' ? 'home' : 'road'; return `<label for="${id}">${esc(t(name))}</label><input id="${id}" type="text" inputmode="decimal" autocomplete="off" placeholder="${d.lim[lk] != null ? dec(d.lim[lk].toFixed(2)) : ''}" value="${ev[k] > 0 && ev.dcCur === cur ? dec(String(ev[k])) : ''}" data-on-change="evSet('${k}',this.value)">`; };
  const ae = document.activeElement, keep = ae && el.contains(ae) ? ae.id : '';
  el.innerHTML = `<h3 class="dc-h">${esc(t('dcTitle'))}</h3>` + (bev ? '' : row('fuel', t('dcFuel'), fuel, 'L')) + row('home', t('dcHome'), home, 'kWh') + row('road', t('dcRoad'), road, 'kWh', asm)
    + `<p class="dc-n dc-tap">${esc(t('dcTap'))}</p><details class="dc-own"><summary>${esc(t('dcOwn'))}</summary><p class="ev-note">${esc(t('dcOwnH'))}</p>${bev ? '' : inp('dcFuel', 'dc-lf', 'dcFuel')}${inp('dcHome', 'dc-lh', 'dcHome')}${inp('dcRoad', 'dc-lr', 'dcRoad')}</details>`;
  el.hidden = false;
  if (mini) {   // one line on the map screen: ✓ good, ~ close call, ✕ not worth it, ? price missing
    const sym = { g: '✓', y: '~', r: '✕' }, it = (k, lab) => `<span class="dc-m dc-${d[k] || 'n'}">${esc(t(lab))} ${d[k] ? sym[d[k]] : '?'}</span>`;
    mini.innerHTML = (bev ? '' : it('fuel', 'dcSFuel')) + it('home', 'dcSHome') + it('road', 'dcSRoad'); mini.hidden = false;
  }
  if (keep) { const f = $id(keep); if (f) f.focus(); }
}
// ── My car clarity layer: tap-to-open help, the answer card and step status (display only: every number comes from the functions above and below) ──
const mcOpen = new Set();
function mcQ(k, body) {
  const o = mcOpen.has(k);
  return `<div class="mc-hq"><button type="button" class="mc-q" aria-expanded="${o}" aria-controls="hq-${k}" data-hq="${k}">${esc(t('hq_' + k))}</button><div class="mc-a" id="hq-${k}"${o ? '' : ' hidden'}>${body != null ? body : esc(t('ha_' + k))}</div></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.mc-q'); if (!b) return;
  const k = b.dataset.hq, p = document.getElementById('hq-' + k), o = b.getAttribute('aria-expanded') !== 'true';
  b.setAttribute('aria-expanded', String(o)); if (p) p.hidden = !o; o ? mcOpen.add(k) : mcOpen.delete(k);
});
function mcStaticHelps() { document.querySelectorAll('div[data-hq]').forEach(s => { if (s._l !== lang) { s.innerHTML = mcQ(s.dataset.hq); s._l = lang; } }); }
function mcGo(id) { const pn = $id(id)?.closest('.panel'); if (pn && !pn.classList.contains('open')) { goTab(pn.id === 'p-charge' ? 'charge' : 'car'); setTimeout(() => mcGo(id), 60); return; } let e = $id(id); if (!e || e.closest('[hidden]') || e.offsetParent === null) e = $id('car-type'); if (!e) return; e.scrollIntoView({ block: 'center' }); e.focus(); }
function tankPick(n) { const e = $id('car-tank'); if (e) e.value = n; carSet('tank', n); }
function evReset(k) { delete ev[k]; store.set('efp_ev', ev); evAll(); }
function tfUse(v) { carSet('elec', v); const e = $id('car-elec'); if (e) e.value = car.elec != null ? car.elec : ''; }
// MC-PURE-BEGIN  (no DOM, no globals: extracted and tested by tools/test_mycar_summary.js)
// o = { type: 'petrol'|'diesel'|'phev'|'ev'|undefined, missCar: [missing car fields], missElec: bool, cheaper: 'electric'|'petrol'|'same'|'close'|'full'|null }  ->  which sentence the answer card shows
function mcState(o) {
  if (!o.type) return 'nocar';
  if (o.type !== 'phev' && o.type !== 'ev') return 'notphev';
  if (o.cheaper) return o.cheaper;
  if (o.missCar && o.missCar.length) return 'needcar';
  return o.missElec ? 'needelec' : 'needpet';
}
// the step the driver should do next: 1 car, 2 electricity price, 3 petrol prices, 0 = nothing to do
function mcNext(o) { const s = mcState(o); return s === 'nocar' || s === 'needcar' ? 1 : s === 'needelec' ? 2 : s === 'needpet' ? 3 : 0; }
// gain = what 1 kWh is worth in petrol (the break-even price) minus the price paid, minGain = the least gain that is worth the effort of charging, band = the zone around it that is too close to call (docs/CLOSE_CALL.md)
function mcWorth(gain, minGain, band) {
  if (!isFinite(gain) || !(minGain >= 0) || !(band >= 0)) return null;
  return Math.abs(gain - minGain) < band ? 'close' : gain >= minGain ? 'worth' : 'not';
}
// share of the usable battery span that can still be charged. hold = level (%) where a plug-in hybrid starts the engine (an electric car: the reserve you keep), soc = battery level now (%).
// At or below the hold level the whole span is free (1); full battery = 0. Invalid input falls back to 10 % hold / empty battery.
function mcFree(soc, hold) {
  const h = hold >= 0 && hold < 100 ? hold : 10, s0 = soc >= 0 && soc <= 100 ? soc : 0;
  return (100 - Math.max(s0, h)) / (100 - h);
}
// National reference for petrol 95 when no station price can be trusted: the latest weekly average of the EU Weekly Oil Bulletin (EUR/l incl. taxes, Monday prices)
// converted with the ECB rate, plus every tax step that came into force after that Monday. eurs = weekly prices (oldest first), dates = their Mondays (YYYY-MM-DD),
// rate = local currency per EUR, today = YYYY-MM-DD, steps = [{ from: 'YYYY-MM-DD', add: per litre in local currency incl. VAT }]. -> { price, date, add } | null
function mcNationalRef(eurs, dates, rate, today, steps) {
  if (!Array.isArray(eurs) || !Array.isArray(dates) || !eurs.length || eurs.length > dates.length) return null;
  const i = eurs.length - 1, eur = eurs[i], d = dates[dates.length - eurs.length + i];
  if (!(eur > 0) || !(rate > 0) || typeof d !== 'string') return null;
  let add = 0; for (const s of steps || []) if (s.from > d && s.from <= today) add += s.add;
  return { price: eur * rate + add, date: d, add };
}
// Per year: charges a week, half the year at summer values and half at winter values (saveSummer / saveWinter = what one full charge saves against petrol).
function mcYear(saveSummer, saveWinter, perWeek) {
  if (!(perWeek > 0) || !isFinite(saveSummer) || !isFinite(saveWinter)) return null;
  return { charges: Math.round(perWeek * 52), sek: perWeek * 26 * (saveSummer + saveWinter) };
}
// Season of a log entry: by the outside temperature when it is known (below 10 C = winter), else by the month (November to March = winter). month = 1..12
function mcSeason(T, month) { return T != null && isFinite(T) ? (T < 10 ? 'winter' : 'summer') : (month >= 11 || month <= 3 ? 'winter' : 'summer'); }
// Log of charges [{ s: 'summer'|'winter', kwh (at the socket), km (on electricity) }] -> per season { n, km, kwh, per100 } (per100 needs at least 20 km)
function mcLogStats(log) {
  const out = {};
  for (const sn of ['summer', 'winter']) {
    let kwh = 0, km = 0, n = 0;
    for (const x of log || []) if (x && x.s === sn && x.kwh > 0 && x.km > 0) { kwh += x.kwh; km += x.km; n++; }
    out[sn] = { n, km, kwh, per100: km >= 20 ? kwh / km * 100 : null };
  }
  return out;
}
// Charging speed: the source power is limited by the car's AC limit (null = not known: the source power is shown as it is). kwhFull / kmFull = one full charge.
function mcSpeed(sourceKw, carKw, kwhFull, kmFull) {
  const kw = carKw > 0 ? Math.min(sourceKw, carKw) : sourceKw;
  return kw > 0 && kwhFull > 0 ? { kw, hours: kwhFull / kw, kmPerHour: kw * kmFull / kwhFull } : null;
}
// Fast charging 10 to 80 %: average power is about two thirds of the lower of the car's peak and the station's power (a rough estimate)
function mcDc(peakKw, stationKw, battKwh) {
  if (!(peakKw > 0) || !(stationKw > 0) || !(battKwh > 0)) return null;
  const kw = Math.min(peakKw, stationKw) * 0.66;
  return { kw, minutes: battKwh * 0.7 / kw * 60 };
}
// Point in a municipality ring [lat, lon, lat, lon, ...] and the municipality of a position in the Where-to-charge data (k: [{ c, n, a: [areas], t, g, p: [rings] }])
function mcInRing(r, la, lo) {
  let c = false; const n = r.length / 2; let j = n - 1;
  for (let i = 0; i < n; i++) {
    const yi = r[2 * i], xi = r[2 * i + 1], yj = r[2 * j], xj = r[2 * j + 1];
    if ((yi > la) !== (yj > la) && lo < (xj - xi) * (la - yi) / (yj - yi) + xi) c = !c;
    j = i;
  }
  return c;
}
function mcKommun(doc, la, lo) {
  const ks = (doc && doc.k) || [];
  for (const k of ks) { let c = false; for (const r of k.p) if (mcInRing(r, la, lo)) c = !c; if (c) return k; }
  // the simplified borders can miss a point on the coast: take the municipality with a border point within about 2.5 km
  let best = null, bd = 0.025 * 0.025;
  for (const k of ks) for (const r of k.p) for (let i = 0; i < r.length; i += 2) {
    const dy = r[i] - la, dx = (r[i + 1] - lo) * Math.cos(la * Math.PI / 180), d = dy * dy + dx * dx;
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}
// Tomorrow: needShare = the distance as a share of the electric range of one full battery span, haveShare = the share still in the battery above the hold level.
// short = the share to charge (never more than the free span); enough = no charging needed; tooLong = more than one full battery.
function mcTomorrow(needShare, haveShare) {
  if (!(needShare > 0) || !(haveShare >= 0)) return null;
  const free = Math.max(0, 1 - haveShare);
  return { enough: needShare <= haveShare, tooLong: needShare > 1, short: Math.min(Math.max(0, needShare - haveShare), free) };
}
// Round trip with one charging stop: the battery covers haveKm, the stop adds addKwh (limited by the free span) at kmPerKwh. -> { kmAll, ok, shortKm, shortKwh }
function mcTrip(tripKm, haveKm, addKwh, kmPerKwh) {
  if (!(tripKm > 0) || !(haveKm >= 0) || !(addKwh >= 0) || !(kmPerKwh > 0)) return null;
  const kmAll = haveKm + addKwh * kmPerKwh, shortKm = Math.max(0, tripKm - kmAll);
  return { kmAll, ok: shortKm === 0, shortKm, shortKwh: shortKm / kmPerKwh };
}
// Where-to-charge settings (its page links here with them in the address fragment) -> My car. p = { v: 1, car: preset id, model: cars.json id, cv: { usable, kw, hold, elS, elW, lS, lW }, soc, home (SEK/kWh incl. VAT, only when typed),
// area, komm, taxRed, grid, tomorrow, trip, perWeek, log: [{ s, kwh, km }] }. Every number is range-checked; anything odd is left out. Nothing is applied here.
const WTC_PRESET = { santafe: 'hyundai-santa-fe-1-6-t-gdi-plug-in-hybrid-253-hp-4wd', phev_s: 'profile-phev-s', phev: 'profile-phev-m', phev_l: 'profile-phev-l', bev_s: 'profile-ev-s', bev: 'profile-ev-m', bev_l: 'profile-ev-l' };
function mcWtc(p) {
  if (!p || typeof p !== 'object' || p.v !== 1) return null;
  const nn = (x, lo, hi) => typeof x === 'number' && isFinite(x) && x >= lo && x <= hi ? x : null, cv = p.cv && typeof p.cv === 'object' ? p.cv : {};
  const model = typeof p.model === 'string' && /^[a-z0-9_]{1,40}$/.test(p.model) ? (p.model === 'hyundai_santa_fe_phev_mx5' ? WTC_PRESET.santafe : p.model.replace(/_/g, '-')) : null;
  const vehId = model || (typeof p.car === 'string' && Object.prototype.hasOwnProperty.call(WTC_PRESET, p.car) ? WTC_PRESET[p.car] : null);
  const type = typeof p.car === 'string' && p.car.startsWith('bev') ? 'ev' : 'phev';
  const usable = nn(cv.usable, 1, 200), elS = nn(cv.elS, 5, 80), car = { batt: usable, kwh100: elS, cons: nn(cv.lS, 1, 30), chg: nn(cv.kw, 1, 50) };
  if (usable && elS) car.range = Math.round(usable / elS * 100);
  const ev = { hold: nn(cv.hold, 1, 60), soc: nn(p.soc, 1, 99), tom: nn(p.tomorrow, 1, 2000), trip: nn(p.trip, 1, 5000), wk: nn(p.perWeek, 1, 21) };
  const log = (Array.isArray(p.log) ? p.log : []).filter(x => x && (x.s === 'summer' || x.s === 'winter') && nn(x.kwh, 0.5, 150) && nn(x.km, 1, 800)).slice(-60).map(x => ({ s: x.s, kwh: x.kwh, km: x.km }));
  return { vehId, type, car, ev, home: nn(p.home, 0.1, 20), area: typeof p.area === 'string' && /^SE[1-4]$/.test(p.area) ? p.area : null, komm: typeof p.komm === 'string' && /^\d{4}$/.test(p.komm) ? p.komm : null,
    taxRed: p.taxRed === true, grid: nn(p.grid, 1, 100), log };
}
// MC-PURE-END
// ── Where to charge: tariff x outlook x external price x petrol break-even (pure parts: whRows, whOrder, whLevel in TF-PURE) ──
// Reservoirs in southern Norway against the normal level (data/hydro.json, src/hydro.py): only a risk note, never a number in the outlook (weak link, see docs/OUTLOOK_2026-12.md)
const hy = { st: 'idle', j: null, at: 0 };
function hyLoad() {
  if (hy.st === 'loading' || (hy.st !== 'idle' && Date.now() - hy.at < 6 * 36e5)) return;
  hy.st = 'loading';
  fetch('hydro.json').then(r => r.ok ? r.json() : Promise.reject()).then(j => { hy.j = j && j.schema === 1 && j.areas && typeof j.areas === 'object' ? j : null; hy.st = hy.j ? 'ok' : 'none'; })
    .catch(() => { hy.st = 'none'; }).finally(() => { hy.at = Date.now(); if (carPanelOpen()) evAll(); });
}
function hyRisk() {                       // { pts, date } when NO2 is 15 points or more below the normal level for the week and the file is at most 21 days old; only for the southern price areas
  const d = hy.j && hy.j.areas.NO2, age = hy.j ? (Date.now() - Date.parse(hy.j.date)) / 864e5 : Infinity;
  return ['SE3', 'SE4'].includes(tf.area) && d && typeof d.diff === 'number' && d.diff <= -0.15 && age <= 21 ? { pts: Math.round(-d.diff * 100), date: String(hy.j.date).slice(0, 10) } : null;
}
function whExt() {                        // external (public) charging price per kWh in SEK: your own, else the labelled default for Sweden
  try { const o = acpNow(); if (o && o.cur === TF_CUR) return { p: o.p, own: true }; } catch (_) {}
  try { const d = RT_AC_DEF.SE; if (d) return { p: d.p, own: false }; } catch (_) {}
  return null;
}
function whCalc() {                       // null unless: an electric car, SEK, the price file, and the petrol break-even of the answer card are all there
  if (!isEl(car.type) || ctyCur() !== TF_CUR || !_mcAns || !_mcAns.r) return null;
  const rs = epRows(), be = _mcAns.r.breakEven > 0 ? _mcAns.r.breakEven : null; if (!rs || be == null) return null;
  const x = whExt(), ext = x ? x.p : null, sp = epSpot(), home = sp ? tfMarginal(tf, sp.v, nowYM()) : null, own = car.elec > 0 && (car.elecCur || TF_CUR) === TF_CUR ? car.elec : null;
  return { be, ext, extOwn: !!(x && x.own), home, own, k100: _mcAns.kwh100 > 0 ? _mcAns.kwh100 : null, rows: whRows(tf, rs, be, ext), order: whOrder(home, ext, be), hydro: hyRisk() };
}
const whPct = p => p == null ? '–' : p >= 0.995 ? '>99 %' : p < 0.005 ? '<1 %' : Math.round(p * 100) + ' %';
function whCardHtml(w) {                  // the answer card: where it is cheapest now, how long that holds, and what to do about a stale own price
  const P = k => `<p>${esc(k)}</p>`, o = w.order.map(x => `${t('wh_' + x.k)} ${money(x.p, TF_CUR)}`).join(' < '), r6 = w.rows.slice(0, 6).filter(r => r.pPetrol != null);
  let h = w.order.length > 1 ? P(t('whNow', { x: o }) + (w.ext != null && w.ext > w.be ? ' ' + t('whExtDear', { e: money(w.ext, TF_CUR) }) : '')) : '';
  if (r6.length) {
    const n = r6.filter(r => whLevel(r.pPetrol) === 'g').length, worst = r6.reduce((a, r) => r.pPetrol < a.pPetrol ? r : a, r6[0]);
    h += P(n === r6.length ? t('whAll', { m: r6.length }) : n === 0 ? t('whNone', { m: r6.length }) : t('whSome', { n, m: r6.length, mo: monLabel(worst.ym, true), p: whPct(worst.pPetrol) }));
  }
  if (w.hydro) h += P(t('whHydro', { p: w.hydro.pts, d: w.hydro.date }));
  if (w.own != null && w.home != null && Math.abs(w.home - w.own) / w.home >= 0.1) h += P(t(w.own < w.home ? 'whOwnLow' : 'whOwnHigh', { o: money(w.own, TF_CUR), h: money(w.home, TF_CUR), c: w.k100 ? cTxt(w.home * w.k100, TF_CUR, 0) : '' }));
  return h;
}
function whHtml(w) {                      // step 4: the same, month by month
  if (!w) return '';
  const cell = p => p == null ? '<td>–</td>' : `<td><span class="dc-m dc-${whLevel(p)}">${esc(whPct(p))}</span></td>`;
  return `<span class="mc-lbl">${esc(t('whTitle'))}</span>` + whCardHtml(w) + `<p class="ev-note">${esc(t(w.extOwn ? 'whExtOwn' : 'whExtDef', { p: money(w.ext, TF_CUR) }))}</p>`
    + `<table class="ev-tbl wide"><tr><th>${esc(t('whCol0'))}</th><th>${esc(t('whCol1'))}</th><th>${esc(t('whCol2'))}</th><th>${esc(t('whCol3'))}</th></tr>`
    + w.rows.slice(0, 6).map(r => `<tr><td>${esc(monLabel(r.ym))}</td><td>${esc(r.home == null ? '–' : money(r.home, TF_CUR))}</td>${cell(r.pPetrol)}${cell(r.pExt)}</tr>`).join('') + '</table>'
    + `<p class="ev-note">${esc(t('whWhy'))}</p>`;
}
Object.assign(I18N.en, { whTitle:'Where to charge', wh_home:'home', wh_ext:'external charger', wh_petrol:'petrol (equivalent per kWh)', whNow:"Cheapest per km at today's prices: {x}.", whExtDear:'External charging at {e} per kWh costs more than petrol per km, so skip it unless time matters.',
  whAll:'Home charging should stay cheaper than petrol for the next {m} months (at least an 80 % chance each month).', whNone:'Home charging may not beat petrol in any of the next {m} months (under 80 % chance each).', whSome:'Home charging beats petrol with at least an 80 % chance in {n} of the next {m} months. The weakest is {mo} ({p}).',
  whOwnLow:"The home price you entered ({o} per kWh) is lower than your tariff gives at today's spot price ({h}), so 100 km on electricity costs about {c}, not what the answer above says. The figures in this block use the tariff.", whOwnHigh:"The home price you entered ({o} per kWh) is higher than your tariff gives at today's spot price ({h}), so 100 km on electricity costs about {c}. The figures in this block use the tariff.",
  whExtDef:'External charging: {p} per kWh, an assumption (our default when no price is given). Enter your own in My car, Advanced settings.', whExtOwn:'External charging: {p} per kWh, your own setting.', whCol0:'Month', whCol1:'Home', whCol2:'Home beats petrol', whCol3:'Home beats external',
  whHydro:'Reservoirs in southern Norway are {p} points below the normal level for this time of year (week of {d}). In 2022 to 2026 low reservoirs went together with higher prices in southern Sweden over the next three months, but the link is weak. Read it as a warning: the high end of the range is more likely.',
  whWhy:'The chances come from the range of past months, not from a forecast of the market. Green: at least 80 %, amber: 50 to 80 %, red: under 50 %. Home price includes VAT, grid fee and tax from your tariff.' });
Object.assign(I18N.sv, { whTitle:'Var ska jag ladda', wh_home:'hemma', wh_ext:'extern laddare', wh_petrol:'bensin (motsvarande per kWh)', whNow:'Billigast per km med dagens priser: {x}.', whExtDear:'Extern laddning för {e} per kWh kostar mer än bensin per km, så hoppa över den om inte tiden är viktig.',
  whAll:'Hemmaladdning bör förbli billigare än bensin de närmaste {m} månaderna (minst 80 % chans varje månad).', whNone:'Hemmaladdning slår kanske inte bensin någon av de närmaste {m} månaderna (under 80 % chans per månad).', whSome:'Hemmaladdning slår bensin med minst 80 % chans {n} av de närmaste {m} månaderna. Svagast är {mo} ({p}).',
  whOwnLow:'Hempriset du angav ({o} per kWh) är lägre än vad din tariff ger vid dagens börspris ({h}), så 100 km på el kostar cirka {c}, inte det svaret ovan säger. Siffrorna i det här avsnittet utgår från tariffen.', whOwnHigh:'Hempriset du angav ({o} per kWh) är högre än vad din tariff ger vid dagens börspris ({h}), så 100 km på el kostar cirka {c}. Siffrorna i det här avsnittet utgår från tariffen.',
  whExtDef:'Extern laddning: {p} per kWh, ett antagande (vårt standardvärde när inget pris anges). Ange ditt eget i Min bil, Avancerade inställningar.', whExtOwn:'Extern laddning: {p} per kWh, din egen inställning.', whCol0:'Månad', whCol1:'Hemma', whCol2:'Hemma slår bensin', whCol3:'Hemma slår extern',
  whHydro:'Vattenmagasinen i södra Norge ligger {p} procentenheter under normal nivå för årstiden (vecka med datum {d}). 2022 till 2026 följde låga magasin med högre priser i södra Sverige de följande tre månaderna, men sambandet är svagt. Se det som en varning: den övre delen av intervallet är mer sannolik.',
  whWhy:'Chanserna bygger på hur tidigare månader har varierat, inte på en prognos av marknaden. Grönt: minst 80 %, gult: 50 till 80 %, rött: under 50 %. Hempriset inkluderar moms, nätavgift och skatt enligt din tariff.' });
let _mcAns = null;       // set by evRender0: the already computed figures the answer card reads
const mcPay = (a, u) => t(a.mode === 'home' ? 'mcYouPay' : a.mode === 'fc' ? 'mcPayFc' : a.assumed ? 'mcPayAssume' : 'mcPayPub', { u });   // says where the per-kWh price comes from
function mcSummary() {
  const el = $id('mc-summary'); if (!el || !carPanelOpen()) return;
  const a = _mcAns || {}, phev = isEl(car.type), cur = a.cur || ctyCur(), r = a.r || {};
  for (const id of ['mc-s2', 'ev-card']) { const e = $id(id); if (e) e.hidden = !phev; }
  { const d = $id('mc-details'); if (d) d.hidden = !phev; }   // tariff, outlook and the charging settings only for cars that charge   // an empty profile shows only the answer card, step 1 and the settings
  curSelFill('car-cur', car.elecCur); { const w = $id('h-elec-w'); if (w) { const hi = car.elec > 0 && (car.elecCur || homeDefaultCur()) === 'EUR' && car.elec > 1.5; w.hidden = !hi; } }
  const ef = $id('car-eff'); if (ef) ef.placeholder = Math.round(100 / evLoss());
  const cg = $id('car-chg'); if (cg) cg.placeholder = VEH_AC[car.veh] || ''; const ap = $id('car-acp'); if (ap) ap.placeholder = ctyCc() === 'SE' ? '5.50' : ''; curSelFill('car-cur2', car.acpCur);
  const o = { type: car.type, missCar: a.missCar || [], missElec: !!a.missElec, cheaper: r.cheaper || null };
  const s = mcState(o), v = car.veh && _veh?.by[car.veh], nx = mcNext(o);
  const my = v ? t('mcYour', { m: v.model || vehName(v) }) : t('mcYourCar');
  const c0 = x => cTxt(x, cur, cShow(1, cur).cur === 'EUR' ? 1 : 0), P = k => `<p>${esc(k)}</p>`;
  const FLD = { Batt: 'car-batt', Range: 'car-range', Cons: 'car-cons' };
  let h = '', btn = '', fine = '', res = false;
  if (s === 'nocar' && _vehNo) h = P(t('mcBev', { m: vehName(_vehNo) }));
  else if (s === 'nocar') { h = P(t('mcSum_nocar')); btn = ['veh-q', 'mcBtn_car']; }
  else if (s === 'needcar') { h = P(t('mcSum_needcar', { x: o.missCar.map(mcMissTxt).join(', ') })); btn = [FLD[o.missCar[0]], 'mcBtn_fill']; }
  else if (s === 'needelec') { h = P(t('mcSum_needelec')); btn = ['car-elec', 'mcBtn_elec']; }
  else if (s === 'needpet') h = P(t('mcSum_needpet'));
  else if (s === 'notphev') h = P(t(car.type === 'hev' ? 'mcSum_hev' : 'mcSum_notphev') + (car.type === 'petrol' && a.petrolOnly != null ? ' ' + t('mcSum_petrolOnly', { p: c0(a.petrolOnly) }) : ''));
  else {
    res = true;
    const vars = { car: my, e: c0(r.elec100), p: c0(r.petrol100), b: money(r.breakEven, cur), w: r.worthBelow > 0 ? money(r.worthBelow, cur) : '', s: Math.round(ev.soc || 0) };
    h = P(t(s === 'electric' ? 'mcSum_e' : s === 'petrol' ? 'mcSum_p' : s === 'close' ? 'mcSum_c' : s === 'full' ? 'mcSum_f' : 'mcSum_s', vars) + ' ' + mcPay(a, money(a.elec, cur))) + (a.T != null ? P(t('mcSum_cold', { t: Math.round(a.T) })) : '') + (a.year && a.year.sek > 0 ? P(t('mcYear', { w: a.perWeek, n: a.year.charges, s: c0(a.year.sek) })) : '') + (r.charge && r.charge.kwh >= 0.5 ? P(t('mcCharge', { from: r.charge.soc > 0 ? t('mcFromSoc', { s: Math.round(r.charge.soc) }) : t('mcFromEmpty'), kwh: r.charge.kwh.toFixed(1), km: Math.round(r.charge.km), cost: r.charge.cost != null ? c0(r.charge.cost) : '–', saved: r.charge.saved != null ? c0(r.charge.saved) : '–', time: r.charge.hours != null ? t('mcChargeTime', { h: r.charge.hours.toFixed(1), kw: r.charge.kw }) : '' })) : '') + (car.type === 'ev' ? P(t('mcEvNote')) : '');
    if (a.wh) h += whCardHtml(a.wh);
    fine = a.ref ? t('mcSum_trustRef', { d: a.ref.date, tax: a.ref.add > 0 ? t('mcRefTax', { a: a.ref.add.toFixed(2) }) : '' }) : t('mcSum_trust');
  }
  if (_vehNo && s !== 'nocar') h = P(t('mcBev', { m: vehName(_vehNo) })) + h;
  if (nx && nx < 4 && s !== 'notphev' && !(_vehNo && s === 'nocar')) fine = t('mcProg', { n: nx, x: t('mcProgX' + nx) });
  el.className = 'mc-sum' + (res ? '' : ' wait');
  el.innerHTML = h + (btn ? `<button type="button" class="mc-btn" data-on-click="mcGo('${btn[0]}')">${esc(t(btn[1]))}</button>` : '') + (fine ? `<p class="mc-fine">${esc(fine)}</p>` : '');
  const stt = (id, cls, key) => { const e = $id(id); if (e) { e.className = 'mc-st ' + cls; e.textContent = key ? t(key) : ''; } };
  const car1 = !!car.type && !o.missCar.length;
  stt('mc-st1', car1 ? 'done' : 'todo', car1 ? 'mcSt_done' : 'mcSt_todo');
  stt('mc-st2', o.missElec || a.assumed ? 'todo' : 'done', o.missElec ? 'mcSt_todo' : a.assumed ? 'mcSt_assumed' : 'mcSt_done');
  stt('mc-st3', res ? 'done' : '', res ? 'mcSt_ready' : 'mcSt_wait');
  const ch = []; if (ev.km) ch.push(t('mcNmKm')); if (car.eff) ch.push(t('mcNmEff')); if (cardPct > 0) ch.push(t('mcNmCard'));
  const as = $id('mc-adv-sum'); if (as) as.textContent = ch.length ? t('mcAdvChg', { x: ch.join(', ') }) : t('mcAdvStd');
}
function evPatch(el, html, fid) {         // inputs are patched in place so keyboard focus survives; the skeleton (html without values) decides when to rebuild
  if (!el) return;
  const sk = html.replace(/ value="[^"]*"/g, '');
  if (sk !== el._sk) { el.innerHTML = html; el._sk = sk; if (fid) $id(fid)?.focus(); }
  else { const tpl = document.createElement('div'); tpl.innerHTML = html; for (const i of tpl.querySelectorAll('input')) { const o = $id(i.id); if (o && o.value !== i.value) o.value = i.value; } }
}
const MC_HOLD_DEF = 10;   // % hold level when none is set (the generic profile of the Where-to-charge research)
const MC_MIN_SEK = 0.30, MC_BAND_SEK = 0.45;   // per kWh, Where-to-charge research (RESEARCH_2026-11-18.md); the same figures in every currency via the ECB rate
function mcMinGain(cur) { const a = rateOf('SEK'), b = rateOf(cur), k = cur === 'SEK' ? 1 : a > 0 && b > 0 ? b / a : 0; return k > 0 ? { min: MC_MIN_SEK * k, band: MC_BAND_SEK * k } : null; }
function evRender() { _mcAns = null; evRender0(); mcSummary(); }
function evRender0() {
  const el = $id('ev-in'), el2 = $id('ev-in2'), stEl = $id('ev-st'); if (!el || !carPanelOpen()) return;
  const ae = document.activeElement, fid = ae && el.contains(ae) ? ae.id : '', fid2 = ae && el2?.contains(ae) ? ae.id : '', vEl = $id('ev-v'), mxEl = $id('ev-mix'), mxFid = ae && mxEl.contains(ae) ? ae.id : '', mxVal = mxFid && ae.tagName === 'INPUT' ? ae.value : null; vEl.innerHTML = ''; stEl.innerHTML = '';   // the answer card is the only live region; the inputs are patched in place, the mix block is rebuilt and its focus restored by id
  const cc = ctyCc(), cur = ctyCur(), phev = isEl(car.type), bev = car.type === 'ev', nm = CNAMES[cc] || cc, c0 = x => cTxt(x, cur, cShow(1, cur).cur === 'EUR' ? 1 : 0);
  if (!phev) {
    el.innerHTML = ''; el._sk = null; if (el2) { el2.innerHTML = ''; el2._sk = null; } mxEl.innerHTML = '';
    if (car.type === 'petrol') { const s0 = evStations(cur); _mcAns = { cur, petrolOnly: car.cons > 0 && s0.avg != null ? car.cons * s0.avg : null }; }
    return;
  }
  tmpEnsure();
  const st = evStations(cur), loss = evLoss(); _evP = st.avg != null ? { avg: st.avg, cur } : null;
  const fcOk = cur === TF_CUR && !!fcPrice(), mode = ev.mode === 'fc' && !fcOk ? (car.elec ? 'home' : 'pub') : ev.mode || (car.elec ? 'home' : 'pub'), ref = EV_PUB[cc];
  let elec = null, price = '', hint = '', assumed = false;
  if (mode === 'home') { elec = car.elec && (car.elecCur || cur) === cur ? car.elec : null; }
  else if (mode === 'fc') { const fp = fcPrice(), sp = epSpot(), now = sp && sp.k === 'days' ? tfMarginal(tf, sp.v, nowYM()) : null; elec = fp.p; hint = `<p class="ev-note">${esc(t('evFcNote', { m: monLabel(fp.ym, true), p: money(fp.p, TF_CUR) }) + (now != null ? ' ' + t('evFcNow', { p: money(now, TF_CUR) }) : ''))}</p>`; }
  else {
    const own = ev.pub && ev.pubCur === cur ? ev.pub : null, def = ref && ref.cur === cur ? ref : null;
    elec = own || (def ? def.p : null); assumed = !own && !!def; price = elec != null ? elec : '';
    const old = def && (Date.now() - Date.parse(def.asof)) / 864e5 > 90;
    hint = own ? '' : def ? `<p class="ev-note${old ? ' ev-warn' : ''}">${esc(t('evAssume', { p: money(def.p, cur), d: def.asof }) + (old ? ' ' + t('evOld') : ''))}</p>` : `<p class="ev-note">${esc(t('evNoRef', { c: nm }))}</p>`;
  }
  const kwh100 = carKwh100(loss), km = ev.km || 100, tn = tmpNow();
  const px = phevF(tn.T, bev ? 'pess' : undefined), rng = car.range * RT_REAL;   // electric car: the engine never helps with heating      // one electric-range base everywhere: RT_REAL of the WLTP figure, times the temperature factor
  // both sides at the same temperature: battery side with its kWh multiplier and heating petrol, petrol side with its cold multiplier
  const r = evCompare({ kwh100: kwh100 * px.mEl, elec, cons: car.cons * px.mp, petrol: st.avg, km, heat: kwh100 ? px.gk * kwh100 * (st.avg || 0) : 0, elecKm: car.range && !bev ? rng * px.f : 0 });
  if (r.cheaper && r.cheaper !== 'same' && r.breakEven != null && elec != null) {   // a small gain is not worth the effort of plugging in: too close to call
    const mg = mcMinGain(cur);
    if (mg) { r.worthBelow = r.breakEven - mg.min - mg.band; if (mcWorth(r.breakEven - elec, mg.min, mg.band) === 'close') r.cheaper = 'close'; }
  }
  const kwAc = car.chg > 0 ? car.chg : VEH_AC[car.veh] || (_veh && _veh.by[car.veh] && _veh.by[car.veh].ac_kw) || null;   // your own value, else the catalogue's
  const perCharge = (T, phi) => {   // one charge of the share phi of the battery span at outside temperature T: what it adds, costs and saves against petrol
    const x = phevF(T, bev ? 'pess' : undefined), km1 = rng * x.f * phi, kwh1 = km1 * kwh100 * x.mEl / 100;
    const e100 = elec != null ? kwh100 * x.mEl * elec + x.gk * kwh100 * (st.avg || 0) : null, p100 = st.avg != null && car.cons > 0 ? car.cons * x.mp * st.avg : null;
    return { km: km1, kwh: kwh1, cost: elec != null ? kwh1 * elec : null, saved: e100 != null && p100 != null ? km1 / 100 * (p100 - e100) : null };
  };
  let full = null, year = null; const plan = {};
  if (rng > 0 && kwh100 > 0) {   // one charge from the battery level now down to the hold level
    const c1 = perCharge(tn.T, mcFree(ev.soc, ev.hold));
    r.charge = { ...c1, soc: ev.soc > 0 ? ev.soc : 0, hours: kwAc > 0 ? c1.kwh / kwAc : null, kw: kwAc };
    if (r.cheaper && ev.soc > 0 && c1.kwh < 0.5) r.cheaper = 'full';   // nothing worth plugging in for
    full = perCharge(tn.T, 1);   // a full charge, for the speed tables
    full.kwhWall = car.range * kwh100 / 100;   // the whole battery at the wall (WLTP range x consumption): charging time must not use the motorway/temperature-reduced range
    const sS = perCharge(20, 1).saved, sW = perCharge(0, 1).saved;
    year = mcYear(sS, sW, ev.wk > 0 ? ev.wk : bev ? 2 : 5);
    const phi = mcFree(ev.soc, ev.hold), spanKm = full.km, spanKwh = full.kwh;
    if (ev.tom > 0 && spanKm > 0) {   // tomorrow's distance
      const d = mcTomorrow(ev.tom / spanKm, 1 - phi);
      if (d) plan.tom = { km: ev.tom, needKwh: ev.tom / spanKm * spanKwh, haveKwh: (1 - phi) * spanKwh, shortKwh: d.short * spanKwh, enough: d.enough, tooLong: d.tooLong, spanKm,
        hours: kwAc > 0 ? d.short * spanKwh / kwAc : null, cost: elec != null ? d.short * spanKwh * elec : null };
    }
    if (ev.trip > 0 && spanKm > 0) {   // round trip with one stop: fast charging for electric cars that have a DC peak, else the car's AC power
      const v = car.veh && _veh && _veh.by[car.veh], dc = bev && v && v.dc_kw > 0 && car.batt > 0 ? mcDc(v.dc_kw, 150, car.batt) : null, hrs = ev.stop > 0 ? ev.stop : 1, pw = dc ? dc.kw : (kwAc || CHG_KW);
      const add = Math.min(pw * hrs, phi * spanKwh), d = mcTrip(ev.trip, (1 - phi) * spanKm, add, spanKm / spanKwh);
      if (d) { const lit = !bev && car.cons > 0 ? d.shortKm * car.cons * phevF(tn.T).mp / 100 : null;
        plan.trip = { km: ev.trip, hours: hrs, kw: pw, dc: !!dc, kmBatt: (1 - phi) * spanKm, ...d, litres: lit, petrolCost: lit != null && st.avg != null ? lit * st.avg : null }; }
    }
  }
  if (r.trip && !bev) { const bl = phevBlend({ range: rng, kwh100, cons: car.cons, pKwh: elec, pL: st.avg, d: km, T: tn.T }); if (bl) { r.trip.elec = bl.cost; r.trip.elecKm = bl.e; r.trip.limited = bl.e < km - 1e-9; } }   // the trip row is the realistic mix at this temperature
  const missCar = []; if (!car.batt) missCar.push('Batt'); if (!car.range) missCar.push('Range'); if (!car.cons) missCar.push('Cons');
  const miss = missCar.map(mcMissTxt); if (elec == null) miss.push(t(mode === 'home' ? 'mcMissElec' : mode === 'pub' ? 'mcMissPub' : 'mcMissFc')); if (st.avg == null) miss.push(t('mcMissPet'));
  _mcAns = { cur, r, elec, missCar, missElec: elec == null, T: tn.T, mode, assumed, ref: st.ref, full, year, plan, kwAc, perWeek: ev.wk > 0 ? ev.wk : bev ? 2 : 5, kwh100: kwh100 * px.mEl };
  _mcAns.wh = whCalc();
  const chips = ['home', 'pub', ...(fcOk ? ['fc'] : [])].map(m => `<button type="button" id="ev-m-${m}" aria-pressed="${mode === m}" class="${mode === m ? 'on' : ''}" data-on-click="evSetMode('${m}')">${esc(t(m === 'home' ? 'evHome' : m === 'pub' ? 'evPub' : 'evFc'))}</button>`).join('');
  const inH = `<div class="tchips">${chips}</div>` + (mode === 'fc' ? `<label for="ev-fcm">${esc(t('evFcMonth'))}</label><select id="ev-fcm" data-on-change="evFcSel(this.value)">${(epRows() || []).map((x, i) => `<option value="${i}"${i === fcSel() ? ' selected' : ''}${x.p ? '' : ' disabled'}>${esc(monLabel(x.ym, true))}</option>`).join('')}</select><div id="ev-hint"></div>`
    : mode === 'pub' ? `<label for="ev-price">${esc(t('evPricePub', { c: curLbl(cur) }))}</label><input id="ev-price" aria-describedby="ev-hint" type="text" inputmode="decimal" autocomplete="off" min="0.01" step="0.01" value="${dec(String(price))}" data-on-change="evSet('pub',this.value)"><div id="ev-hint"></div>`
    : `<p class="mc-hint">${esc(elec != null ? t('mcHomeUse', { p: money(elec, cur) }) : t('mcHomeNone'))}</p>`);
  const inH2 = `<label for="ev-km">${esc(t('evDist'))}</label><input id="ev-km" aria-describedby="ev-km-d" type="text" inputmode="decimal" autocomplete="off" min="1" step="10" value="${km}" data-on-change="evSet('km',this.value)"><div class="mc-def" id="ev-km-d">${esc(t('mcDefKm'))}${ev.km ? ` <button type="button" id="ev-km-r" class="ev-link" data-on-click="evReset('km')">${esc(t('mcReset'))}</button>` : ''}</div>`
    + `<label for="ev-soc">${esc(t('evSoc'))}</label><input id="ev-soc" aria-describedby="ev-soc-d" type="text" inputmode="decimal" autocomplete="off" min="1" max="99" step="5" placeholder="0" value="${ev.soc || ''}" data-on-change="evSet('soc',this.value)"><div class="mc-def" id="ev-soc-d">${esc(t('mcSocH'))}</div>`
    + `<label for="ev-hold">${esc(t('evHold'))}</label><input id="ev-hold" aria-describedby="ev-hold-d" type="text" inputmode="decimal" autocomplete="off" min="1" max="99" step="5" placeholder="${MC_HOLD_DEF}" value="${ev.hold || ''}" data-on-change="evSet('hold',this.value)"><div class="mc-def" id="ev-hold-d">${esc(t('mcHoldH'))}</div>`
    + `<label for="ev-wk">${esc(t('evWk'))}</label><input id="ev-wk" aria-describedby="ev-wk-d" type="text" inputmode="decimal" autocomplete="off" min="1" max="21" step="1" placeholder="${bev ? 2 : 5}" value="${ev.wk || ''}" data-on-change="evSet('wk',this.value)"><div class="mc-def" id="ev-wk-d">${esc(t('mcWkH'))}</div>`
    + `<label for="ev-tom">${esc(t('evTom'))}</label><input id="ev-tom" type="text" inputmode="decimal" autocomplete="off" min="1" step="10" value="${ev.tom || ''}" data-on-change="evSet('tom',this.value)">`
    + `<label for="ev-trip">${esc(t('evTrip'))}</label><input id="ev-trip" aria-describedby="ev-trip-d" type="text" inputmode="decimal" autocomplete="off" min="1" step="10" value="${ev.trip || ''}" data-on-change="evSet('trip',this.value)"><div class="mc-def" id="ev-trip-d">${esc(t('mcTripH'))}</div>`
    + `<label for="ev-stop">${esc(t('evStop'))}</label><input id="ev-stop" type="text" inputmode="decimal" autocomplete="off" min="0.1" step="0.5" placeholder="1" value="${ev.stop || ''}" data-on-change="evSet('stop',this.value)">`;
  let vd = '';      // the conclusion in words first, then the two numbers
  if (r.cheaper) {
    const diff = Math.abs(r.petrol100 - r.elec100);
    const hd = r.cheaper === 'electric' ? t('mcVerE', { s: c0(diff) }) : r.cheaper === 'petrol' ? t('mcVerP', { s: c0(diff) }) : r.cheaper === 'close' ? t('mcVerC') : r.cheaper === 'full' ? t('mcVerF') : t('mcVerS');
    const pair = (l, v) => `<div><span>${esc(l)}</span><b>${esc(c0(v))}</b><span>${esc(t('mcPer100'))}</span></div>`;
    vd = `<div class="ev-verdict${r.cheaper === 'electric' ? ' e' : ''}"><div class="ev-h">${esc(hd)}</div><div class="mc-pair">${pair(t('evElec'), r.elec100)}${pair(t('evPet'), r.petrol100)}</div>${tn.T != null ? `<div class="ev-s">${esc(t('evAtT', { t: Math.round(tn.T) }))}</div>` : ''}</div>
      <p class="ev-note">${esc(t('mcTripLine', { k: km, e: c0(r.trip.elec), p: c0(r.trip.petrol) }))}${r.trip.limited ? ' ' + esc(t('evTripMix', { k: Math.round(r.trip.elecKm) })) : ''}</p>
      <p class="ev-note"><b>${esc(t('evBreak', { v: money(r.breakEven, cur) }))}</b> ${esc(mcPay(_mcAns, money(elec, cur)))}</p>` + mcQ('break');
  } else vd = `<p class="ev-note">${esc(miss.length ? t('evNeeds', { x: miss.join(', ') }) : t('mcS3wait'))}</p>`;
  vEl.innerHTML = vd;
  mxEl.innerHTML = bev ? '' : evMixHtml({ cur, tn, ok: !!(car.range > 0 && kwh100 > 0 && car.cons > 0 && elec != null && st.avg != null), miss,
    base: { range: rng, kwh100, cons: car.cons, pKwh: elec, pL: st.avg } });
  const fe = mxFid && $id(mxFid); if (fe) { if (mxVal != null) fe.value = mxVal; fe.focus(); }
  let h = `<h4 class="ev-sub">${esc(t('evStTitle'))}</h4>` + mcQ('95');
  if (st.picked.length) {
    h += `<ul class="ev-st">${st.picked.map(x => `<li><span><span class="ev-n">${esc(x.s.name || x.s.brand || '–')}</span><br>${esc(fmtDist(x.km))}${x.p.updated_at ? ' · ' + esc(ageTxt(x.p.updated_at)) : ''}</span><b>${cTxtH(x.price, cur)}</b></li>`).join('')}</ul>`
      + `<p class="ev-note"><b>${esc(t('evAvg', { p: '' })).replace('', cTxtH(st.avg, cur))}</b> · ${esc(t('evStFrom', { w: t(st.mine ? 'evMyPos' : 'evMapC') }))}`
      + (st.picked.length < 5 ? ' ' + esc(t('evFew', { n: st.picked.length })) : '') + (st.setAside ? ' ' + esc(t('evSetAside', { n: st.setAside })) : '') + '</p>';
  } else h += `<p class="ev-note">${esc(t('evNoSt', { c: nm }))}</p>`;
  stEl.innerHTML = h + `<p class="ev-note">${esc(t('evOwnNote'))}</p>`;
  evPatch(el, inH, fid); evPatch(el2, inH2, fid2);
  const hs = $id('ev-hint'); if (hs) hs.innerHTML = hint;
}


// ── Home electricity tariff, electricity price outlook, outside temperature and the blended cost (pure parts: TF-PURE and PH-PURE above) ──
const TMP_ON = true;                      // false = never contact Open-Meteo (its free tier is for non-commercial use only, see docs/PHEV_TEMPERATURE_MODEL_2026-11-06.md)
const OM_FC = 'https://api.open-meteo.com/v1/forecast', OM_AR = 'https://archive-api.open-meteo.com/v1/archive';
const acKw = () => car.chg > 0 ? car.chg : VEH_AC[car.veh] || (_veh && _veh.by[car.veh] && _veh.by[car.veh].ac_kw) || CHG_KW;   // AC charging power: your value, the catalogue's, else a typical single-phase 16 A
const TF_CUR = 'SEK', CHG_KW = 3.6, TF_AREAS = ['SE1', 'SE2', 'SE3', 'SE4'];   // CHG_KW: single-phase 16 A Type 2, typical for this class of PHEV; the profile has no charger power
let tf = tfClean(store.get('efp_tariff', null));
let tmp = (v => v && typeof v === 'object' ? v : {})(store.get('efp_tmp', {}));   // { pos:[lat,lon] rounded to 0.1, fc:{at,today}, ar:{at,m:{1..12:[[daily C per year]...]}} }
const ep = { st: 'idle', j: null, at: 0 };
let _evP = null;                          // petrol price used by the last petrol-vs-electricity render { avg, cur }
const carPanelOpen = () => !!($id('p-car')?.classList.contains('open') || $id('p-charge')?.classList.contains('open'));   // My car and Charge show the same model
const SE_TAX_STEPS = [{ from: '2026-12-01', add: 3.00 }, { from: '2027-01-01', add: 0.125 }];   // petrol tax rises incl. VAT, SEK per litre (Where-to-charge research RESEARCH_2026-11-18.md; Skatteverket, government memo)
let _wob = null, _wobTried = false;      // EU Weekly Oil Bulletin history, written by tools/wob_history.py
function wobLoad() { if (_wobTried) return; _wobTried = true; fetch('wob_history.json').then(r => r.ok ? r.json() : null).then(j => { _wob = j && j.c && j.dates ? j : null; if (_wob && carPanelOpen()) evAll(); }).catch(() => {}); }
function seRef(cur) { return cur === 'SEK' && _wob ? mcNationalRef(_wob.c.SE && _wob.c.SE.p, _wob.dates, rateOf('SEK'), todayStr(), SE_TAX_STEPS) : null; }
function evAll() { dcRender(); wobLoad(); mcStaticHelps(); evRender(); tfRender(); opRender(); spRender(); xtRender(); }
const evLoss = () => ev.loss || (car.eff ? 100 / car.eff : 1.15);
const nowYM = () => todayStr().slice(0, 7);
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const monLabel = (ym, long) => new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1).toLocaleDateString(lang, { month: long ? 'long' : 'short', year: 'numeric' });

// price file: schema in the comment above elHourly (TF-PURE). Missing or malformed = 'none' (clear "no data yet" state), retried after 10 minutes, refreshed hourly.
function epLoad() {
  if (ep.st === 'loading' || (ep.st !== 'idle' && Date.now() - ep.at < (ep.st === 'ok' ? 36e5 : 6e5))) return;
  ep.st = 'loading';
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 15000);
  fetch('elpris.json', { signal: ac.signal }).then(r => r.ok ? r.json() : Promise.reject()).then(j => { ep.j = j && typeof j === 'object' && j.areas && typeof j.areas === 'object' ? j : null; ep.st = ep.j ? 'ok' : 'none'; })
    .catch(() => { ep.st = 'none'; }).finally(() => { clearTimeout(to); ep.at = Date.now(); if (carPanelOpen()) evAll(); });
}
const epArea = () => { const a = ep.j?.areas?.[tf.area]; return a && typeof a === 'object' ? a : null; };
function epDays() {                       // today and tomorrow when still current: [{date, h:[hourly prices ex VAT]}]
  const a = epArea(), td = todayStr(), out = [];
  for (const k of ['today', 'tomorrow']) { const d = a?.[k]; if (d && typeof d.date === 'string' && d.date >= td) { const h = elHourly(d.sek); if (h) out.push({ date: d.date, h }); } }
  return out;
}
function epSpot() {                       // spot price (ex VAT) behind the headline marginal price: the published days, else the latest complete month
  const d = epDays(); if (d.length) { const all = d.flatMap(x => x.h); return { v: all.reduce((s, x) => s + x, 0) / all.length, k: 'days', ym: nowYM() }; }
  const m = elLastMonth(epArea()?.monthly, epArea()?.partial); return m ? { v: m.v, k: 'month', ym: m.ym } : null;
}
function epRows() {                       // 12 months of marginal prices incl VAT from the level of the last 12 months
  const a = epArea(), lv = a ? elLevel(a.monthly, a.partial) : null; if (lv == null) return null;
  const cy = nowYM(), pm = a.partial && a.partial.month === cy ? a.monthly?.[cy.slice(0, 4)]?.[+cy.slice(5) - 1] : null;   // current month so far: published day files, blended with the estimate
  const lm = elLastMonth(a.monthly, a.partial), recent = typeof pm === 'number' && +a.partial.days >= 5 ? { mean: pm, prev: lm ? lm.v : null } : lm ? { mean: lm.v, prev: lm.v } : null;   // the latest month known pulls the next months (see elOutlook)
  return elOutlook(lv, cy, 12, typeof pm === 'number' ? { ym: cy, mean: pm, days: +a.partial.days || 0 } : null, recent).map(r => ({ ...r, p: r.mean == null ? null : { mean: tfMarginal(tf, r.mean, r.ym), low: tfMarginal(tf, r.low, r.ym), high: tfMarginal(tf, r.high, r.ym) } }));
}
const fcSel = () => Math.min(11, Math.max(0, ev.fcm | 0));
function fcPrice() { const x = epRows()?.[fcSel()]; return x?.p ? { p: x.p.mean, ym: x.ym } : null; }

// outside temperature: manual override sends nothing; auto sends only the position rounded to 0.1 degree, once per 30 days (5-year history) and 3 hours (today)
const r1 = x => Math.round(x * 10) / 10;
function tmpPos() {
  if (!tmp.pos) { const c = myLat != null ? [myLat, myLon] : (g => [g.lat, g.lng])(map.getCenter()); tmp.pos = [r1(c[0]), r1(c[1])]; store.set('efp_tmp', tmp); }
  return tmp.pos;
}
function tmpPosUpdate() { ev.tOk = true; store.set('efp_ev', ev); delete tmp.pos; delete tmp.fc; delete tmp.ar; _tmpTry = 0; store.set('efp_tmp', tmp); evAll(); }
let _tmpBusy = false, _tmpTry = 0;
async function omJson(url) { const ac = new AbortController(), to = setTimeout(() => ac.abort(), 12000); try { const r = await fetch(url, { signal: ac.signal }); if (!r.ok) throw new Error('http ' + r.status); return await r.json(); } finally { clearTimeout(to); } }
async function tmpEnsure() {
  const now = Date.now();
  if (!TMP_ON || !ev.tOk || _tmpBusy || ev.tMode === 'manual' || !isEl(car.type) || navigator.onLine === false || now - _tmpTry < 3e5) return;
  const needFc = !(tmp.fc && now - tmp.fc.at < 3 * 36e5), needAr = !(tmp.ar && now - tmp.ar.at < 30 * 864e5);
  if (!needFc && !needAr) return;
  _tmpBusy = true; _tmpTry = now;
  try {
    const [la, lo] = tmpPos(), q = `latitude=${la}&longitude=${lo}`;
    if (needFc) try { const v = (await omJson(`${OM_FC}?${q}&daily=temperature_2m_mean&forecast_days=3&timezone=auto`))?.daily?.temperature_2m_mean?.[0]; if (typeof v === 'number' && isFinite(v)) tmp.fc = { at: now, today: v }; } catch (_) {}
    if (needAr) try {
      const y = new Date().getFullYear(), j = await omJson(`${OM_AR}?${q}&start_date=${y - 5}-01-01&end_date=${y - 1}-12-31&daily=temperature_2m_mean&timezone=auto`), tm = j?.daily?.time, tv = j?.daily?.temperature_2m_mean, by = {};
      if (Array.isArray(tm) && Array.isArray(tv)) {
        tm.forEach((d, i) => { const v = tv[i]; if (typeof v === 'number' && isFinite(v)) ((by[+d.slice(5, 7)] ||= {})[d.slice(0, 4)] ||= []).push(r1(v)); });
        const m = {}; for (const k in by) m[k] = Object.values(by[k]);
        if (Object.keys(m).length === 12) tmp.ar = { at: now, m };
      }
    } catch (_) {}
    store.set('efp_tmp', tmp);
  } finally { _tmpBusy = false; }
  if (carPanelOpen()) evAll();
}
const tmpManual = () => ev.tMode === 'manual' && typeof ev.tOvr === 'number' && isFinite(ev.tOvr);
function tmpYears(mo) { return tmpManual() ? [[ev.tOvr]] : ev.tMode === 'manual' ? null : tmp.ar?.m?.[mo] || null; }   // daily temperatures of calendar month mo, one array per past year
function tmpNow() {                       // { T (C or null), src }; null = no adjustment anywhere
  if (ev.tMode === 'manual') return tmpManual() ? { T: ev.tOvr, src: 'manual' } : { T: null, src: 'none' };
  if (tmp.fc && typeof tmp.fc.today === 'number' && Date.now() - tmp.fc.at < 48 * 36e5) return { T: tmp.fc.today, src: 'forecast' };
  const y = tmpYears(new Date().getMonth() + 1); if (y) { const a = y.flat(); if (a.length) return { T: a.reduce((s, x) => s + x, 0) / a.length, src: 'normal' }; }
  return { T: null, src: 'none' };
}
function tmpAllow() { ev.tOk = true; store.set('efp_ev', ev); _tmpTry = 0; tmpEnsure(); evAll(); }
function tmpMode(m) { ev.tMode = m; if (m === 'manual' && typeof ev.tOvr !== 'number') ev.tOvr = Math.round(tmpNow().T ?? 10); store.set('efp_ev', ev); if (m !== 'manual') { _tmpTry = 0; tmpEnsure(); } evAll(); }
function tmpSetT(raw) { const s = String(raw).trim().replace(',', '.'), v = +s; if (s !== '' && isFinite(v) && v >= -50 && v <= 50) ev.tOvr = v; store.set('efp_ev', ev); evAll(); }
function evFcSel(i) { ev.fcm = +i; store.set('efp_ev', ev); evAll(); }

// the weather + trip cost block inside step 3: temperature choice, what trips cost, how cold changes it, a typical day
function evMixHtml(o) {
  const { cur, tn, base, ok, miss } = o, nt = k => `<p class="ev-note">${esc(t(k))}</p>`, D = ev.dkm || 40, c0 = x => cTxt(x, cur, cShow(1, cur).cur === 'EUR' ? 1 : 0);
  const man = ev.tMode === 'manual', chip = (m, txt) => `<button type="button" id="mx-c-${m}" aria-pressed="${(man ? 'manual' : 'auto') === m}" class="${(man ? 'manual' : 'auto') === m ? 'on' : ''}" data-on-click="tmpMode('${m}')">${esc(txt)}</button>`;
  let h = `<h4 class="ev-sub">${esc(t('mxTitle'))}</h4>${nt('mxIntro')}<span class="mc-lbl" id="mx-tl">${esc(t('mxTemp'))}</span><div class="tchips" role="group" aria-labelledby="mx-tl">${chip('auto', t('mxAuto'))}${chip('manual', t('mxManual'))}</div>`;
  if (!man && !ev.tOk) h += `<p class="ev-note">${esc(t('mxPrivShort'))}</p><button type="button" id="mx-allow" class="mc-btn" data-on-click="tmpAllow()">${esc(t('mxAllow'))}</button>`;
  if (man) h += `<div class="ev-in2"><label for="mx-t" style="margin:0">${esc(t('mxTempIn'))}</label><input id="mx-t" type="text" inputmode="decimal" autocomplete="off" step="1" min="-50" max="50" value="${tmpManual() ? ev.tOvr : ''}" data-on-change="tmpSetT(this.value)"></div>`;
  else if (tn.T != null) h += `<p class="ev-note">${esc(t('mxT', { t: Math.round(tn.T), s: t('mxSrc_' + tn.src) }))}${tmp.pos ? '<br>' + esc(t('mxPos', { p: tmp.pos[0].toFixed(1) + ', ' + tmp.pos[1].toFixed(1) })) + ` <button type="button" id="mx-posupd" class="ev-link" data-on-click="tmpPosUpdate()">${esc(t('mxPosUpd'))}</button>` : ''}</p>`;
  if (tn.T == null) h += nt(man ? 'mxNoneM' : 'mxNone');
  if (!man) h += mcQ('weather');
  if (!ok) return h + (miss.length ? `<p class="ev-note">${esc(t('mxNeed', { x: miss.join(', ') }))}</p>` : '') + evHowHtml();
  const b = (d, T, v) => phevBlend({ ...base, d, T, v });
  h += `<span class="mc-lbl">${esc(t('mxTripH'))}</span>${nt('mxTripI')}<table class="ev-tbl wide"><tr><th>${esc(t('mxTrip'))}</th><th>${esc(t('mxEl'))}</th><th>${esc(t('mxPet'))}</th><th>${esc(t('mxCostT'))}</th></tr>`
    + [20, 50, 100, 300].map(d => { const r = b(d, tn.T); return `<tr><td>${esc(t('mxKm', { k: d }))}</td><td>${esc(t('mxKm', { k: Math.round(r.e) }))}</td><td>${esc(t('mxL', { l: r.litres.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) }))}</td><td>${esc(c0(r.cost))}</td></tr>`; }).join('') + '</table>';
  if (tn.T != null) {
    const c = [b(100, tn.T).per100, b(100, tn.T, 'pess').per100, b(100, tn.T, 'opt').per100], lo = Math.min(...c), hi = Math.max(...c);
    if (hi - lo > 0.005 * hi) h += `<p class="ev-note">${esc(t('mxBand', { lo: c0(lo), hi: c0(hi) }))}</p>`;
  }
  h += mcQ('cold', `<table class="ev-tbl wide"><tr><th></th>${[-10, 0, 10, 20].map(T => `<th>${T} °C</th>`).join('')}</tr><tr><td>${esc(t('mxCost100'))}</td>${[-10, 0, 10, 20].map(T => `<td>${esc(c0(b(100, T).per100))}</td>`).join('')}</tr>`
    + `<tr><td>${esc(t('mxEl'))}</td>${[-10, 0, 10, 20].map(T => `<td>${esc(t('mxKm', { k: Math.round(b(100, T).e) }))}</td>`).join('')}</tr></table>`);
  const dd = phevDay({ ...base, D, T: tn.T });
  h += `<label for="ev-dkm">${esc(t('mxDaily'))}</label><input id="ev-dkm" aria-describedby="ev-dkm-d" type="text" inputmode="decimal" autocomplete="off" min="1" step="5" value="${D}" data-on-change="evSet('dkm',this.value)"><div class="mc-def" id="ev-dkm-d">${esc(t('mcDefDkm'))}${ev.dkm ? ` <button type="button" id="ev-dkm-r" class="ev-link" data-on-click="evReset('dkm')">${esc(t('mcReset'))}</button>` : ''}</div>`
    + `<p class="ev-note">${esc(t(tn.T == null ? 'mxDay0' : 'mxDay', { d: D, s: Math.round(dd.share * 100), t: tn.T == null ? '' : Math.round(tn.T), m: c0(dd.day * 30.4) }))}</p>`;
  return h + evHowHtml();
}
const evHowHtml = () => `<details class="ev-how"><summary>${esc(t('mxHow'))}</summary>${['mxH1', 'mxH2', 'mxH3', 'mxH4'].map(k => `<p>${esc(t(k))}</p>`).join('')}</details>`;

// Work out my real electricity price: the form is built once per language (so tabbing between fields keeps focus), only the result below it is refreshed
const TF_FLD = [['varCost', 'tfVar'], ['markup', 'tfMarkup'], ['discount', 'tfDisc'], ['discUntil', 'tfDiscUntil'], ['retailFee', 'tfRetFee'], ['feeUntil', 'tfFeeUntil'], ['transfer', 'tfTransfer'], ['tax', 'tfTax'], ['gridFee', 'tfGrid'], ['vat', 'tfVat'], ['kwh', 'tfKwh']];
function tfRender() {
  const box = $id('tf-card'), op = $id('op-card'); if (!box || !carPanelOpen()) return;
  const show = isEl(car.type); box.hidden = !show; op.hidden = !show; if (!show) return;
  const f = $id('tf-form'); if (!$id('kommun-box').firstChild) kommunRender();
  if (f._k !== lang + tf.area) {
    f._k = lang + tf.area;
    f.innerHTML = `<p class="ev-note">${esc(t('tfIntro'))}</p><label for="tf-area">${esc(t('tfArea'))}</label><select id="tf-area" data-on-change="tfSet('area',this.value)">${[...new Set([...TF_AREAS, tf.area])].map(a => `<option${a === tf.area ? ' selected' : ''}>${a}</option>`).join('')}</select>` + mcQ('area') + `<p class="ev-note">${esc(t('tfFieldsNote'))}</p>`
      + `<div class="tf-grid">${TF_FLD.map(([k, l]) => `<div><label for="tf-${k}">${esc(t(l))}</label><input id="tf-${k}" ${k.endsWith('Until') ? 'type="date"' : 'type="text" inputmode="decimal" autocomplete="off" min="0" step="any"'} value="${tf[k]}" data-on-change="tfSet('${k}',this.value)"></div>`).join('')}</div>`
      + `<button type="button" class="btn-line" style="margin-top:12px" data-on-click="tfReset()">${esc(t('tfReset'))}</button>`;
  }
  tfOut();
}
function tfSet(k, raw) {
  tf = tfClean({ ...tf, [k]: String(raw).replace(',', '.') }); store.set('efp_tariff', tf);
  const e = $id('tf-' + k); if (e && k !== 'area') e.value = tf[k];
  if (k === 'area') { const f = $id('tf-form'); if (f) f._k = null; }
  evAll();
}
function tfReset() { tf = { ...TF_DEFAULT }; store.set('efp_tariff', tf); const f = $id('tf-form'); if (f) f._k = null; evAll(); }
function tfOut() {
  const el = $id('tf-out'); if (!el) return;
  const sp = epSpot(), ex = JSON.stringify(tf) === JSON.stringify(tfClean(TF_DEFAULT));
  let h = '';
  if (sp) {
    const m = tfMarginal(tf, sp.v, sp.ym), all = tfAllIn(tf, sp.v, tf.kwh, sp.ym);
    h += `<div class="ev-verdict e"><div class="ev-h">${esc(t('tfHead', { v: money(m, TF_CUR) }))}</div><div class="ev-s">${esc(t('tfAll2', { k: Math.round(tf.kwh), a: money(all, TF_CUR) }))}</div></div>`
      + (ctyCur() === TF_CUR ? `<button type="button" class="mc-btn" data-on-click="tfUse(${m.toFixed(2)})">${esc(t('tfUse', { v: money(m, TF_CUR) }))}</button>` : '')
      + `<p class="ev-note">${esc(t('tfMarg', { s: money(sp.v, TF_CUR), w: sp.k === 'days' ? t('tfSpotNext') : t('tfSpotMonth', { m: monLabel(sp.ym, true) }) }))}${ex ? ' ' + esc(t('tfEx')) : ''}</p>`;
  } else h += `<p class="ev-note">${esc(t('tfFixed', { v: money(tfFixedKwh(tf, nowYM()), TF_CUR) }))}</p>`;
  const ends = [tf.discUntil, tf.feeUntil].filter(Boolean).sort()[0];
  el.innerHTML = h + mcQ('formula', esc(t('tfFormula'))) + (ends ? `<p class="ev-note">${esc(t('tfEnds', { d: ends }))}</p>` : '');
}

// ── More from Where-to-charge: charging speed, public prices, the consumption log and the municipality lookup ──
const XT_PUBLIC = { date: '2026-11-18', ac: [5.0, 6.6], dc: [5.7, 7.5], staleDays: 60 };   // SEK per kWh, list prices of the big operators (Where-to-charge, checked 2026-11-18)
const XT_SOCKETS = [[6, 1.38], [8, 1.84], [10, 2.3], [12, 2.76], [16, 3.68]];              // household socket, amps x 230 V single phase
let xlog = (v => Array.isArray(v) ? v.filter(x => x && x.kwh > 0 && x.km > 0 && (x.s === 'summer' || x.s === 'winter')).slice(-60) : [])(store.get('efp_log', []));
let xkom = (v => v && typeof v === 'object' ? v : null)(store.get('efp_kommun', null));   // { c, n, a, g, t }: only the municipality, never the position
let _kdoc = null;
function xtRender() {
  const el = $id('xt-card'); if (!el || !carPanelOpen()) return;
  const show = isEl(car.type); el.hidden = !show; if (!show) return;
  const a = _mcAns || {}, bev = car.type === 'ev', fmt1 = x => (Math.round(x * 10) / 10).toLocaleString(lang), h = [];
  // tomorrow's distance and a round trip with a charging stop
  const pl = a.plan || {}, q = x => (Math.round(x * 10) / 10).toLocaleString(lang);
  if (pl.tom) {
    const d = pl.tom, base = { km: Math.round(d.km), need: q(d.needKwh), have: q(d.haveKwh) };
    h.push(`<h4 class="ev-sub">${esc(t('xtTom'))}</h4><p class="ev-note">${esc(d.enough ? t('xtTomEnough', base) : d.tooLong ? t('xtTomLong', { ...base, range: Math.round(d.spanKm) }) : t('xtTomCharge', { ...base, short: q(d.shortKwh), h: d.hours != null ? q(d.hours) : '–', cost: d.cost != null ? money(d.cost, a.cur) : '–' }))}</p>`);
  }
  if (pl.trip) {
    const d = pl.trip;
    h.push(`<h4 class="ev-sub">${esc(t('xtTrip'))}</h4><p class="ev-note">${esc(t('xtTripBatt', { km: Math.round(d.kmBatt) }) + ' ' + t(d.dc ? 'xtTripDc' : 'xtTripAc', { h: q(d.hours), kw: q(d.kw), km: Math.round(d.kmAll) }) + ' '
      + (d.ok ? t('xtTripYes', { km: Math.round(d.km) }) : bev ? t('xtTripNoBev', { kwh: Math.round(d.shortKwh), km: Math.round(d.shortKm) }) : t('xtTripNoPhev', { km: Math.round(d.shortKm), l: d.litres != null ? q(d.litres) : '–', cost: d.petrolCost != null ? money(d.petrolCost, a.cur) : '–' })))}</p>`);
  }
  // charging speed
  if (a.full && a.full.kwh > 0) {
    const rows = [...XT_SOCKETS.map(([A, kw]) => [A + ' A', kw]), ['7.4 kW', 7.4], ['11 kW', 11], ['22 kW', 22]].map(([l, kw]) => [l, mcSpeed(kw, a.kwAc, a.full.kwh, a.full.km)]).filter(x => x[1]).map(([l, s]) => [l, { ...s, hours: (a.full.kwhWall > 0 ? a.full.kwhWall : a.full.kwh) / s.kw }])
      .filter(([, s], i, all) => !(a.kwAc > 0 && s.kw === a.kwAc && all.findIndex(y => y[1].kw === s.kw) !== i));   // sources above the car's limit all give the same row: show it once
    h.push(`<h4 class="ev-sub">${esc(t('xtSpeed'))}</h4><table class="ev-tbl wide"><tr><th>${esc(t('xtSource'))}</th><th>kW</th><th>${esc(t('xtFull'))}</th><th>${esc(t('xtKmH'))}</th></tr>`
      + rows.map(([l, s]) => `<tr><td>${esc(l)}</td><td>${fmt1(s.kw)}</td><td>${fmt1(s.hours)} h</td><td>${Math.round(s.kmPerHour)} km</td></tr>`).join('') + `</table>`
      + `<p class="ev-note">${esc(a.kwAc > 0 ? t('xtLimit', { k: fmt1(a.kwAc) }) : t('xtNoLimit'))}</p>`);
  }
  // fast charging (electric cars that have a DC peak in the catalogue)
  const v = car.veh && _veh?.by[car.veh];
  if (bev && v && v.dc_kw > 0 && car.batt > 0) {
    const rows = [50, 150, 250].map(k => [k, mcDc(v.dc_kw, k, car.batt)]).filter(x => x[1]);
    h.push(`<h4 class="ev-sub">${esc(t('xtDc'))}</h4><table class="ev-tbl wide"><tr><th>${esc(t('xtSource'))}</th><th>${esc(t('xtAvg'))}</th><th>${esc(t('xtMin'))}</th></tr>`
      + rows.map(([k, d]) => `<tr><td>${k} kW</td><td>≈ ${Math.round(d.kw)} kW</td><td>≈ ${Math.round(d.minutes)} min</td></tr>`).join('') + `</table><p class="ev-note">${esc(t('xtDcNote', { p: v.dc_kw }))}</p>`);
  }
  // public list prices (Sweden)
  if (ctyCur() === 'SEK') {
    const old = (Date.now() - Date.parse(XT_PUBLIC.date)) / 864e5 > XT_PUBLIC.staleDays, f = x => x[0].toFixed(1) + '–' + x[1].toFixed(1);
    h.push(`<h4 class="ev-sub">${esc(t('xtPub'))}</h4><p class="ev-note">${esc(t('xtPubLine', { ac: f(XT_PUBLIC.ac), dc: f(XT_PUBLIC.dc), d: XT_PUBLIC.date }))}${old ? ' ' + esc(t('evOld')) : ''}</p>`);
  }
  // consumption log
  const st = mcLogStats(xlog), fmtS = s => st[s].per100 != null ? fmt1(st[s].per100) : '–';
  h.push(`<h4 class="ev-sub">${esc(t('xtLog'))}</h4><p class="ev-note">${esc(t('xtLogH'))}</p>`
    + `<div class="tf-grid"><div><label for="xl-kwh">${esc(t('xtLogKwh'))}</label><input id="xl-kwh" type="text" inputmode="decimal" autocomplete="off"></div><div><label for="xl-km">${esc(t('xtLogKm'))}</label><input id="xl-km" type="text" inputmode="decimal" autocomplete="off"></div></div>`
    + `<button type="button" class="btn-line" style="margin-top:8px" data-on-click="xlogAdd()">${esc(t('xtLogAdd'))}</button>`
    + (xlog.length ? `<ul class="ev-st">${xlog.map((x, i) => `<li><span>${esc(t(x.s === 'winter' ? 'xtWinter' : 'xtSummer'))} · ${esc(x.d || '')}<br>${fmt1(x.kwh)} kWh · ${fmt1(x.km)} km</span><button type="button" class="ev-link" data-on-click="xlogDel(${i})">${esc(t('xtDel'))}</button></li>`).join('')}</ul>`
      + `<p class="ev-note">${esc(t('xtLogRes', { s: fmtS('summer'), w: fmtS('winter') }))}</p>` + ['summer', 'winter'].filter(s => st[s].per100 != null).map(s => `<button type="button" class="mc-btn" data-on-click="xlogUse('${s}')">${esc(t('xtLogUse', { s: t(s === 'winter' ? 'xtWinter' : 'xtSummer'), v: fmt1(st[s].per100) }))}</button>`).join(' ') : ''));
  el.innerHTML = h.join('');
}
function xlogAdd() {
  const kwh = +String($id('xl-kwh').value).replace(',', '.'), km = +String($id('xl-km').value).replace(',', '.');
  if (!(kwh >= 0.5 && kwh <= 150) || !(km >= 1 && km <= 800)) return;
  const d = new Date(), tn = tmpNow();
  xlog.push({ d: todayStr(), kwh, km, s: mcSeason(tn.T, d.getMonth() + 1) }); xlog = xlog.slice(-60); store.set('efp_log', xlog); evAll();
}
function xlogDel(i) { xlog.splice(i, 1); store.set('efp_log', xlog); evAll(); }
function xlogUse(sn) {   // a measured summer value is the base consumption; a winter value is turned back into the base with the temperature curve at 0 C
  const per = mcLogStats(xlog)[sn].per100; if (per == null) return;
  const base = sn === 'winter' ? per / phevF(0).mEl : per;
  car.kwh100 = Math.round(base * 10) / 10; car.kwhBasis = 'wall'; delete car.eff; store.set('efp_car', car); carInit(); evAll();
}
// municipality: price area, energy tax zone and grid fee of the main grid operator (data: kommun.json, Where-to-charge; only the municipality is stored)
function kommunRender() {
  const el = $id('kommun-box'); if (!el) return;
  const cur = xkom ? `<p class="ev-note"><b>${esc(xkom.n)}</b> · ${esc((xkom.a || []).join('/'))}${xkom.g >= 1 ? ' · ' + esc(t('kmGrid', { g: xkom.g })) : ''}${xkom.t === 1 ? ' · ' + esc(t('kmTax')) : ''}</p>` : '';
  el.innerHTML = `<button type="button" class="btn-line" data-on-click="kommunFind()">${esc(t('kmFind'))}</button>${cur}<p class="ev-note" id="km-msg"></p><p class="mc-hint">${esc(t('kmAttr'))}</p>`;
}
function kommunFind() {
  const msg = $id('km-msg'), say = k => { if (msg) msg.textContent = t(k); };
  const go = (la, lo) => fetch('kommun.json').then(r => r.ok ? r.json() : Promise.reject()).then(d => {
    const k = mcKommun(d, la, lo); if (!k) { say('kmNone'); return; }
    xkom = { c: k.c, n: k.n, a: k.a, g: k.g, t: k.t }; store.set('efp_kommun', xkom);
    const area = k.a.includes(tf.area) ? tf.area : k.a[0];
    tf = tfClean({ ...tf, area, transfer: k.g >= 1 ? k.g / 100 : tf.transfer, tax: k.t === 1 ? 0.264 : 0.36 }); store.set('efp_tariff', tf);
    const f = $id('tf-form'); if (f) f._k = null; kommunRender(); evAll();
  }).catch(() => say('kmErr'));
  if (myLat != null) { go(myLat, myLon); return; }
  if (!navigator.geolocation) { say('kmErr'); return; }
  say('kmWait'); navigator.geolocation.getCurrentPosition(p => go(p.coords.latitude, p.coords.longitude), () => say('kmDenied'), { timeout: 12000 });
}

// Step 4: next days exact, 12 months as an estimate, marginal price against petrol
function opSel(i) { ev.fcm = +i; store.set('efp_ev', ev); evAll(); $id('op-b' + i)?.focus(); }
function opRender() {
  const el = $id('op-card'); if (!el || !carPanelOpen() || !isEl(car.type)) return;
  epLoad(); hyLoad();
  const nt = k => `<p class="ev-note">${esc(t(k))}</p>`, rdy = ep.st === 'ok' && !!epArea();
  let h = `<h3 class="mc-h" id="mc-h4"><span class="mc-n" aria-hidden="true">4</span><span>${esc(t('opTitle'))}</span><span class="mc-st ${rdy ? 'done' : ''}">${esc(t(rdy ? 'mcSt_ready' : 'mcSt_wait'))}</span></h3>${nt('mcS4i')}`;
  if (ep.st === 'idle' || ep.st === 'loading') h += nt('opLoading');
  else if (ep.st === 'none') h += nt('opNone');
  else if (!epArea()) h += `<p class="ev-note">${esc(t('opNoArea', { a: tf.area }))}</p>`;
  else {
    const days = epDays(), kwh100 = carKwh100(evLoss()), ok = _evP && _evP.cur === TF_CUR && kwh100 > 0 && car.range > 0 && car.cons > 0;
    if (days.length) {
      const nH = Math.min(12, Math.max(1, Math.ceil((car.batt || 10) / ((car.eff || 90) / 100) / acKw()))), kwh = (car.batt || 10) / ((car.eff || 90) / 100), td = todayStr(), hh = i => String(i % 24).padStart(2, '0') + ':00';
      const pm = [], rows = days.map(d => { const w = elCheap(d.h, nH, d.date === td ? new Date().getHours() + 1 : 0); if (!w) return ''; const p = tfMarginal(tf, w.mean, d.date.slice(0, 7)); pm.push(p);
        return `<p class="ev-note"><b>${esc(new Date(d.date + 'T12:00:00').toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'short' }))}</b>: ${esc(t('opWin', { a: hh(w.start), b: hh(w.end), p: money(p, TF_CUR), k: Math.round(kwh), c: cTxt(p * kwh, TF_CUR, 0) }))}</p>`; }).join('');
      if (rows) {
        const own = car.elec > 0 && (car.elecCur || TF_CUR) === TF_CUR ? car.elec : null, lo = Math.min(...pm), be = ok ? car.cons * _evP.avg / kwh100 : null;
        h += `<span class="mc-lbl">${esc(t('opDays'))}</span>${nt('opDaysI')}${rows}${nt('opWhy')}`
          + (own != null && Math.abs(lo - own) >= 0.005 ? `<p class="ev-note">${esc(t(lo > own ? 'opYouMore' : 'opYouLess', { u: money(own, TF_CUR), d: money(Math.abs(lo - own), TF_CUR) }))}</p>` : '')
          + (be != null && lo > be ? `<p class="ev-note ev-warn">${esc(t('opAbove', { b: money(be, TF_CUR) }))}</p>` : '') + mcQ('spot');
      }
    }
    const rs = epRows();
    if (rs) {
      const mx = Math.max(...rs.map(r => r.p ? r.p.high : 0), 0.01), sel = fcSel(), D = ev.dkm || 40;
      let yr = 0, yrOk = ok;
      for (const r of rs) {
        r.drive = null;
        if (ok && r.p && car.type === 'phev') { const mo = +r.ym.slice(5), b = phevBand({ range: car.range * RT_REAL, kwh100, cons: car.cons, pKwh: r.p.mean, pL: _evP.avg, D }, tmpYears(mo)); if (b) { r.drive = b.day * new Date(+r.ym.slice(0, 4), mo, 0).getDate(); yr += r.drive; } }
        if (r.drive == null) yrOk = false;
      }
      h += `<span class="mc-lbl">${esc(t('opMonths'))}</span><ul class="op-bars">${rs.map((r, i) => `<li><button type="button" id="op-b${i}" aria-pressed="${i === sel}" data-on-click="opSel(${i})"><span class="op-m">${esc(monLabel(r.ym))}</span>`
        + (r.p ? `<span class="op-bar" aria-hidden="true"><i style="left:${(r.p.low / mx * 100).toFixed(1)}%;width:${Math.max(1, (r.p.high - r.p.low) / mx * 100).toFixed(1)}%"></i>${r.far ? '' : `<b style="left:${(r.p.mean / mx * 100).toFixed(1)}%"></b>`}</span><span class="op-v">${esc(r.far ? dec(r.p.low.toFixed(1)) + '–' + dec(r.p.high.toFixed(1)) : money(r.p.mean, TF_CUR))}</span>`
          : `<span class="ev-note" style="margin:0">${esc(t('opMonthsNo'))}</span><span></span>`) + '</button></li>').join('')}</ul>`
        + `<p class="ev-note">${esc(t('opEst', { n: Math.max(...rs.map(r => r.n)) }) + ' ' + t('opEstWhy'))}</p>`;
      const s = rs[sel];
      if (s?.p) h += `<p class="ev-note"><b>${esc(monLabel(s.ym, true))}</b>: ${esc(t('opSel', { a: money(s.p.mean, TF_CUR), l: money(s.p.low, TF_CUR), h: money(s.p.high, TF_CUR) }))}` + (s.known ? ' ' + esc(t('opPart', { k: s.known, n: s.dim })) : '')
        + (s.drive != null ? ' ' + esc(t('opDrive', { d: D, c: cTxt(s.drive, TF_CUR, 0), m: monLabel(s.ym, true) })) : '') + '</p>';
      if (yrOk) h += `<p class="ev-note"><b>${esc(t('opYear', { c: cTxt(yr, TF_CUR, 0), d: D }))}</b></p>`;
    }
    h += whHtml(_mcAns && _mcAns.wh);
    h += mcQ('whatif', `<table class="ev-tbl wide"><tr><th>${esc(t('opSpot'))}</th><th>${esc(t('opPerKwh'))}</th>${kwh100 > 0 ? `<th>${esc(t('opPer100'))}</th>` : ''}</tr>`
      + [0.3, 0.6, 1, 1.5, 2].map(sp => { const p = tfMarginal(tf, sp, nowYM()), c = kwh100 > 0 ? p * kwh100 : null, pet = ok ? car.cons * _evP.avg : null;
        return `<tr><td>${esc(money(sp, TF_CUR))}</td><td>${esc(money(p, TF_CUR))}</td>${c != null ? `<td${pet != null ? ` style="color:${c < pet ? 'var(--ok-t)' : 'var(--bad-t)'}"` : ''}>${esc(cTxt(c, TF_CUR, 0))}</td>` : ''}</tr>`; }).join('') + '</table>'
      + (ok ? `<p>${esc(t('opBreak', { p: money(_evP.avg, TF_CUR), s: money(tfSpotFor(tf, car.cons * _evP.avg / kwh100, nowYM()), TF_CUR) }))}</p>` : ''));
    h += `<p class="ev-note">${esc(t('opSrc', { s: String(ep.j.source || 'elprisetjustnu.se').slice(0, 60), a: tf.area, d: String(ep.j.updated || '').slice(0, 10) || '-' }))}</p>`;
  }
  el.innerHTML = h;
}

// ── Spot prices (ENTSO-E day-ahead, 26 countries, SE with the tariff model for electric cars): elpris_eu.json, EUR/kWh ex VAT, no tariff model (no VAT, grid fee or tax) ──
const SP_Z = { SE: ['SE1', 'SE2', 'SE3', 'SE4'], DK: ['DK1', 'DK2'], NO: ['NO1', 'NO2', 'NO3', 'NO4', 'NO5'], FI: ['FI'], DE: ['DE-LU'],
  AT: ['AT'], BE: ['BE'], BG: ['BG'], CH: ['CH'], CZ: ['CZ'], EE: ['EE'], ES: ['ES'], FR: ['FR'], GR: ['GR'], HR: ['HR'], HU: ['HU'], IE: ['IE'], IT: ['IT-North'], LT: ['LT'], LV: ['LV'], NL: ['NL'], PL: ['PL'], PT: ['PT'], RO: ['RO'], SI: ['SI'], SK: ['SK'] };   // every zone elpris_eu.json carries; Italy only the northern zone
const SP_DEF = { SE: 'SE4', DK: 'DK2', NO: 'NO1', FI: 'FI', DE: 'DE-LU' };
const sp = { st: 'idle', j: null, at: 0, z: (z => z && typeof z === 'object' ? z : {})(store.get('efp_spz', {})) };
function spLoad() {
  if (sp.st === 'loading' || (sp.st !== 'idle' && Date.now() - sp.at < (sp.st === 'ok' ? 36e5 : 6e5))) return;
  sp.st = 'loading';
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 15000);
  fetch('elpris_eu.json', { signal: ac.signal }).then(r => r.ok ? r.json() : Promise.reject()).then(j => { sp.j = j && typeof j === 'object' && j.areas && typeof j.areas === 'object' ? j : null; sp.st = sp.j ? 'ok' : 'none'; })
    .catch(() => { sp.st = 'none'; }).finally(() => { clearTimeout(to); sp.at = Date.now(); if (carPanelOpen()) spRender(); });
}
function spZone(cc, z) { sp.z[cc] = z; store.set('efp_spz', sp.z); spRender(); }
function spRender() {
  const el = $id('sp-card'); if (!el) return;
  const cc = ctyCc(), zs = SP_Z[cc], se = cc === 'SE';   // Sweden too, from the same ENTSO-E file; electric cars already get the full tariff section above (it still reads elpris.json, SEK, checked against a real invoice)
  if (!zs || !carPanelOpen() || (se && isEl(car.type))) { el.hidden = true; return; }
  el.hidden = false; spLoad();
  const S = sp, zone = zs.includes(sp.z[cc]) ? sp.z[cc] : (se && zs.includes(tf.area) ? tf.area : (SP_DEF[cc] || zs[0])), a = S.j?.areas?.[zone], cur = ctyCur(), rt = cur === 'EUR' ? 1 : (rateOf(cur) || 0), cn = CNAMES[cc] || cc;
  const m = v => money(rt ? v * rt : v, rt ? cur : 'EUR');   // spot price per kWh in local money (EUR when no rate is known)
  let h = `<h3 class="mc-h" id="sp-h">${esc(t('spTitle', { c: cn }))}</h3><p class="ev-note">${esc(t(se ? 'spIntroSe' : 'spIntro'))}</p>`;
  if (zs.length > 1) h += `<label for="sp-zone">${esc(t('spZone'))}</label><select id="sp-zone" data-on-change="spZone('${cc}',this.value)">${zs.map(z => `<option${z === zone ? ' selected' : ''}>${z}</option>`).join('')}</select>`;
  if (S.st === 'idle' || S.st === 'loading') h += `<p class="ev-note">${esc(t('opLoading'))}</p>`;
  else if (!a) h += `<p class="ev-note">${esc(t('spNone'))}</p>`;
  else {
    const td = todayStr(), nH = 3, days = [];
    for (const k of ['today', 'tomorrow']) { const d = a[k]; if (d && typeof d.date === 'string' && d.date >= td) { const hr = elHourly(d.sek); if (hr) days.push({ date: d.date, h: hr }); } }
    if (days.length) {
      h += `<span class="mc-lbl">${esc(t('opDays'))}</span>` + days.map(d => {
        const w = elCheap(d.h, nH, d.date === td ? new Date().getHours() + 1 : 0), hh = i => String(i % 24).padStart(2, '0') + ':00', avg = d.h.reduce((x, y) => x + y, 0) / d.h.length;
        return `<p class="ev-note"><b>${esc(new Date(d.date + 'T12:00:00').toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'short' }))}</b>: ${esc(t('spDay', { a: m(avg) }))}${w ? ' ' + esc(t('spCheap', { n: nH, a: hh(w.start), b: hh(w.end), p: m(w.mean) })) : ''}</p>`;
      }).join('');
    }
    const lv = elLevel(a.monthly, a.partial), cy = nowYM(), pm = a.partial && a.partial.month === cy ? a.monthly?.[cy.slice(0, 4)]?.[+cy.slice(5) - 1] : null;
    if (lv != null) {
      const rs = elOutlook(lv, cy, 12, typeof pm === 'number' ? { ym: cy, mean: pm, days: +a.partial.days || 0 } : null);
      h += `<span class="mc-lbl">${esc(t('spMonths'))}</span><table class="ev-tbl wide">` + rs.map(r => `<tr><td>${esc(monLabel(r.ym))}</td><td>${esc(m(r.mean))}</td><td>${esc(m(r.low))} – ${esc(m(r.high))}</td></tr>`).join('') + '</table>'
        + `<p class="ev-note">${esc(t('spEst'))}</p>`;
    } else h += `<p class="ev-note">${esc(t('spNoHist'))}</p>`;
    h += `<p class="ev-note">${esc(t('spSrc', { d: String(S.j.updated || '').slice(0, 10) || '-', z: zone }))}</p>`;
  }
  el.innerHTML = h;
}

// ── Vehicle picker (v2.0): web/vehicles.json, fetched on first visit to My car (versioned URL = cache-first in the service worker) ──
const VEH_V = 9;   // data-hash:vehicles.json=437e2e4822  (service worker serves ?v= URLs cache-first; after editing the file run: node tools/check_data_versions.js --fix)
const VEH_E_V = 3;   // data-hash:vehicles_eea.json=a9a4b4027d  (EEA register 2024: top 100 per kind, model level, no tank size / electric range; same ?v= rule as above)
let _veh = null, _vehTried = false;
function vehLoad() {
  if (_vehTried) return; _vehTried = true;
  const eeaP = fetch('vehicles_eea.json?v=' + VEH_E_V).then(r => r.ok ? r.json() : null).catch(() => null);   // optional: the picker works without it
  fetch('vehicles.json?v=' + VEH_V).then(r => r.ok ? r.json() : Promise.reject()).then(async j => {
    const cat = ['petrol', 'diesel', 'phev', 'ev', 'profiles'].flatMap(k => j.categories?.[k] || []);
    j.hyundai = [...(j.hyundai || []), ...cat.filter(v => v.make === 'Hyundai' && !(j.hyundai || []).some(h => h.id === v.id))];   // Hyundai group = ALL Hyundai, incl. ones that also rank as best sellers
    j.eea = (await eeaP)?.categories || {};
    const all = [...cat, ...j.hyundai, ...Object.values(j.eea).flat()];
    _veh = { j, by: Object.fromEntries(all.map(v => [v.id, v])) };
    $id('veh').hidden = false;
    try {   // link ?veh=<catalogue id> selects (and saves) that car once, then the parameter is removed from the address bar
      const u = new URL(location.href), id = u.searchParams.get('veh');
      if (id) { if (_veh.by[id]) vehPick(id); u.searchParams.delete('veh'); history.replaceState(null, '', u.pathname + u.search + u.hash); }
    } catch (_) {}
    vehBuild();
  }).catch(() => {});                                  // picker stays hidden; manual fields keep working
}
const vehName = v => [v.make, v.model, v.variant].filter(Boolean).join(' ');
const VEH_PIN = 'hyundai-santa-fe-1-6-t-gdi-plug-in-hybrid-253-hp-4wd';   // the owner's car: first in the list, with a star (shown to every visitor)
function vehBuild() {
  if (!_veh) return;
  const q = ($id('veh-q').value || '').trim().toLowerCase(), sel = $id('veh-sel'), j = _veh.j;
  const ok = v => !q || vehName(v).toLowerCase().includes(q);
  const grp = (label, list, dis) => { const l = list.filter(v => v.id !== VEH_PIN).filter(ok); return l.length ? `<optgroup label="${esc(label)}"${dis ? ' disabled' : ''}>${l.map(v => `<option value="${esc(v.id)}"${dis ? ' disabled' : ''}>${esc(vehName(v))}</option>`).join('')}</optgroup>` : ''; };
  const hy = j.hyundai || [], on = v => v.type === 'ev' || v.type === 'hydrogen';
  const pin = _veh.by[VEH_PIN];
  sel.innerHTML = `<option value="">${esc(t('vehCustom'))}</option>` + (pin && ok(pin) ? `<option value="${VEH_PIN}">★ ${esc(vehName(pin))}</option>` : '')
    + grp(t('vehProfiles'), j.categories?.profiles || []) + grp(t('vehPetrol'), j.categories?.petrol || []) + grp(t('vehDiesel'), j.categories?.diesel || []) + grp(t('vehPhev'), j.categories?.phev || []) + grp(t('vehEv'), j.categories?.ev || [])
    + grp(t('vehHyundai'), hy.filter(v => !on(v))) + grp(t('vehElec2'), hy.filter(on))
    + [['petrol', 'vehEP'], ['hev', 'vehEH'], ['diesel', 'vehED'], ['phev', 'vehEPh']].map(([k, key]) => grp(t(key), j.eea?.[k] || [])).join('');
  if (q && sel.options.length < 2) sel.innerHTML += `<option value="" disabled>${esc(t('vehNone'))}</option>`;
  sel.value = car.veh && _veh.by[car.veh] && ok(_veh.by[car.veh]) ? car.veh : '';
  vehNote();
}
let _vehNo = null;       // electric-only / fuel-cell model the driver picked: nothing is applied, the note and the answer card say why
function vehNote() {
  const v = car.veh && _veh?.by[car.veh], el = $id('veh-note'); if (!el) return;
  if (_vehNo) { el.textContent = t('mcBev', { m: vehName(_vehNo) }); return; }
  if (!v) { el.textContent = ''; return; }
  if (v.source === 'EEA 2024') {
    let tk = ''; if (v.tank_l) { let h = ''; try { h = new URL(v.tank_src).hostname.replace(/^www\./, ''); } catch (_) {} tk = ' ' + (v.tank_min && v.tank_max && v.tank_max > v.tank_min ? t('vehTankR', { l: v.tank_l, a: v.tank_min, b: v.tank_max, s: h }) : t('vehTank', { l: v.tank_l, s: h })); }
    el.textContent = t('vehEea') + (v.type === 'phev' ? ' ' + t('vehEeaPh') : '') + tk; return;
  }
  let host = ''; try { host = new URL(v.source).hostname.replace(/^www\./, ''); } catch (_) {}
  el.textContent = t('vehExample') + (host ? ' ' + t('vehSrc', { s: host }) : '') + (v.confidence === 'low' ? ' ' + t('vehApprox') : '');
}
function vehPick(id) {
  const v = _veh?.by[id]; _vehNo = null;
  if (!v) { delete car.veh; store.set('efp_car', car); vehNote(); mcSummary(); return; }
  if (v.type !== 'petrol' && v.type !== 'diesel' && v.type !== 'phev' && v.type !== 'hev' && v.type !== 'ev') { _vehNo = v; vehBuild(); mcSummary(); return; }   // vehBuild puts the select back on the saved car
  carSet('type', v.type);   // a (mild) hybrid has its own type: costed like a petrol car with its own, lower consumption, nothing to charge
  if (v.tank_l) carSet('tank', v.tank_l); else if (v.source === 'EEA 2024') delete car.tank;   // not in the register: never keep the previous car's tank
  for (const [k, f] of [['cons', 'cons_l100'], ['batt', 'battery_kwh'], ['range', 'range_km']]) { if (v[f]) carSet(k, v[f]); else if (!(v.type === 'ev' && k === 'cons')) delete car[k]; }   // an electric car has no petrol use: keep what the driver typed for the comparable petrol car
  if (!isEl(v.type)) { delete car.batt; delete car.range; }
  if (isEl(v.type) && v.ev_kwh100 > 0) { car.kwh100 = v.ev_kwh100; if (v.kwh_basis) car.kwhBasis = v.kwh_basis; else delete car.kwhBasis; } else { delete car.kwh100; delete car.kwhBasis; }
  if (v.hold_pct > 0) ev.hold = v.hold_pct; else delete ev.hold; store.set('efp_ev', ev);   // the car's hybrid-mode level when the catalogue knows it
  car.veh = id; store.set('efp_car', car);               // the electricity price is never touched
  carInit(); vehNote();
}

// No petrol 95 price for this station: say so, and point to the nearest one that has one (never a guess)
function no95Html(s) {
  if (fFuel !== 'P95' || minOf(s, 'P95') || !s.lat) return '';
  let best = null, bd = Infinity;
  for (const o of (data[s.country] || [])) {
    if (o.id === s.id || !o.lat) continue;
    const q = minOf(o, 'P95'); if (!q || suspectLow(o.country, q)) continue;
    const d = dist(s.lat, s.lon, o.lat, o.lon); if (d < bd) { bd = d; best = { o, q }; }
  }
  const near = best ? `<div>${esc(t('no95Near', { n: best.o.name || best.o.brand || '—', d: fmtDist(bd), p: '' })).replace('', cTxtH(best.q.price, best.q.currency))}</div>
    <button class="st-go" data-on-click="doNav('${escId(best.o.id)}')">${ico('go')} ${t('go')}</button>` : '';
  return `<div class="no95"><b>${t('no95')}</b>${near}</div>`;
}
function setTank(n) {
  tank = n; store.set('efp_tank', n); syncTankUi();
  rebuildList();
  if (activeTab === 'stations' && myLat != null) showNearby();
}
function syncTankUi() { document.querySelectorAll('#tank-row button').forEach(b => { const on = !!car.tank && +b.dataset.l === tank; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); }

function findStation(id) {
  const cc = String(id).slice(0, 2).toUpperCase();
  return (data[cc] || []).find(x => x.id === id) || null;
}
function toggleFav(id) {
  if (favs[id]) delete favs[id];
  else { const s = findStation(id); favs[id] = { cc: String(id).slice(0, 2).toUpperCase(), name: s ? (s.name || s.brand || '') : '' }; buzz(); }
  store.set('efp_favs', favs);
  document.querySelectorAll('[data-fav]').forEach(b => { if (b.dataset.fav === id) b.classList.toggle('on', !!favs[id]); b.setAttribute('aria-pressed', !!favs[id]); });
  updFavCount();
  if (favOnly) rebuildList();
}
function updFavCount() {
  const n = Object.keys(favs).length;
  const el = document.getElementById('fav-n'); if (el) el.textContent = n ? `(${n})` : '';
}
function setListMode(m) {
  favOnly = m === 'saved';
  document.querySelectorAll('#list-seg button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  if (favOnly) for (const f of Object.values(favs)) loadCC(f.cc);
  rebuildList();
}
async function shareStation(id) {
  const s = findStation(id); if (!s) return;
  const cp = cheapest(s);
  const name = s.name || s.brand || 'Fuel station';
  const url = `${location.origin}${location.pathname}?s=${encodeURIComponent(id)}`;
  const text = cp ? `${fuelLabel(cp)} ${cp.price.toFixed(3)} ${curLbl(cp.currency)} — ${name}${s.city ? ', ' + s.city : ''}` : name;
  if (navigator.share) {
    // A picture of the price travels better in WhatsApp/iMessage than a bare link; fall back to text+link when files can't be shared.
    let files; try { const f = await shareCardFile(cp ? `${cp.price.toFixed(3)} ${curLbl(cp.currency)}` : '', cp ? fuelLabel(cp) : '', name + (s.city ? ', ' + s.city : '')); if (f && navigator.canShare && navigator.canShare({ files: [f] })) files = [f]; } catch (_) {}
    try { await navigator.share(files ? { title: 'EuroFuelPrices', text, url, files } : { title: 'EuroFuelPrices', text, url }); } catch (_) {}
    return;
  }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); toast(t('copied')); } catch (_) { toast(url); }
}
// 1200x630 share picture drawn on a canvas (nothing leaves the device); null when canvas/toBlob is unavailable
async function shareCardFile(price, fuel, place) {
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 630;
  const g = cv.getContext && cv.getContext('2d'); if (!g || !cv.toBlob) return null;
  const fam = '"Bricolage Grotesque","Schibsted Grotesk",system-ui,sans-serif';
  g.fillStyle = '#0E1A29'; g.fillRect(0, 0, 1200, 630);
  g.fillStyle = '#0B8F6E'; g.fillRect(0, 0, 18, 630);
  g.fillStyle = '#9FB0C0'; g.font = `500 40px ${fam}`; g.fillText(fuel || 'EuroFuelPrices', 80, 150);
  g.fillStyle = '#F8FAFC'; g.font = `700 190px ${fam}`; g.fillText(price || '', 80, 360);
  g.fillStyle = '#E9EEF3'; g.font = `600 48px ${fam}`;
  let pl = place || ''; while (pl.length > 3 && g.measureText(pl).width > 1040) pl = pl.slice(0, -2);
  g.fillText(pl === place ? pl : pl + '…', 80, 470);
  g.fillStyle = '#5EEAD4'; g.font = `600 36px ${fam}`; g.fillText('eurofuelprices.com', 80, 560);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  return blob ? new File([blob], 'eurofuelprices.png', { type: 'image/png' }) : null;
}

// Country under the map centre (smallest containing bbox wins, so LU beats BE, MC beats FR…)
let _ccKey = '', _ccVal = null;
function centerCountry() {
  const c0 = map.getCenter(), key = c0.lat.toFixed(2) + ',' + c0.lng.toFixed(2) + ',' + _qVer;
  if (key === _ccKey) return _ccVal;
  _ccVal = centerCountry0(); _ccKey = key;
  return _ccVal;
}
function centerCountry0() {
  const c = map.getCenter(); const cands = [];
  for (const [cc, b] of Object.entries(CB)) if (b.contains(c)) cands.push([cc, (b.getNorth() - b.getSouth()) * (b.getEast() - b.getWest())]);
  if (!cands.length) return null;
  if (cands.length === 1) return cands[0][0];
  // Bounding boxes overlap (DE/AT/CH…): pick the candidate whose nearest loaded station is closest to the centre.
  const k = Math.cos(c.lat * Math.PI / 180);
  let best = null, bd = Infinity;
  for (const [cc] of cands) {
    for (const s of (data[cc] || [])) {
      if (!s.lat) continue;
      const d = (s.lat - c.lat) ** 2 + ((s.lon - c.lng) * k) ** 2;
      if (d < bd) { bd = d; best = cc; }
    }
  }
  if (best) return best;
  return cands.sort((x, y) => x[1] - y[1])[0][0];
}
const _cs = {};
function cstat(cc) {
  if (_cs[cc]) return _cs[cc];
  const arr = data[cc] || [];
  // p95 / d describe what a driver will pay (prices the data contradicts are left out). rp95 / rd are the plain medians over ALL
  // plausible prices — the same set meta.json's stats_eur is computed over, which is what exchange-rate derivation (fx, rtRate) needs.
  const med = (k, pick) => { const v = []; for (const s of arr) { const p = pick(s, k); if (p) v.push(p.price); } if (v.length < 5) return null; v.sort((a, b) => a - b); return v[v.length >> 1]; };
  return (_cs[cc] = { p95: med('P95', minOfTrusted), d: med('DIESEL', minOfTrusted), rp95: med('P95', minOf), rd: med('DIESEL', minOf), cur: metaOf[cc]?.currency || 'EUR' });
}

// ── "Worth the drive?" — break-even for ONE selected pump, from the user's position (or the map centre) ──
const ROAD_FACTOR = 1.3;                       // straight line -> typical road distance
const WORTH_NEAR_KM = 60;                      // GPS counts only for pumps this close; no verdict beyond twice that
function fuelKeysOf(s) {
  const ks = [];
  for (const p of (s.prices || [])) {
    if (p.basis === 'regulated_max' || !(p.price > 0) || p.plausible === false) continue;
    const k = fuelKeyOf(p); if (!ks.includes(k)) ks.push(k);
  }
  const order = ['P95', 'P98', 'DIESEL'];
  return ks.sort((a, b) => (order.indexOf(a) < 0 ? 9 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 9 : order.indexOf(b)));
}
function worthCalc(s, key) {
  const pP = minOf(s, key); if (!pP || !s.lat) return null;
  if (suspectLow(s.country, pP)) return null;       // no verdict built on a price the data itself contradicts
  const c = map.getCenter();
  // Your GPS position only counts when this pump is actually near you. Looking at another city (search, browsing), "is it worth
  // the drive?" from 660 km away is meaningless ("costs 1454 kr more"), so measure from the map centre instead.
  const near = myLat != null && dist(myLat, myLon, s.lat, s.lon) <= WORTH_NEAR_KM;
  const from = near ? { lat:myLat, lon:myLon, you:true } : { lat:c.lat, lon:c.lng, you:false };
  const dP = dist(from.lat, from.lon, s.lat, s.lon) * ROAD_FACTOR;
  if (dP > WORTH_NEAR_KM * 2) return null;
  let alt = null, altD = Infinity;
  for (const o of (data[s.country] || [])) {
    if (o.id === s.id || !o.lat) continue;
    const q = minOf(o, key); if (!q || q.currency !== pP.currency || suspectLow(o.country, q)) continue;
    const d = dist(from.lat, from.lon, o.lat, o.lon);
    if (d < altD) { altD = d; alt = { s:o, p:q }; }
  }
  if (!alt) return { from, dP, pP, alt:null };
  altD *= ROAD_FACTOR;
  const L = tank, burn = trip.cons / 100;                       // litres burnt per km
  const cost = (price, km) => (L + 2 * km * burn) * price;      // fill-up + the round trip's own fuel, at that pump's price
  const save = cost(alt.p.price, altD) - cost(pP.price, dP);
  const costAlt = cost(alt.p.price, altD);
  const brk = burn > 0 ? Math.max(0, (costAlt / pP.price - L) / (2 * burn)) : 0;   // one-way road km at which both cost the same
  return { from, dP, pP, alt, altD, save, brk };
}
function worthHtml(s, key) {
  const keys = fuelKeysOf(s).filter(k => car.type !== 'phev' || k === 'P95' || k === 'P98'); if (!keys.length) return '';
  if (!keys.includes(key)) key = keys.includes('P95') ? 'P95' : keys[0];
  const fl = k => k === 'P95' ? '95' : k === 'P98' ? '98+' : k === 'DIESEL' ? 'Diesel' : k;
  const w = worthCalc(s, key); if (!w) return '';
  const cur = w.pP.currency;
  const chips = keys.length > 1 ? `<div class="wk">${keys.map(k => `<button class="${k === key ? 'on' : ''}" data-on-click="setWorthKey('${escId(s.id)}','${k}')">${fl(k)}</button>`).join('')}</div>` : '';
  let body;
  if (!w.alt) body = `<div class="tverdict same">${t('worthClosest')}</div>`;
  else {
    const abs = money(Math.abs(w.save), cur), tol = 0.3;
    const cls = w.save > tol ? 'good' : w.save < -tol ? 'bad' : 'same';
    const head = cls === 'good' ? t('worthYes', { s: abs }) : cls === 'bad' ? t('worthNo', { s: abs }) : t('worthSame', { s: money(tol, cur) });
    body = `<div class="tverdict ${cls}">${head}<small>${t('worthVs', { d: fmtDist(w.dP), w: t(w.from.you ? 'worthYou' : 'worthMap'), n: esc(w.alt.s.name || w.alt.s.brand || '—'), a: fmtDist(w.altD), p: cTxtH(w.alt.p.price, cur) })} · ${t('worthBreak', { k: Math.round(w.brk) })}</small></div>`;
  }
  return `${chips}${body}${w.from.you ? '' : `<div class="wnote">${t('worthMapNote')}</div>`}`;
}
let _worthKey = '';
function setWorthKey(id, key) {
  _worthKey = key;
  const s = findStation(id), el = document.getElementById('worth-' + id);
  if (s && el) el.innerHTML = worthHtml(s, key);
}

let _pulse = null, _cheapBusy = false;
// resolves true once the country's file is in (it may already be downloading for another reason)
async function whenLoaded(cc, ms = 20000) {
  failedCC.delete(cc);               // an earlier failure must not end the wait before the new attempt has even started
  loadCC(cc);
  const t0 = Date.now();
  while (!loaded.has(cc) && !failedCC.has(cc) && Date.now() - t0 < ms) await _sleep(150);
  return loaded.has(cc);
}
async function cheapestInView() {
  buzz(10);
  if (_cheapBusy) return;
  _cheapBusy = true;
  try {
    const cc = centerCountry();
    if (!cc) { toast(t('cheapFar')); return; }
    // Zoomed out (or the country is still downloading): go to the country in the middle first, instead of answering
    // "Zoom in to a country first." — which was the very first thing a new visitor got from the most prominent button.
    if (map.getZoom() < 6 || !loaded.has(cc)) {
      toast(t('cheapZooming', { c: CNAMES[cc] || cc }), 2400);
      if (map.getZoom() < 6 && CB[cc]) map.fitBounds(CB[cc], { padding:[24, 24], animate:false });
      if (!(await whenLoaded(cc))) { toast(t('loadFailShort')); return; }
    }
    const b = map.getBounds();
    let best = null, n = 0, skipped = 0;
    for (const s of (data[cc] || [])) {
      if (!s.lat || !s.lon || !matches(s) || !b.contains([s.lat, s.lon])) continue;
      const p = cheapest(s);
      if (!p || p.price <= 0) continue;
      n++;
      if (suspectLow(cc, p) || memberOnly(s)) { skipped++; continue; }          // see "Headline claims"
      if (!best || p.price < best.p.price) best = { s, p };
    }
    if (!best) { toast(t('cheapNone')); return; }
    const { s, p } = best;
    map.flyTo([s.lat, s.lon], Math.max(map.getZoom(), 15), { duration: 1.1 });
    if (_pulse) map.removeLayer(_pulse);
    _pulse = L.marker([s.lat, s.lon], { icon: L.divIcon({ className:'', html:'<div class="pulse-ring"><i></i><i></i><i></i></div>', iconSize:[0,0] }), interactive:false, zIndexOffset:900 }).addTo(map);
    setTimeout(() => { if (_pulse) { map.removeLayer(_pulse); _pulse = null; } }, 6000);
    map.once('moveend', () => { setTimeout(() => { openStation(s); buzz([30, 40, 30]); }, 150); });
    toast(t('cheapResult', { p: cTxt(p.price, p.currency), n: s.name || s.brand || '—', c: n.toLocaleString() })
      + (skipped ? ' · ' + t('cheapSkipped', { n: skipped }) : ''), 5200);
  } finally { _cheapBusy = false; }
}


// ════════════════════════════════════════════════════
// Route planner (PREVIEW): cheapest pumps along a driving route
// A→B by the free OSRM demo (car, no ferries/tolls) · places by Nominatim on submit · corridor search over the
// country files already in the browser. Ranking = price incl. estimated detour fuel; display = "below route median".
// ════════════════════════════════════════════════════
// acpOv: a public AC price taken from a shared plan link; it wins over My car's own price for this session only and is never saved
const rt = { terrOn:1, maxDet:0, filt:store.get('efp_rt_filt', { only: '', skip: '' }), loads:[], dayH:0, edit:null, editList:null, acpOv:null, shMsg:null, from:null, to:null, fromTxt:'', toTxt:'', vias:[], w:3, hideUnknown:false, fill:'full', fuelPct:100, battPct:100, reserve:null, cruise:null, vot:0, destChg:false, asmOpen:false, detOpen:false, res:null, busy:false, status:'', pick:null, layer:null };
const RT_MAX_VIAS = 4, RT_RECENT_KEY = 'efp_rt_recent', RT_DISC_KEY = 'efp_rt_disc';
const RT_LOADS = { box: 0.10, trailer: 0.25, winter: 0.07, ac: 0.04 };   // rule-of-thumb additions to consumption (estimates, shown as such)
const rtLoadF = () => 1 + rt.loads.reduce((a, k) => a + (RT_LOADS[k] || 0), 0);
if (store.get(RT_RECENT_KEY, [])[0]) rtRecentApply(store.get(RT_RECENT_KEY, [])[0]);   // consts first: renderRoute can run before the route code further down
// Routing adapter: ONE place that talks to a router. rtRoute(a, b) -> { pts:[[lat,lon]...], km, min, ferry }.
// Switch provider by changing ROUTER (also add its host to the CSP connect-src and update rtNote; see docs/ROUTING_BACKEND_2026-11-06.md).
const ROUTER = 'valhalla';                     // 'valhalla' (FOSSGIS public, ferries) with automatic OSRM fallback | 'osrm' (demo, no ferries)
const OSRM = 'https://router.project-osrm.org/route/v1/driving/';
const VALHALLA = 'https://valhalla1.openstreetmap.de/route';
const VALHALLA_PROXY = '/api/route';          // Cloudflare Worker on this domain (worker/route/index.mjs)
function decodePoly6(str) {                    // Valhalla shape: Google polyline, 6 decimals
  const out = []; let i = 0, la = 0, lo = 0;
  const num = () => { let b, sh = 0, r = 0; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32); return (r & 1) ? ~(r >> 1) : (r >> 1); };
  while (i < str.length) { la += num(); lo += num(); out.push([la / 1e6, lo / 1e6]); }
  return out;
}
async function rtJson(url, ms) {               // fetch JSON with a hard timeout; any failure (network, HTTP, timeout, bad JSON) throws
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(url, { signal: ac.signal }); if (!r.ok) throw new Error('http ' + r.status); return await r.json(); } finally { clearTimeout(tm); }
}
function rtVTrip(tr) {                         // one Valhalla trip -> route object (shared by the main route and each alternate)
  if (!tr || tr.status !== 0) throw new Error('route');
  // R7: one entry per maneuver (length, time, motorway/ferry flag): speed per stretch is length/time. No elevation (not requested), so climbs are not modelled.
  const mv = tr.legs.flatMap(l => l.maneuvers || []), segs = mv.length ? mv.map(m => ({ km: m.length, min: m.time / 60, hw: !!m.highway, ferry: !!m.ferry })) : null;
  return { pts: tr.legs.flatMap(l => decodePoly6(l.shape)), km: tr.summary.length, min: tr.summary.time / 60, ferry: tr.legs.some(l => l.summary?.has_ferry), toll: !!(tr.summary.has_toll || tr.legs.some(l => l.summary?.has_toll)), via:'valhalla', segs };
}
async function rtValhalla(a, b, vs = []) {
  // alternates:2 rides on the same request (one call, the server asks for max 1 request/second); the main trip is always the router's best route
  const q = JSON.stringify({ locations:[a, ...vs, b].map(p => ({ lat:p.lat, lon:p.lon })), costing:'auto', directions_type:'maneuvers', alternates: vs.length ? 0 : 2 });   // Valhalla: alternatives only for two points
  // our own proxy first (cached, validated, one place to swap the provider: worker/route); if it is missing or down, the public server directly
  let j; try { j = await rtJson(`${VALHALLA_PROXY}?json=${encodeURIComponent(q)}`, 15000); } catch (_) { j = await rtJson(`${VALHALLA}?json=${encodeURIComponent(q)}`, 15000); }
  const m = rtVTrip(j.trip);
  m.alts = (j.alternates || []).map(x => { try { return rtVTrip(x.trip); } catch (_) { return null; } }).filter(Boolean);   // key absent on short routes: no alternatives
  return m;
}
async function rtOsrm(a, b, vs = []) {
  const j = await rtJson(`${OSRM}${[a, ...vs, b].map(p => p.lon + ',' + p.lat).join(';')}?overview=full&geometries=geojson&alternatives=${vs.length ? 'false' : '2'}`, 15000);
  if (j.code !== 'Ok' || !j.routes?.[0]) throw new Error(j.code || 'route');
  const one = r => ({ pts: r.geometry.coordinates.map(([lo, la]) => [la, lo]), km: r.distance / 1000, min: r.duration / 60, ferry: false, toll: false, via:'osrm', segs: null });
  return { ...one(j.routes[0]), alts: j.routes.slice(1, 3).map(one) };
}
// fb = Valhalla failed and OSRM answered (the footnote says so; OSRM does not route ferries)
async function rtRoute(a, b, vs = []) {
  if (ROUTER === 'valhalla') { try { return await rtValhalla(a, b, vs); } catch (_) { return { ...(await rtOsrm(a, b, vs)), fb: true }; } }
  return rtOsrm(a, b, vs);
}
const rtFuelKey = () => cmpKey === 'diesel' ? 'DIESEL' : 'P95';

// RT-PURE-BEGIN  (no DOM, no globals: extracted and tested by tools/test_route_model.js)
const RT_REAL = 0.75;       // share of the WLTP electric range assumed on a motorway start (assumption, stated in the note)
const RT_REF_KM = 100;      // the reference price is the median of pumps within this many km along the route
const RT_MIN_SAVE = 1;      // EUR: below this a stop is not called worth it
const rtMedian = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
// Energy walk. o = { km, cons (L/100 km, petrol only), tank (L), fuelL, reserveL, elecKm (electric km available), kwh100, elecEur (EUR/kWh), gEl (optional: L/100 km burnt for cabin heat while on battery) }
function rtPlan(o) {
  const e = Math.max(0, o.elecKm || 0), usable = Math.max(0, o.fuelL - o.reserveL);
  const ek = Math.min(o.km, e), petrolL = Math.max(0, o.km - e) * o.cons / 100 + ek * (o.gEl || 0) / 100;
  const kwh = ek * (o.kwh100 || 0) / 100;
  return { elecKm: ek, kwh, elecCost: o.elecEur ? kwh * o.elecEur : null, petrolL, arriveL: o.fuelL - petrolL,
    needStop: petrolL > usable + 1e-9, reachKm: e + usable / o.cons * 100 };
}
// One pump: detour priced electric while battery remains at that point, else petrol at this pump's price; litres bought = what is
// burned from here to the destination (capped by tank space); saving vs the reference price, net of the detour.
function rtCand(o, along, detourKm, eur, ref) {
  const e = Math.max(0, o.elecKm || 0), pAt = Math.max(0, along - e) * o.cons / 100, fuelAt = o.fuelL - pAt;
  const elec = along < e;
  const detourL = elec ? 0 : detourKm * o.cons / 100;
  const detourCost = elec ? detourKm * (o.kwh100 || 0) / 100 * (o.elecEur || 0) : detourL * eur;
  const restL = Math.max(0, o.km - Math.max(along, e)) * o.cons / 100;
  const litres = Math.max(0, Math.min(o.tank - (fuelAt - detourL), restL));
  return { detourCost, litres, fuelAt, saving: (ref - eur) * litres - detourCost, reachable: fuelAt - detourL >= o.reserveL - 1e-9 };
}
function rtRef(rows, along, fallback) {
  const near = rows.filter(r => Math.abs(r.along - along) <= RT_REF_KM), dated = near.filter(r => r.age != null);
  const pool = dated.length >= 3 ? dated : near;
  return pool.length ? rtMedian(pool.map(r => r.eur)) : fallback;
}
// 0 = dated and trusted, 1 = age unknown, 2 = not verified (unchanged 48 h+ flag `ps`, price the data contradicts, or country feed stale)
const rtTier = c => (c.ps || c.sus || c.stale || (c.age != null && c.age > 48)) ? 2 : c.age == null ? 1 : 0;

// ── Wave 1 (R7 energy per segment, R3 price-age range, R2 stop plan, R6 speed what-if) ──
// All constants below are estimates, shown to the user as such (see the assumptions panel); R11 data can replace the band numbers later.
const RT_V_REF = 110, RT_AERO = 0.6;     // R7: energy per km is 1.0 at 110 km/h; 60 % of it grows with speed squared (air drag), 40 % does not (rolling, drivetrain): rule of thumb, not measured for the Santa Fe
const RT_MARGIN = 0.1;                   // plan with 10 % more energy use than the model says, so the reserve holds
const RT_STOP_MIN = 10, RT_STOP_EUR = 2; // one fuel stop takes about 10 min and counts as about 2 EUR of hassle (this is what makes the plan prefer fewer stops)
const RT_MAX_STOPS = 3, RT_LITRES_SMALL = 8;
const rtMaxStops = km => Math.min(14, Math.max(RT_MAX_STOPS, Math.ceil(km / 250)));   // a 4000 km trip needs about 10 stops; 14 covers ~6000 km and keeps the planner fast (only the ~6 pumps within one tank's reach are tried per state)
const rtDedupe = n => (n || '').replace(/^(.+?)\s+\1(?=\s|$)/i, '$1');   // feeds repeat the brand: 'JET JET GOETTINGEN' -> 'JET GOETTINGEN'
const rtMinFill = tank => Math.min(tank, Math.max(10, Math.round(tank * 0.3)));   // a stop buys at least ~30 % of the tank (about 14 L on 47 L)
const rtSpeedF = v => (1 - RT_AERO) + RT_AERO * Math.pow(Math.min(140, Math.max(70, v)) / RT_V_REF, 2);
// R3: half-width of the price range in EUR/L by price age (hours); null = undated. Replaces the old 10 h cliff.
// `unc` (EUR/L) = measured error of an undated source (Germany via ANWB, from de_accuracy.json); only used for undated prices, never wider than the 0.10 default or narrower than 0.02
const rtBand = (age, unc) => age == null ? (unc > 0 ? Math.min(0.10, Math.max(0.02, unc)) : 0.10) : age <= 3 ? 0.01 : age <= 12 ? 0.02 : age <= 24 ? 0.04 : 0.07;
function rtFresh(list) {                 // list of { age } -> how current the prices behind a plan are
  const d = list.filter(x => x.age != null).map(x => x.age);
  return { n: list.length, nDated: d.length, minH: d.length ? Math.min(...d) : null, maxH: d.length ? Math.max(...d) : null };
}
// raw = [{ km, min, hw, ferry, flat }] (Valhalla maneuvers) -> [{ km, min, f }]; f = relative energy per km (0 on a ferry); cruise (km/h or null = as routed) replaces the speed on motorway stretches
function rtSegs(raw, cruise) {
  return raw.map(s => {
    if (s.ferry) return { km: s.km, min: s.min, f: 0, ferry: true };
    const v = s.min > 0 ? s.km / s.min * 60 : null, fast = cruise && s.hw && !s.flat;
    return { km: s.km, min: fast ? s.km / cruise * 60 : s.min, f: s.flat || (v == null && !fast) ? 1 : rtSpeedF(fast ? cruise : v) };
  });
}
// Cumulative energy walk. pts[i] = { km, L (load in km at reference speed), min }. Electric first (e km of load), then petrol.
function rtProfile(segs, o, scale) {
  const pts = [{ km: 0, L: 0, min: 0 }]; let km = 0, L = 0, min = 0;
  for (const s of segs) { km += s.km; L += s.km * s.f * (scale || 1); min += s.min; pts.push({ km, L, min }); }
  const e = Math.max(0, o.elecKm || 0), cons = o.cons / 100, gEl = (o.gEl || 0) / 100, kw = (o.kwh100 || 0) / 100;
  const P = x => cons * Math.max(0, x - e) + gEl * Math.min(x, e), K = x => kw * Math.min(x, e);
  const Lat = x => {
    if (x <= 0) return { L: 0, min: 0 };
    for (let i = 1; i < pts.length; i++) if (x <= pts[i].km + 1e-9) { const a = pts[i - 1], b = pts[i], u = b.km > a.km ? (x - a.km) / (b.km - a.km) : 0; return { L: a.L + u * (b.L - a.L), min: a.min + u * (b.min - a.min) }; }
    return { L: pts[pts.length - 1].L, min: pts[pts.length - 1].min };
  };
  let batEmpty = null;
  if (e > 0 && pts[pts.length - 1].L > e) for (let i = 1; i < pts.length; i++) if (pts[i].L >= e) { const a = pts[i - 1], b = pts[i]; batEmpty = a.km + (e - a.L) / (b.L - a.L) * (b.km - a.km); break; }
  return { pts, e, P, K, Lat, total: pts[pts.length - 1], batEmpty };
}
// How far the fuel `room` (litres above the reserve) carries: invert P (petrol for a load) to a load, then map the load back to km along the segments.
function rtReachKm(prof, room, o) {
  if (room < 0) return 0;
  const cons = o.cons / 100, gEl = (o.gEl || 0) / 100, e = prof.e;
  let L = e + (cons > 0 ? (room - gEl * e) / cons : Infinity);
  if (room < gEl * e) L = room / gEl;
  const pts = prof.pts;
  if (L >= pts[pts.length - 1].L) return pts[pts.length - 1].km;
  for (let i = 1; i < pts.length; i++) if (L <= pts[i].L) { const a = pts[i - 1], b = pts[i]; return b.L > a.L ? a.km + (L - a.L) / (b.L - a.L) * (b.km - a.km) : b.km; }
  return pts[pts.length - 1].km;
}
// R2 core. nodes (sorted by along) = [{ Pc (petrol burned before it), dL (detour litres, round trip), eur (price used for ranking), x (extra cost), minq (smallest sensible fill) }]
// g = { fuel0, tank, reserve, Ptot, maxStops, stopX (cost per stop apart from fuel), endEur }. Fuel levels in whole litres, DP over (stop, stops used, level after filling).
// Returns { stops:[{ node, T, a }], cost } or null. Arrival fuel a includes the pessimistic energy margin; every arrival (pumps and destination) is at least `reserve`.
function rtDP(nodes, g) {
  const Tmax = Math.floor(g.tank), N = nodes.length, K = g.maxStops, INF = 1e18;
  const best = Array.from({ length: N }, () => Array.from({ length: K + 1 }, () => new Float64Array(Tmax + 1).fill(INF)));
  const prev = Array.from({ length: N }, () => Array.from({ length: K + 1 }, () => new Array(Tmax + 1).fill(null)));
  let win = null, wc = INF;
  const finish = (F, Pfrom, c, back) => {
    const a = F - (g.Ptot - Pfrom);
    if (a >= Math.min(g.reserve, F) - 1e-9) { const tot = c - (g.endEur || 0) * Math.max(0, a - g.reserve); if (tot < wc) { wc = tot; win = back; } }
  };
  const step = (F, Pfrom, c, i, k, back) => {
    if (k >= K) return;
    for (let j = i + 1; j < N; j++) {
      const nd = nodes[j], a = F - (nd.Pc - Pfrom) - nd.dL / 2;
      if (a < Math.min(g.reserve, F) - 1e-9) break;            // pumps further on are even harder to reach (start fuel already under the reserve: only a burn-free arrival passes)
      for (let T = g.full ? (a + nd.minq <= Tmax + 1e-9 ? Tmax : Tmax + 1) : Math.max(Math.ceil(a + nd.minq - 1e-9), 0); T <= Tmax; T++) {   // g.full: every stop fills the tank (only where at least minq fits)
        const cc = c + (T - a) * nd.eur + g.stopX + nd.x;
        if (cc < best[j][k + 1][T]) { best[j][k + 1][T] = cc; prev[j][k + 1][T] = { j: back ? back.j : -1, k: back ? back.k : 0, T: back ? back.T : 0, a }; }
      }
    }
  };
  finish(g.fuel0, 0, 0, { j: -1, k: 0, T: 0 });
  step(g.fuel0, 0, 0, -1, 0, null);
  for (let j = 0; j < N; j++) for (let k = 1; k <= K; k++) for (let T = 0; T <= Tmax; T++) {
    const c = best[j][k][T]; if (c >= INF) continue;
    const F = T - nodes[j].dL / 2, back = { j, k, T };
    finish(F, nodes[j].Pc, c, back); step(F, nodes[j].Pc, c, j, k, back);
  }
  if (!win) return null;
  const stops = []; let cur = win;
  while (cur && cur.j >= 0) { const p = prev[cur.j][cur.k][cur.T]; stops.unshift({ node: cur.j, T: cur.T, a: p.a }); cur = p.j >= 0 ? { j: p.j, k: p.k, T: p.T } : null; }
  return { stops, cost: wc };
}
// The whole plan as ONE object (the frontend renders it; wave 2 adds fields, never reshapes).
// inp = { o (rtInputs + km), segs (raw maneuvers or null), min (route minutes if no segs), cands:[{ id, along, eur, detourKm, age, tier, ... }], asm:{ cruise, vot, fuelPct, battPct }, ref (route reference EUR/L), endEur }
function rtMakePlan(inp) {
  const o = inp.o, asm = inp.asm || {}, vot = asm.vot || 0, ref = inp.ref;
  const raw = inp.segs && inp.segs.length ? inp.segs : [{ km: o.km, min: inp.min || 0, flat: true }];
  const segs = rtSegs(raw, asm.cruise || null);
  if (inp.terr) rtTerrApply(segs, inp.terr);
  const mid = rtProfile(segs, o, 1), hi = rtProfile(segs, o, 1 + RT_MARGIN), lo = rtProfile(segs, o, 1 - RT_MARGIN);
  const minFill = rtMinFill(o.tank), tot = mid.total;
  const stopX = (inp.stopEur ?? RT_STOP_EUR) + vot * RT_STOP_MIN / 60;
  // candidates: dated, trusted pumps first (tier 0); undated ones (tier 1) only when no plan exists without them; unverified (tier 2) never.
  // one per slice of the route (the cheapest incl. its band), at most ~60
  const slice = Math.max(8, o.km / 60);
  const build = maxTier => {
    const bk = new Map();
    for (const c of inp.cands || []) {
      if ((c.tier > maxTier && !(c.tier === 1 && (c.cu || c.unc != null))) || c.along < 0 || c.along > o.km) continue;
      const band = rtBand(c.age, c.unc), key = Math.floor(c.along / slice), eff = c.eur + band / 2 + c.detourKm * 0.02;
      if (!bk.has(key) || eff < bk.get(key).eff) bk.set(key, { ...c, band, eff });
    }
    return [...bk.values()].sort((a, b) => a.along - b.along).map(c => {
      const m = mid.Lat(c.along), h = hi.Lat(c.along), elec = m.L < mid.e;
      return { c, m, h, elec, dL: elec ? 0 : c.detourKm * o.cons / 100, dEl: elec ? c.detourKm * (o.kwh100 || 0) / 100 * (o.elecEur || 0) : 0 };
    });
  };
  const base = { v: 1, km: o.km, minFillL: minFill, asm: { cruise: asm.cruise || null, vot, fuelPct: asm.fuelPct, battPct: asm.battPct, reserveL: o.reserveL, margin: RT_MARGIN } };
  const cs0 = build(0); let cs = cs0;
  const mk = (relaxed, full) => {
    const nodes = cs.map(x => ({ Pc: hi.P(x.h.L), dL: x.dL, eur: x.c.eur + x.c.band / 2, x: x.dEl + vot * x.c.detourKm / 60 + (inp.detourEur || 0) * x.c.detourKm,
      minq: relaxed ? 1 : (ref && x.c.eur <= ref * 0.88 ? Math.min(minFill, RT_LITRES_SMALL) : minFill) }));
    return rtDP(nodes, { fuel0: o.fuelL, tank: o.tank, reserve: o.reserveL, Ptot: hi.P(hi.total.L), maxStops: rtMaxStops(o.km), stopX, endEur: inp.endEur || 0, full });
  };
  const solve = full => { cs = cs0; const r = { s: mk(false, full), rx: false }; if (!r.s) { r.s = mk(true, full); r.rx = !!r.s; } if (!r.s) { cs = build(1); r.s = mk(false, full); if (!r.s) { r.s = mk(true, full); r.rx = !!r.s; } } return r; };
  let filled = asm.fill === 'full', r0 = solve(filled);   // the page always passes rt.fill ('full' by default); callers that pass nothing keep the cheapest-plan behaviour
  if (!r0.s && filled) { r0 = solve(false); filled = false; }      // a full tank at every stop does not always work out (a stop only fits when at least the minimum fill is missing): then partial fills, and the page says so
  let sol = r0.s, relaxed = r0.rx;
  const kwh = mid.K(tot.L);
  const energy = { elecKm: o.elecKm > 0 ? Math.min(o.km, mid.batEmpty != null ? mid.batEmpty : o.km) : 0, batEmptyAt: mid.batEmpty, kwh, elecCost: o.elecEur && kwh ? kwh * o.elecEur : null, petrolL: mid.P(tot.L), reachKm: 0 };
  energy.reachKm = rtReachKm(hi, o.fuelL - o.reserveL, o);   // how far the start fuel alone carries (with the margin)
  let why = null;                    // why there is no plan: a stretch no pump covers, too many stops for the planner, or something else
  if (!sol) {
    const full = rtReachKm(hi, o.tank - o.reserveL, o), seq = [0, ...cs.map(x => x.c.along), o.km]; let bad = null;
    for (let i = 1; i < seq.length; i++) { const lim = i === 1 ? energy.reachKm : full, d = seq[i] - seq[i - 1]; if (d > lim + 1e-9 && (!bad || d - lim > bad.over)) bad = { over: d - lim, at: seq[i - 1] + lim, to: seq[i] }; }
    const need = Math.ceil(Math.max(0, o.km - energy.reachKm) / Math.max(1, full));
    why = { kind: bad ? 'gap' : need > rtMaxStops(o.km) ? 'stops' : 'other', full: Math.round(full), need, max: rtMaxStops(o.km), at: bad ? Math.round(bad.at) : 0, to: bad ? Math.round(bad.to) : 0 };
  }
  if (!sol) return { ...base, why, filled, status: 'unreachable', stops: [], nStops: 0, relaxed: false, energy, fresh: rtFresh([]), areaFresh: rtFresh(cs.map(x => x.c)), time: { driveMin: tot.min, stopMin: 0, detourMin: 0, totalMin: tot.min }, fuelCost: null, arrive: null, track: [] };
  // walk the chosen stops with mid, pessimistic and optimistic energy to get litres, arrival fuel and the cost range
  let leave = o.fuelL, Pfrom = 0; const stops = [];
  sol.stops.forEach(s => {
    const x = cs[s.node], c = x.c, aMid = leave - (mid.P(x.m.L) - Pfrom) - x.dL / 2, q = Math.max(0, Math.min(s.T - s.a, o.tank - aMid));
    leave = aMid + q - x.dL / 2; Pfrom = mid.P(x.m.L);
    stops.push({ ...c, litres: q, cost: { mid: q * c.eur, lo: q * (c.eur - c.band), hi: q * (c.eur + c.band) }, fuelArrive: aMid, fuelAfter: aMid + q, detourL: x.dL,
      refDelta: ref != null ? ref - c.eur : null, reason: ref != null && c.age != null && ref - c.eur >= 0.02 ? 'cheap' : 'need' });
  });
  const arr = prof => {
    let l = o.fuelL, pf = 0;
    stops.forEach((s, i) => { const x = cs[sol.stops[i].node], pc = prof.P(prof.Lat(s.along).L); l = Math.min(o.tank, l - (pc - pf) - x.dL / 2 + sol.stops[i].T - sol.stops[i].a) - x.dL / 2; pf = pc; });   // each world buys the planned litres, a full tank stops it
    return l - (prof.P(prof.total.L) - pf);
  };
  const arrive = { mid: arr(mid), lo: arr(hi), hi: arr(lo) };
  const detourMin = stops.reduce((a, s) => a + s.detourKm, 0), n = stops.length;   // about 1 min per km of detour
  const fc = stops.reduce((a, s) => ({ mid: a.mid + s.cost.mid, lo: a.lo + s.cost.lo, hi: a.hi + s.cost.hi }), { mid: 0, lo: 0, hi: 0 });
  // track for the energy strip (R8): fuel (L) and battery (share of the start charge) at every segment end and around each stop
  const track = []; let bought = 0, si = 0;
  const batt = x => mid.e > 0 ? Math.max(0, 1 - x / mid.e) : 0, fuelAt = km => o.fuelL - mid.P(mid.Lat(km).L) + bought;
  for (const p of mid.pts) {
    while (si < n && stops[si].along <= p.km) { const a = stops[si].along, b = batt(mid.Lat(a).L); track.push({ km: a, fuelL: fuelAt(a), batt: b }); bought += stops[si].litres; track.push({ km: a, fuelL: fuelAt(a), batt: b }); si++; }
    track.push({ km: p.km, fuelL: fuelAt(p.km), batt: batt(p.L) });
  }
  return { ...base, status: 'ok', relaxed, filled, undated: stops.some(s => s.age == null), nUndated: stops.filter(s => s.age == null).length, stops, nStops: n, energy, arrive, fuelCost: n ? fc : { mid: 0, lo: 0, hi: 0 },
    fresh: rtFresh(stops), areaFresh: rtFresh(cs.map(x => x.c)), track,
    time: { driveMin: tot.min, stopMin: n * RT_STOP_MIN, detourMin, totalMin: tot.min + n * RT_STOP_MIN + detourMin },
    segs: segs.map((s, i) => ({ km: s.km, min: s.min, f: s.f, ferry: !!s.ferry, kmEnd: mid.pts[i + 1].km })) };
}
// R6: what does driving at `cruise` instead of "as routed" change? energy valued at the route reference price (EUR/L) and the electricity price
function rtSpeedCmp(raw, o, ref, cruise) {
  if (!cruise || !raw || !raw.length) return null;
  const one = c => { const p = rtProfile(rtSegs(raw, c), o, 1), L = p.total.L; return { min: p.total.min, eur: p.P(L) * ref + p.K(L) * (o.elecEur || 0) }; };
  const a = one(null), b = one(cruise), dMin = b.min - a.min, dEur = b.eur - a.eur;
  return { dMin, dEur, perHour: Math.abs(dMin) >= 1 ? Math.abs(dEur) / (Math.abs(dMin) / 60) : null };
}
// ── Wave 2 (R4 trip cost + alternatives, R5 fares, R9 border tankering, R10 noon rule). Same rule: no DOM, no globals. ──
const RT_FARE_OLD_DAYS = 90;             // a fare last seen longer ago is greyed and never counted
const RT_ALT_SLOWER = 60;                // min: an alternative slower than this is not worth offering (docs/ROUTING_TESTS)
const RT_NEAR_KM = 15;                   // a crossing endpoint must lie this close to the route to count as on it
const RT_TANK_DIFF = 0.03;               // EUR/L: below this the two sides of a border are the same price
const RT_TANK_SAVE = 1;                  // EUR: below this a border tip is not shown
const RT_NOON = { DE: { from: '2026-04-01' }, AT: { from: '2011-01-01', until: '2028-12-31' } };   // docs/NOON_RULE: rises only at 12:00 on the Europe/Berlin clock. Data, so a country can be switched off (or expire) without new code; other countries: no rule found, off.
const rtKm = (a, b, c, d) => { const r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r * Math.cos((a + c) / 2 * r); return 6371 * Math.hypot(x, y); };
// Routes worth offering next to the main one: not duplicates (same length and time), not more than RT_ALT_SLOWER min slower, at most 2.
function rtKeepAlts(main, alts) {
  const out = [];
  for (const a of alts || []) {
    const dup = [main, ...out].some(x => Math.abs(a.km - x.km) / x.km < 0.005 && Math.abs(a.min - x.min) < 1);
    if (!dup && a.min <= main.min + RT_ALT_SLOWER && out.length < 2) out.push(a);
  }
  return out;
}
const rtNearPts = (pts, p, km) => {      // some vertex of the route within km of p (cheap latitude test first)
  const dla = km / 111;
  for (let i = 0; i < pts.length; i++) if (Math.abs(pts[i][0] - p[0]) <= dla && rtKm(pts[i][0], pts[i][1], p[0], p[1]) <= km) return true;
  return false;
};
const rtFareAge = (e, now) => { const d = Date.parse(e.seen_on); return isNaN(d) ? Infinity : Math.floor((now - d) / 864e5); };
// Which entries of fares.json apply to a route r = { pts, ferry, toll, via, cc (countries driven) }. Never invents a price:
//  priced = trip_price of an entry seen within 90 days and convertible to EUR; unknown = matched but no usable trip price (none read, too old, no rate);
//  unmatched = the router flags a ferry or toll but no entry matched; noFlags = the OSRM fallback reports neither ferries nor tolls.
// Match: ferry entries need a ferry on the route and both endpoints near it; bridges and tunnels both endpoints near it; vignettes and toll notes every listed country driven. open:false (not built) never matches.
function rtFaresFor(fares, r, now, toEur) {
  const out = { priced: [], unknown: [], unmatched: false, noFlags: r.via === 'osrm' };
  for (const e of (fares && fares.entries) || []) {
    if (e.open === false) continue;
    const eps = (e.match && e.match.endpoints) || [], cc = r.cc || [];
    const hit = e.kind === 'vignette' || e.kind === 'toll-note' ? (e.countries || []).every(c => cc.includes(c))
      : e.kind === 'ferry' && !r.ferry ? false : eps.length > 0 && eps.every(p => rtNearPts(r.pts, p, RT_NEAR_KM));
    if (!hit) continue;
    const tp = e.trip_price, age = rtFareAge(e, now), old = !(age <= RT_FARE_OLD_DAYS), rate = tp ? toEur(tp.currency) : null;
    if (tp && !old && rate) out.priced.push({ e, amount: tp.amount, cur: tp.currency, eur: tp.amount * rate, age });
    else out.unknown.push({ e, old: !!tp && old, age });
  }
  out.unmatched = !!(r.ferry || r.toll) && !out.priced.length && !out.unknown.length;
  return out;
}
// Energy of one route (same walk as the plan: electric first, then petrol; the speed setting applies): { min, petrolL, kwh }
function rtRouteEnergy(r, o, cruise) {
  const raw = r.segs && r.segs.length ? r.segs : [{ km: r.km, min: r.min || 0, flat: true }];
  const p = rtProfile(rtSegs(raw, cruise || null), o, 1), L = p.total.L;
  return { min: p.total.min, petrolL: p.P(L), kwh: p.K(L) };
}
// Price per litre to value the fuel: what the plan pays per litre over its stops (with its range), else the route median. { u, h } = EUR/L and half-width.
function rtFuelUnit(P, median) {
  const L = (P.stops || []).reduce((a, s) => a + s.litres, 0);
  if (L > 0.5) { const c = P.stops.reduce((a, s) => ({ m: a.m + s.cost.mid, lo: a.lo + s.cost.lo, hi: a.hi + s.cost.hi }), { m: 0, lo: 0, hi: 0 }); return { u: c.m / L, h: (c.hi - c.lo) / 2 / L }; }
  return median != null ? { u: median, h: rtBand(24) } : null;
}
// Trip cost of one route. c = { o, cruise, vot, u, h, elecEur, fares, now, toEur, stopMin }. total = null when the fuel price is unknown.
function rtTripCost(r, c) {
  const en = rtRouteEnergy(r, c.o, c.cruise), fr = r.fr || (r.fr = rtFaresFor(c.fares, r, c.now, c.toEur));
  const fuel = c.u == null ? null : { lo: en.petrolL * (c.u - c.h), hi: en.petrolL * (c.u + c.h) };
  const elec = c.elecEur && en.kwh > 0.05 ? en.kwh * c.elecEur : null, fare = fr.priced.reduce((a, x) => a + x.eur, 0), min = en.min + (c.stopMin || 0);
  const total = fuel ? { lo: fuel.lo + (elec || 0) + fare, hi: fuel.hi + (elec || 0) + fare } : null, mid = total && (total.lo + total.hi) / 2;
  return { km: r.km, min, petrolL: en.petrolL, kwh: en.kwh, fuel, elec, fares: fr, fare, fareUnknown: !!(fr.unknown.length || fr.unmatched || fr.noFlags), total, mid, value: mid == null ? null : mid + (c.vot || 0) * min / 60 };
}
// Row labels: index of the Cheapest (lowest cost), Fastest (least time) and Balanced (cost plus value of time; only with a value of time) route; null when it cannot be told
function rtPick(costs, vot) {
  const known = costs.some(x => !x.fareUnknown), skipped = known && costs.some(x => x.fareUnknown);   // an unknown fare is not 0: rank cost only among routes whose fares are all known, when there are any
  const best = (f, k) => { let b = null; costs.forEach((x, i) => { const v = f(x); if (v != null && !(k && skipped && x.fareUnknown) && (b == null || v < f(costs[b]))) b = i; }); return b; };
  return { cheap: best(x => x.mid, 1), fast: best(x => x.min), bal: vot > 0 ? best(x => x.value, 1) : null, skipped };
}
// R9. Borders on the route from the trusted priced pumps (c = { s:{country}, along, eur, tier, detourKm }): the border lies between the last pump of one country and the first of the next.
function rtBorders(cands) {
  const by = {};
  for (const c of cands) if (c.tier === 0 || (c.tier === 1 && c.cu)) (by[c.s.country] = by[c.s.country] || []).push(c.along);
  const l = Object.keys(by).filter(k => by[k].length >= 2).map(k => ({ cc: k, med: rtMedian(by[k]), lo: Math.min(...by[k]), hi: Math.max(...by[k]) })).sort((a, b) => a.med - b.med);
  return l.slice(1).map((b, i) => ({ from: l[i].cc, to: b.cc, along: (l[i].hi + b.lo) / 2 }));
}
function rtTrackAt(track, km) {          // fuel (L) on the plan's track at km (before a purchase at exactly km)
  if (!track || !track.length) return null;
  for (let i = 1; i < track.length; i++) if (km <= track[i].km + 1e-9) {
    const a = track[i - 1], b = track[i];
    return b.km > a.km ? a.fuelL + Math.min(1, Math.max(0, (km - a.km) / (b.km - a.km))) * (b.fuelL - a.fuelL) : a.fuelL;
  }
  return track[track.length - 1].fuelL;
}
// Where to fill around each border, per fuel (cands carry only the selected fuel's prices): live pumps, never national averages, trusted and dated only (tier 0), reachable on the plan's own fuel track above the reserve.
// 'before' = the cheaper side is the country we leave: top up there, up to the tank space and what is burnt after the border. 'after' = the cheaper side is ahead and the plan stops before the border: skip that stop (reach check without its litres).
// Returns [{ from, to, along, dir, pump, diff (EUR/L), litres, save (EUR), planned }]; empty when data is thin.
function rtTank(cands, P, o, km) {
  if (!P || P.status !== 'ok' || !P.track || !P.track.length || !(o.cons > 0)) return [];
  const range = (o.tank - o.reserveL) / o.cons * 100, stops = P.stops, out = [], eff = c => c.eur + c.detourKm * 0.02;
  const fuel = x => rtTrackAt(P.track, x), dL = c => c.detourKm * o.cons / 100;
  const start = P.track[0].fuelL, boughtBefore = x => stops.filter(s => s.along < x).reduce((a, s) => a + s.litres, 0);
  // pessimistic like the plan (energy +10 %): fuel on arrival at c if `skip` litres of the plan's purchases were not made
  const reach = (c, skip) => { const bb = boughtBefore(c.along), burn = start + bb - fuel(c.along); return start - burn * (1 + RT_MARGIN) + bb - skip - dL(c) >= o.reserveL - 1e-9; };
  const cheapest = l => l.reduce((b, c) => (!b || eff(c) < eff(b) ? c : b), null);
  for (const b of rtBorders(cands)) {
    const A = cands.filter(c => (c.tier === 0 || (c.tier === 1 && c.cu)) && c.s.country === b.from && c.along <= b.along && c.along >= b.along - range && reach(c, 0));
    const B = cands.filter(c => (c.tier === 0 || (c.tier === 1 && c.cu)) && c.s.country === b.to && c.along >= b.along && c.along <= b.along + range);
    const pa = cheapest(A), pb0 = cheapest(B.filter(c => reach(c, 0))), nextStop = stops.find(s => s.along > b.along);
    const sA = stops.filter(s => s.s.country === b.from && s.along <= b.along && s.along >= b.along - range).pop();
    if (pa && pb0 && pb0.eur - pa.eur >= RT_TANK_DIFF) {   // before the border is cheaper: top up there, up to the tank space and what is burnt after the border
      const diff = pb0.eur - pa.eur, room = o.tank - (fuel(pa.along) - dL(pa)), burn = fuel(b.along) - fuel(nextStop ? nextStop.along : km);
      // a pump the plan already uses: only litres beyond its own purchase there that replace what the plan buys after the border are new
      const sp = stops.find(s => s.id === pa.id), after = stops.filter(s => s.along > b.along).reduce((a, s) => a + s.litres, 0);
      const litres = Math.max(0, sp ? Math.min(room - sp.litres, burn, after) : Math.min(room, burn)), save = diff * litres;
      if (save >= RT_TANK_SAVE) out.push({ from: b.from, to: b.to, along: b.along, dir: 'before', pump: pa, diff, litres, save, planned: stops.some(s => s.id === pa.id) });
    } else if (sA) {                                       // after the border is cheaper than the plan's stop before it: skip that stop if the fuel reaches the pump without its litres
      const pbn = cheapest(B.filter(c => reach(c, sA.litres)));
      if (!pbn || sA.eur - pbn.eur < RT_TANK_DIFF) continue;
      const diff = sA.eur - pbn.eur, room = o.tank - (fuel(pbn.along) - sA.litres - dL(pbn)), litres = Math.max(0, Math.min(sA.litres, room)), save = diff * litres;
      if (save >= RT_TANK_SAVE) out.push({ from: b.from, to: b.to, along: b.along, dir: 'after', pump: pbn, diff, litres, save, planned: stops.some(s => s.id === pbn.id) });
    }
  }
  return out;
}
// R10. Noon rule: today is an ISO date; false when the country has no rule (or it has expired).
const rtNoonOn = (cc, today) => { const c = RT_NOON[cc]; return !!c && today >= c.from && (!c.until || today <= c.until); };
function rtLastNoon(now) {               // most recent 12:00 on the Europe/Berlin clock, as a timestamp (shortcut: on the two DST change days the hour is off by one)
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(now)).map(x => [x.type, +x.value]));
  const off = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(now / 60000) * 60000;
  const noon = Date.UTC(p.year, p.month - 1, p.day, 12, 0) - off;
  return noon > now ? noon - 864e5 : noon;
}
// null = no note; 'hint' = a stop in DE/AT; 'risen' = also: the price was seen before the last noon, so it may have risen since (obs = timestamp, null when undated)
function rtNoonNote(cc, obs, now) {
  if (!rtNoonOn(cc, new Date(now).toISOString().slice(0, 10))) return null;
  return obs != null && obs < rtLastNoon(now) ? 'risen' : 'hint';
}
// R10b. Station note: null = no rule here; before = Berlin clock 00:00-12:00 (min = minutes to the next possible rise), else after the noon.
function rtNoonClock(cc, now) {
  if (!rtNoonOn(cc, new Date(now).toISOString().slice(0, 10))) return null;
  const min = Math.max(1, Math.round((rtLastNoon(now) + 864e5 - now) / 6e4));
  return { before: min <= 720, min };
}
// ── Wave 3 (R13 navigation links, R15 backup pump, R14 return trip, R16 AC verdict, R8 energy strip, R18 departure hint) ──
const RT_NAV_MAX = 3;                    // Google Maps takes 3 waypoints in a mobile link (docs/NAV_DEEPLINKS)
const rtLL = p => p.lat.toFixed(5) + ',' + p.lon.toFixed(5);
// Waze takes ONE destination and no waypoints. Plain https links, no tracking tag, built on the device.
const rtWazeUrl = p => `https://waze.com/ul?ll=${encodeURIComponent(rtLL(p))}&navigate=yes`;
// stops = [{lat,lon}] (1..n), dest = {lat,lon} -> per-leg Waze links, one Google link and one Apple link with every stop (null above RT_NAV_MAX stops)
function rtNavLinks(stops, dest) {
  const ok = stops.length > 0 && stops.length <= RT_NAV_MAX, enc = encodeURIComponent;
  return { waze: [...stops, dest].map(rtWazeUrl),
    google: ok ? `https://www.google.com/maps/dir/?api=1&destination=${enc(rtLL(dest))}&waypoints=${enc(stops.map(rtLL).join('|'))}&travelmode=driving&dir_action=navigate` : null,
    apple: ok ? `https://maps.apple.com/directions?destination=${enc(rtLL(dest))}${stops.map(s => '&waypoint=' + enc(rtLL(s))).join('')}&mode=driving` : null };
}
// items = [{ label, p:{lat,lon} }] -> one stop per line, coordinates on the line below
const rtNavText = items => items.map(x => `${x.label}\n   ${rtLL(x.p)}`).join('\n');
// R15. The next pump ahead of a planned stop, if its price turns out higher: nearest trusted (tier 0) pump at least 2 km further on that the fuel after the fill-up reaches
// above the reserve (pessimistic: petrol only, +10 %); only when none exists, the nearest of unknown age (tier 1). cands = every priced pump near the route.
function rtBackup(stop, cands, o) {
  for (const maxTier of [0, 1]) {
    let best = null;
    for (const c of cands || []) {
      if (c.id === stop.id || c.tier > maxTier || c.along < stop.along + 2) continue;
      const km = c.along - stop.along;
      if (stop.fuelAfter - km * o.cons / 100 * (1 + RT_MARGIN) - c.detourKm * o.cons / 100 < o.reserveL - 1e-9) continue;
      if (!best || c.along < best.pump.along) best = { pump: c, km };
    }
    if (best) return best;
  }
  return null;
}
// R14. Way back with a charger at the destination: the battery starts full again (fullKm = electric km on a full battery). Only petrol that is not burnt is counted; the charging itself is not priced.
function rtBackTrip(o, fullKm, km, refEur) {
  if (!(fullKm > 0) || !(o.cons > 0) || !(km > 0)) return null;
  const elecKm = Math.min(km, fullKm), litres = elecKm * Math.max(0, o.cons - (o.gEl || 0)) / 100;
  return { elecKm, litres, eur: refEur != null ? litres * refEur : null };
}
// R16. Does a public AC stop of `min` minutes pay against petrol? i = { chgKw (wall power), min, kwh100 (wall kWh/100 km), cons (L/100 km, battery empty), gEl (petrol L/100 km for heat while on battery),
// acEur (EUR/kWh), petrolEur (EUR/L), battKwh, leftKm (km left once the battery is empty), stopEur (a stop plus your time) }. null when any input is missing.
function rtAcVerdict(i) {
  if (![i.chgKw, i.kwh100, i.cons, i.acEur, i.petrolEur, i.min, i.leftKm].every(x => x > 0)) return null;
  let kwh = i.chgKw * i.min / 60; if (i.battKwh > 0) kwh = Math.min(kwh, i.battKwh);   // shortcut: the battery size counts as the room (gross figure), not the usable share
  const km = Math.min(i.leftKm, kwh / i.kwh100 * 100); kwh = km * i.kwh100 / 100;
  const litres = km * Math.max(0, i.cons - (i.gEl || 0)) / 100, saved = litres * i.petrolEur, cost = kwh * i.acEur, net = saved - cost - (i.stopEur || 0);
  return { min: i.min, kwh, km, litres, saved, cost, net, pays: net > 0, dearer: saved <= cost, breakEven: Math.max(0, i.cons - (i.gEl || 0)) * i.petrolEur / i.kwh100 };
}
// R8. Lines for the energy strip from the plan's track: x = share of the trip (0..1), fuel = share of the tank, batt = share of a full battery. batt is null for a car without electric range.
function rtStrip(P, o) {
  const tr = P && P.track; if (!tr || tr.length < 2 || !(P.km > 0) || !(o.tank > 0)) return null;
  const bp = (P.asm && P.asm.battPct != null ? P.asm.battPct : 100) / 100, cl = v => Math.min(1, Math.max(0, v));
  const low = tr.reduce((b, p) => p.fuelL < b.fuelL ? p : b, tr[0]);
  return { fuel: tr.map(p => [p.km / P.km, cl(p.fuelL / o.tank)]), batt: o.elecKm > 0 ? tr.map(p => [p.km / P.km, cl(p.batt * bp)]) : null, reserve: cl(o.reserveL / o.tank),
    marks: P.stops.map(s => ({ x: s.along / P.km, km: s.along, litres: s.litres })), batEmptyAt: P.energy ? P.energy.batEmptyAt : null, low: { km: low.km, L: low.fuelL } };
}
// R18. Cheapest weekday and two local hours of one country and fuel from data/price_cycles.json (docs/PRICE_CYCLES.md, same decode as cheapest_windows, width 2).
// Only with every cell at min_n samples (12) and a real dip (RT_CYC_DROP % below the series' own baseline); else null (nothing is shown). wd 0 = Monday, hours are local time.
const RT_CYC_MIN_N = 12, RT_CYC_DROP = 0.3, RT_CYC_A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function rtCycCell(c, i) { const a = c.slice(i * 3, i * 3 + 3), v = RT_CYC_A64; return { lvl: ((v.indexOf(a[0]) << 6 | v.indexOf(a[1])) - 2048) * 0.01, n: v.indexOf(a[2]) }; }
function rtDepartHint(file, cc, fuel) {
  const st = file && file.schema === 1 && file.series && file.series[cc] && file.series[cc][fuel], c = st && st.c;
  if (typeof c !== 'string' || c.length !== 504 || /[^A-Za-z0-9_-]/.test(c)) return null;
  let best = null;
  for (let wd = 0; wd < 7; wd++) for (let hr = 0; hr < 24; hr++) {
    const a = rtCycCell(c, wd * 24 + hr), b = rtCycCell(c, ((wd + (hr === 23 ? 1 : 0)) % 7) * 24 + (hr + 1) % 24);   // 23:00 pairs with 00:00 of the next day
    if (Math.min(a.n, b.n) < RT_CYC_MIN_N) continue;
    const lvl = (a.lvl + b.lvl) / 2;
    if (!best || lvl < best.lvl) best = { wd, hr, width: 2, lvl: Math.round(lvl * 100) / 100, n: Math.min(a.n, b.n) };
  }
  return best && best.lvl <= -RT_CYC_DROP ? best : null;
}
// RT-PURE-END
// TRD-PURE-BEGIN  (no DOM; needs rtDepartHint above: extracted and tested by tools/test_trends.js)
// "Usually cheapest" per country: the cheapest weekday and local time of day per fuel, from the same decode and thresholds as the departure hint (min 12 samples per cell, a dip of at least 0.3 %). Nothing when the series is too thin.
const TRD_FUELS = ['p95', 'diesel'];
function trdPart(hr) { return hr < 6 ? 'night' : hr < 12 ? 'morning' : hr < 18 ? 'afternoon' : 'evening'; }
function trdLines(file, cc) { const o = []; for (const f of TRD_FUELS) { const h = rtDepartHint(file, cc, f); if (h) o.push({ fuel: f, wd: h.wd, part: trdPart(h.hr) }); } return o; }
// TRD-PURE-END
// CHG-PURE-BEGIN  (no DOM, no globals: extracted and tested by tools/test_chargers.js)
const CHG_F = { free: 1, card: 2, notice: 4, pay: 8, hint: 16, note: 32, tether: 64, fee: 128, h24: 256 };   // flag bits of data/ev_<cc>.json, docs/CHARGERS_PIPELINE.md
const CHG_OLD_DAYS = 90, CHG_STALE_DAYS = 21, CHG_RADIUS_KM = 2, CHG_MAX_LIST = 5;
// Same key space as src/chargers.py norm_op: operator names in the data files and in web/ac_tariffs.json meet here.
const chgNorm = s => String(s || '').toLowerCase().replace(/&/g, ' ').replace(/\./g, '').replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9åäöæøü ]+/g, ' ')
  .replace(/\b(sverige|sweden|norge|norway|danmark|deutschland|germany|ab|as|asa|a s|gmbh|se|no)\b/g, ' ').split(/\s+/).filter(Boolean).join(' ');
const chgNum = v => typeof v === 'number' && isFinite(v);
const chgDays = (d, now) => { const x = Date.parse(d); return isNaN(x) ? Infinity : Math.floor((now - x) / 864e5); };
// Decode one data file (rows are [lat, lon, opIdx (1-based, 0 unknown), kW, points, flags, verifiedYY, title]); null when it is not schema 1.
function chgDecode(j) {
  if (!j || j.v !== 1 || !Array.isArray(j.s) || !Array.isArray(j.ops)) return null;
  const notes = {}; for (const n of j.notes || []) if (Array.isArray(n) && typeof n[1] === 'string') notes[n[0]] = n[1];
  const posts = [];
  j.s.forEach((r, i) => {
    if (!Array.isArray(r) || !chgNum(r[0]) || !chgNum(r[1]) || Math.abs(r[0]) > 90 || Math.abs(r[1]) > 180) return;
    const oi = r[2] | 0;
    posts.push({ i, cc: String(j.cc || ''), lat: r[0], lon: r[1], op: oi > 0 && j.ops[oi - 1] ? String(j.ops[oi - 1]) : '', kw: +r[3] > 0 ? +r[3] : 0, pts: +r[4] > 0 ? +r[4] : 0,
      f: r[5] | 0, yy: +r[6] > 0 ? +r[6] : 0, title: typeof r[7] === 'string' ? r[7] : '', note: notes[i] || '', dc: j.kind === 'dc', mask: r[8] | 0 });
  });
  return { dc: j.kind === 'dc', conn: j.conn && typeof j.conn === 'object' ? j.conn : {}, cc: String(j.cc || ''), generated: String(j.generated || '').slice(0, 10), sources: Array.isArray(j.sources) ? j.sources.map(String) : [], attribution: Array.isArray(j.attribution) ? j.attribution.map(String) : [], posts };
}
// Which hand-kept tariff entry (web/ac_tariffs.json) belongs to an operator name in country cc: names compared after chgNorm, country must be listed. Null = no entry.
function chgMatchTariff(entries, cc, op) {
  const k = chgNorm(op); if (!k || !Array.isArray(entries)) return null;
  const hit = entries.filter(e => e && Array.isArray(e.countries) && e.countries.includes(cc) && e.match && [...(e.match.ocm_names || []), ...(e.match.nobil_names || [])].some(n => chgNorm(n) === k));
  return hit.find(e => e.ac) || hit[0] || null;
}
// Price of one post per kWh. Order: the source says free (flag) > your own price > the operator's list price (greyed and unused after 90 days) > not published. Never invented.
function chgPrice(post, entry, own, now) {
  if (post.f & CHG_F.free) return { kind: 'free' };
  if (own && own.p > 0 && own.cur) return { kind: 'own', lo: own.p, hi: own.p, cur: own.cur, start: null, idle: null };
  const a = entry && entry.ac;
  if (!a || !chgNum(a.adhoc_kwh)) return { kind: 'none' };
  const age = chgDays(entry.seen_on, now), hi = chgNum(a.adhoc_kwh_max) && a.adhoc_kwh_max > a.adhoc_kwh ? a.adhoc_kwh_max : a.adhoc_kwh;
  return { kind: age <= CHG_OLD_DAYS ? 'list' : 'old', lo: a.adhoc_kwh, hi, cur: a.currency, from: hi > a.adhoc_kwh || /\bfrom\b/i.test(a.basis || ''), start: chgNum(a.start_fee) ? a.start_fee : null,
    idle: a.idle_fee && chgNum(a.idle_fee.amount) ? a.idle_fee : null, seen: entry.seen_on, member: chgNum(a.member_kwh) ? a.member_kwh : null, memberSub: !!a.subscription_needed_for_member };
}
// Minutes to charge kwh at the lower of the post's and the car's rate. The car's rate must be known (otherwise null: no time, no time-based fee).
const chgMinutes = (kwh, postKw, carKw) => kwh > 0 && carKw > 0 ? kwh / (postKw > 0 ? Math.min(postKw, carKw) : carKw) * 60 : null;
// Cost of a charge of kwh over min minutes: energy + start fee (when published) + an idle fee only when its unit is stated and the charge runs past its limit.
function chgCost(pr, kwh, min) {
  if (pr.kind === 'free') return { lo: 0, hi: 0, free: true };
  if ((pr.kind !== 'own' && pr.kind !== 'list' && pr.kind !== 'default') || !(kwh > 0)) return null;
  const i = pr.idle, over = i && min != null && i.currency === pr.cur && chgNum(i.after_min) && min > i.after_min;
  const idle = over ? (i.unit === 'minute' ? i.amount * (min - i.after_min) : i.unit === 'session' ? i.amount : 0) : 0, start = pr.start > 0 ? pr.start : 0;
  return { lo: kwh * pr.lo + start + idle, hi: kwh * pr.hi + start + idle, free: false, startIn: start > 0, idleIn: idle > 0 };
}
// Order for the destination list: known cost first (cheapest first), then free, then price not published; ties by distance. Items: { free, eur (number or null), km }.
const chgRank = items => { const g = x => x.free ? 1 : x.eur != null ? 0 : 2; return [...items].sort((a, b) => g(a) - g(b) || (g(a) === 0 ? a.eur - b.eur : 0) || a.km - b.km); };
const chgKm = (a, b, c, d) => Math.hypot((d - b) * Math.cos((a + c) / 2 * Math.PI / 180), c - a) * 111.195;
// Posts within km of a point, nearest first ([{ p, km }]); max limits the result.
function chgNearest(posts, lat, lon, km, max) {
  const dy = km / 111.195, dx = dy / Math.max(0.2, Math.cos(lat * Math.PI / 180)), out = [];
  for (const p of posts || []) { if (Math.abs(p.lat - lat) > dy || Math.abs(p.lon - lon) > dx) continue; const d = chgKm(lat, lon, p.lat, p.lon); if (d <= km) out.push({ p, km: d }); }
  out.sort((a, b) => a.km - b.km); return max ? out.slice(0, max) : out;
}
const chgKwGroup = kw => !(kw > 0) ? 'unk' : kw <= 7.4 ? 'low' : kw <= 22 ? 'mid' : 'high';
const chgKwCounts = posts => { const c = { low: 0, mid: 0, high: 0, unk: 0 }; for (const p of posts) c[chgKwGroup(p.kw)]++; return c; };
const chgParking = f => f & CHG_F.fee ? 'yes' : f & CHG_F.hint ? 'hint' : 'none';
const chgTags = f => ['free', 'card', 'notice', 'pay', 'tether', 'h24'].filter(k => f & CHG_F[k]);
const chgStale = (generated, now) => { const d = chgDays(generated, now); return d > CHG_STALE_DAYS && d !== Infinity ? d : 0; };
// CHG-PURE-END
// SH-PURE-BEGIN  (no DOM, no globals: extracted and tested by tools/test_share.js)
// Share a plan as a link: '#p1=<base64url of compact JSON>'. Only the plan inputs travel: the route endpoints (typed name + coordinates),
// fuel type, start fuel and battery, reserve, cruise speed, value of time, destination-charging tick, 'hide unknown' tick and a chosen public AC price.
// Never in the link: home tariff, home address (unless you start from it), car profile, anything personal. Unknown versions and damaged links give a status, never an exception.
const SH_VER = 1, SH_MAX = 1500, SH_NAME = 80;
const shInt = (x, lo, hi) => (typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi) ? Math.round(x) : null;
const shNum = (x, lo, hi, d) => (typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi) ? Math.round(x * d) / d : null;
function shPlace(p) {
  if (!p || typeof p !== 'object') return null;
  const la = shNum(p.la, -90, 90, 1e4), lo = shNum(p.lo, -180, 180, 1e4);
  if (la == null || lo == null) return null;
  let n = typeof p.n === 'string' ? p.n.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, SH_NAME).trim() : '';
  if (!n) n = la + ', ' + lo;                              // rtGo needs a non-empty text
  return { la, lo, n };
}
// Canonical state or null. Optional fields (r, s, a, d, h) may be missing; everything else must be present and in range.
function shNorm(x) {
  if (!x || typeof x !== 'object') return null;
  const f = shPlace(x.f), t = shPlace(x.t), w = x.w, k = x.k;
  let vi = null;
  if (x.vi != null) { if (!Array.isArray(x.vi) || x.vi.length > 2) return null; vi = x.vi.map(shPlace); if (vi.some(p => !p)) return null; }
  if (!f || !t || ![2, 3, 5].includes(w) || (k !== 'P' && k !== 'D')) return null;
  const fp = shInt(x.fp, 0, 100), bp = shInt(x.bp, 0, 100), v = shInt(x.v, 0, 1000);
  if (fp == null || bp == null || v == null) return null;
  const r = x.r == null ? null : shNum(x.r, 0, 200, 10), s = x.s == null ? null : shInt(x.s, 30, 200);
  if ((x.r != null && r == null) || (x.s != null && s == null)) return null;
  let a = null;
  if (x.a != null) {
    const p = x.a && shNum(x.a.p, 0, 100, 1e4), c = x.a && x.a.c;
    if (!p || typeof c !== 'string' || !/^[A-Z]{3}$/.test(c)) return null;
    a = { p, c };
  }
  const o = { f, t, w, k, fp, bp, r, s, v, d: x.d ? 1 : 0, h: x.h ? 1 : 0, a };
  if (vi && vi.length) o.vi = vi;                          // via stops: optional, absent when there are none
  return o;
}
const shB64 = s => { const b = new TextEncoder().encode(s); let o = ''; for (let i = 0; i < b.length; i++) o += String.fromCharCode(b[i]); return btoa(o).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const shUnB64 = s => { const o = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), b = new Uint8Array(o.length); for (let i = 0; i < o.length; i++) b[i] = o.charCodeAt(i); return new TextDecoder('utf-8', { fatal: true }).decode(b); };
function shEncode(state) {                                 // '#p1=...' or null when the state is invalid / too long
  const S = shNorm(state); if (!S) return null;
  const j = { f: S.f, t: S.t, w: S.w, k: S.k, fp: S.fp, bp: S.bp, v: S.v };
  if (S.vi) j.vi = S.vi; if (S.r != null) j.r = S.r; if (S.s != null) j.s = S.s; if (S.d) j.d = 1; if (S.h) j.h = 1; if (S.a) j.a = S.a;
  const h = '#p' + SH_VER + '=' + shB64(JSON.stringify(j));
  return h.length <= SH_MAX ? h : null;
}
// { st:'none' } not a plan link (other features may use the hash) | { st:'ver', v } newer/other format | { st:'bad' } damaged | { st:'ok', state }
function shDecode(hash) {
  const m = /^#?p(\d{1,4})(?:=(.*))?$/s.exec(typeof hash === 'string' ? hash : '');
  if (!m) return { st: 'none' };
  if (+m[1] !== SH_VER) return { st: 'ver', v: +m[1] };
  try {
    if (!m[2] || m[2].length > SH_MAX || !/^[A-Za-z0-9_-]+$/.test(m[2])) return { st: 'bad' };
    const S = shNorm(JSON.parse(shUnB64(m[2])));
    return S ? { st: 'ok', state: S } : { st: 'bad' };
  } catch (_) { return { st: 'bad' }; }
}
// SH-PURE-END
function rtElecEur() {                           // car.elec is in car.elecCur (local currency per kWh) -> EUR
  if (!car.elec) return null;
  const cur = car.elecCur || ctyCur(); if (cur === 'EUR') return car.elec;
  const c = metaCountries.find(m => m.currency === cur), r = c && fx(c.country);
  return r ? car.elec * r : null;
}
const acpNow = () => rt.acpOv || (car.acp > 0 && car.acpCur ? { p: car.acp, cur: car.acpCur } : null);
function rtInputs() {
  const phev = car.type === 'phev' && car.batt && car.range, eff = (car.eff || 90) / 100;
  const def = Math.min(Math.round(tank), 10);   // default reserve 10 L (owner's rule)
  const tn = phev ? tmpNow() : { T: null }, x = phevF(tn.T), k100 = phev ? carKwh100(1 / eff) : 0;   // temperature known: range, kWh and petrol follow the My car curve; unknown: unchanged
  return { cons: (car.cons || trip.cons) * (phev ? x.mp : 1) * rtLoadF(), withCar: !!car.cons, phev: !!phev, tank, fuelL: tank * rt.fuelPct / 100, reserveL: Math.min(tank, rt.reserve ?? def), defReserve: def,
    elecKm: phev ? car.range * RT_REAL * x.f * rt.battPct / 100 : 0, elecKmFull: phev ? car.range * RT_REAL * x.f : 0, kwh100: k100 * x.mEl, gEl: x.gk * k100, elecEur: phev ? rtElecEur() : null, T: tn.T, tSrc: tn.src };
}
function rtSet(k, v) {
  rt[k] = v; if (rt.res?.cands) rtRank(); renderRoute();
  document.querySelector(`#rt-asm [data-k="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true });   // the re-render replaced the chip: keep the keyboard place
}

function renderRoute() {
  const el = document.getElementById('route-body'); if (!el) return;
  const lbl = (side) => rt[side] ? esc(rt[side + 'Txt'] || '') : esc(rt[side + 'Txt'] || '');
  el.innerHTML = (rt.shMsg ? `<p class="cmp-note" id="rt-sh-msg" role="status" style="margin:0 0 10px">${esc(rt.shMsg())}</p>` : '') + `
    <div class="tcard">
      <label style="margin-top:0">${t('rtFrom')}</label>
      <div class="rt-field"><input id="rt-from" data-ac="from" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ac-list" autocomplete="off" value="${lbl('from')}" placeholder="${t('rtPh')}" data-on-input="rtTxt('from',this.value)" data-on-keydown="if(event.key==='Enter')rtGo()">
        <button type="button" title="${t('rtMyLoc')}" aria-label="${t('rtMyLoc')}" data-on-click="rtUseMe()">${ico('locate')}</button><button type="button" title="${t('rtPickMap')}" aria-label="${t('rtPickMap')}" data-on-click="rtPickOnMap('from')">${ico('map')}</button></div>
      ${rt.vias.map((v, i) => `<label>${t('rtStopN', { n: i + 1 })}</label><div class="rt-field"><input id="rt-via${i}" data-ac="via${i}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ac-list" autocomplete="off" value="${esc(v.txt)}" placeholder="${t('rtPh')}" data-on-input="rtViaTxt(${i},this.value)" data-on-keydown="if(event.key==='Enter')rtGo()">${i ? `<button type="button" title="${t('rtViaUp')}" aria-label="${t('rtViaUp')}" data-on-click="rtViaUp(${i})">↑</button>` : ''}<button type="button" title="${t('rtPickMap')}" aria-label="${t('rtPickMap')}" data-on-click="rtPickOnMap('via${i}')">${ico('map')}</button><button type="button" title="${t('rtStopDel')}" aria-label="${t('rtStopDel')}" data-on-click="rtViaDel(${i})">${ico('close')}</button></div>`).join('')}
      <label>${t('rtTo')}</label>
      <div class="rt-field"><input id="rt-to" data-ac="to" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ac-list" autocomplete="off" value="${lbl('to')}" placeholder="${t('rtPh')}" data-on-input="rtTxt('to',this.value)" data-on-keydown="if(event.key==='Enter')rtGo()">
        <button type="button" title="${t('rtPickMap')}" aria-label="${t('rtPickMap')}" data-on-click="rtPickOnMap('to')">${ico('map')}</button></div>
      <div style="display:flex;flex-wrap:wrap;gap:4px 18px">${rt.vias.length < RT_MAX_VIAS ? `<button type="button" class="rt-lnk" style="margin:0 0 10px" data-on-click="rtViaAdd()">+ ${t('rtStopAdd')}</button>` : ''}<button type="button" class="rt-lnk" style="margin:0 0 10px" data-on-click="rtSwap()">⇅ ${t('rtSwap')}</button></div>
      ${(() => { const o = rtInputs(), chip = (k, v, on, txt) => `<button class="${on ? 'on' : ''}" data-k="${k}" data-v="${v}" aria-pressed="${on}" data-on-click="rtSet('${k}',${v})">${txt}</button>`, rs = [...new Set([o.defReserve, 5, 10, 15])].sort((a, b) => a - b);
        const sum = [t('rtAsmCar', { t: Math.round(o.tank), c: dec((Math.round(o.cons * 10) / 10).toFixed(1)) }), (rt.fill === 'need' ? t('rtAsmNeed') : t('rtAsmFull')), t('rtAsmFuel', { f: rt.fuelPct }) + (o.phev ? ' ' + t('rtAsmBatt', { b: rt.battPct }) : ''), rt.cruise ? t('rtAsmSpd', { s: rt.cruise }) : t('rtAsmSpdAuto'), rt.vot ? t('rtAsmVot', { v: rtM(rt.vot) }) : t('rtAsmVotNo'), ...(o.phev && rt.destChg ? [t('rtAsmDest')] : [])].join(' · ');
        return `<details class="car-box ev-box mc-fold" id="rt-asm" ${rt.asmOpen ? 'open' : ''} data-on-toggle="rtOpen('asm',this.open)"><summary>${t('rtAsmTitle')}<small>${esc(sum)}</small></summary>
          <p class="mc-hint">${t('rtAsmIntro')}</p>
          <label>${t('rtFill')}</label><div class="tchips">${[['full', t('rtFillFull')], ['need', t('rtFillNeed')]].map(([v, x]) => `<button class="${rt.fill === v ? 'on' : ''}" data-k="fill" data-v="${v}" aria-pressed="${rt.fill === v}" data-on-click="rtSet('fill','${v}')">${x}</button>`).join('')}</div>
          <p class="mc-hint">${t('rtFillH')}</p>
          <label>${t('rtFuelNow')}</label><div class="tchips">${[25, 50, 75, 100].map(v => chip('fuelPct', v, rt.fuelPct === v, v + ' %')).join('')}</div>`
          + (o.phev ? `<label>${t('rtBattNow')}</label><div class="tchips">${[0, 50, 100].map(v => chip('battPct', v, rt.battPct === v, v + ' %')).join('')}</div>` : '')
          + `<label>${t('rtReserve')}</label><div class="tchips">${rs.map(v => chip('reserve', v, o.reserveL === v, v + ' L')).join('')}</div>
          <label>${t('rtWidth')}</label><div class="tchips">${[2, 3, 5].map(w => `<button class="${rt.w === w ? 'on' : ''}" aria-pressed="${rt.w === w}" data-on-click="rtWidth(${w})">${w} km</button>`).join('')}</div>
          <label class="nav-rem" style="margin-top:10px"><input type="checkbox" ${rt.hideUnknown ? 'checked' : ''} data-on-change="rtHideUnknown(this.checked)"> <span>${t('rtHideUnknown')}</span></label>
          <p class="mc-hint"><button type="button" class="rt-lnk" data-on-click="goTab('car')">${t('rtCarEdit')}</button></p>
          <label>${t('rtSpeed')}</label><div class="tchips">${[null, 90, 110, 130].map(v => chip('cruise', v, rt.cruise === v, v ? v + ' km/h' : t('rtSpeedAuto'))).join('')}</div>
          <p class="mc-hint">${t('rtSpeedH')}</p><div id="rt-spd-out">${rtSpeedLine(rt.res)}</div>
          <label>${t('rtVot')}</label><div class="tchips">${[0, 10, 20, 40].map(v => chip('vot', v, rt.vot === v, v ? rtM(v) + '/h' : t('rtVotOff'))).join('')}</div>
          <p class="mc-hint">${t('rtVotH')}</p>
          <label>${t('rtDayHrs')}</label><div class="tchips">${[0, 6, 8, 10].map(v => chip('dayH', v, (rt.dayH || 0) === v, v ? v + ' h' : t('rtDayOff'))).join('')}</div>` + rtLoadHtml() + rtDiscHtml() + rtFiltHtml() + rtTerrSetHtml()
          + (o.phev ? `<label class="nav-rem"><input type="checkbox" data-k="destChg" data-v="${rt.destChg}" ${rt.destChg ? 'checked' : ''} data-on-change="rtSet('destChg',this.checked)"> <span>${t('rtDestChg')}</span></label><p class="mc-hint">${t('rtDestChgH')}</p>` : '') + `</details>`; })()}
      <button class="rt-go" id="rt-go" data-on-click="rtGo()" ${rt.busy ? 'disabled' : ''}>${ico('search')} ${t('rtGo')}</button>
    </div>
    ${rtRecentHtml()}
    <div id="rt-out"></div>
    <p class="cmp-note">${t('rtNote')}</p>${(o => o.phev && o.T != null ? `<p class="cmp-note">${esc(t('rtTemp', { t: Math.round(o.T), s: t('mxSrc_' + o.tSrc) }))}</p>` : '')(rtInputs())}`;
  rtRenderOut();
}
function rtOpenAsm() { rt.asmOpen = true; const d = document.getElementById('rt-asm'); if (d) { d.open = true; d.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
function rtSetStatus(msg) { rt.status = msg; const o = document.getElementById('rt-out'); if (o && rt.busy) o.innerHTML = `<p class="empty" style="padding:14px 0"><i class="spin"></i> ${esc(msg)}</p>`; }

function rtViaAdd() { if (rt.vias.length >= RT_MAX_VIAS) return; rt.vias.push({ txt: '', ll: null }); rt.res = null; renderRoute(); document.getElementById('rt-via' + (rt.vias.length - 1))?.focus(); }
function rtViaDel(i) { rt.vias.splice(i, 1); rt.res = null; renderRoute(); }
function rtViaUp(i) { if (i < 1) return; [rt.vias[i - 1], rt.vias[i]] = [rt.vias[i], rt.vias[i - 1]]; rt.res = null; renderRoute(); }
function rtSwap() {                                      // start <-> end, and the stops in reverse order
  [rt.from, rt.to] = [rt.to, rt.from]; [rt.fromTxt, rt.toTxt] = [rt.toTxt, rt.fromTxt]; rt.vias.reverse(); rt.res = null; renderRoute();
}
// recent routes (this device only): the last 5 routes that were planned, one tap to plan again; the newest one also refills the form on load
function rtRecentSave() {
  if (!rt.from || !rt.to) return;
  const p = (ll, n) => ({ la: +ll.lat.toFixed(4), lo: +ll.lon.toFixed(4), n: n || '' }), e = { f: p(rt.from, rt.fromTxt), t: p(rt.to, rt.toTxt), vi: rt.vias.filter(v => v.ll).map(v => p(v.ll, v.txt)) };
  const k = x => [x.f, ...x.vi, x.t].map(q => q.la + ',' + q.lo).join('|'), list = store.get(RT_RECENT_KEY, []), old = list.find(x => k(x) === k(e)), R = rt.res, P = R && R.plan, I = R && R.o;
  if (P && P.status === 'ok' && I) {                    // the cost of this plan is kept with the route, so the next plan of it can say what changed (same car and settings only)
    const sig = [rtFuelKey(), Math.round(I.tank), rt.fuelPct, rt.fill, Math.round(I.cons * 10), rt.reserve ?? ''].join('|');
    if (old && old.c != null && old.sig === sig && Date.now() - Date.parse(old.ts) > 600000) R.prev = { c: old.c, ts: old.ts };
    Object.assign(e, { c: +P.fuelCost.mid.toFixed(2), ts: new Date().toISOString(), sig });
  }
  store.set(RT_RECENT_KEY, [e, ...list.filter(x => k(x) !== k(e))].slice(0, 5));
}
function rtRecentApply(e) {
  Object.assign(rt, { from: { lat: e.f.la, lon: e.f.lo }, fromTxt: e.f.n, to: { lat: e.t.la, lon: e.t.lo }, toTxt: e.t.n, vias: (e.vi || []).slice(0, RT_MAX_VIAS).map(q => ({ txt: q.n, ll: { lat: q.la, lon: q.lo } })), res: null });
}
function rtRecentUse(i) { const e = store.get(RT_RECENT_KEY, [])[i]; if (!e || rt.busy) return; rtRecentApply(e); renderRoute(); rtGo(); }
function rtRecentHtml() {
  const l = store.get(RT_RECENT_KEY, []), short = s => esc((s || '').split(',')[0]);
  return l.length ? `<div class="rt-recent"><label>${t('rtRecent')}</label><div class="tchips">${l.map((e, i) => `<button type="button" data-on-click="rtRecentUse(${i})">${short(e.f.n)} → ${short(e.t.n)}</button>`).join('')}</div></div>` : '';
}
function rtUseMe() {
  if (myLat != null) { rt.from = { lat:myLat, lon:myLon }; rt.fromTxt = t('rtMyLoc'); renderRoute(); return; }
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(pos => {
    myLat = pos.coords.latitude; myLon = pos.coords.longitude;
    rt.from = { lat:myLat, lon:myLon }; rt.fromTxt = t('rtMyLoc'); renderRoute();
  }, () => toast(t('permDenied')), { timeout:10000, maximumAge:60000 });
}
function rtPickOnMap(side) {
  rt.pick = side;
  toast(t('rtTapMap', { w: side.startsWith('via') ? t('rtStopN', { n: +side.slice(3) + 1 }) : t(side === 'from' ? 'rtStart' : 'rtEnd') }), 5000);
  setSheet('peek');
}
map.on('click', e => {
  if (!rt.pick) return;
  const side = rt.pick; rt.pick = null;
  const txt = `${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}`, vm = /^via(\d)$/.exec(side);
  if (vm) rt.vias[+vm[1]] = { txt, ll: { lat:e.latlng.lat, lon:e.latlng.lng } };
  else { rt[side] = { lat:e.latlng.lat, lon:e.latlng.lng }; rt[side + 'Txt'] = txt; }
  goTab('route');
});

let _nomAt = 0;
async function rtGeocode(q) {                            // -> { lat, lon, label } or null; our own town list for an exact town name, then Photon (same source as the suggestions), Nominatim only when that fails
  try {   // "Lund" must be the Lund with the stations (the biggest town of that name), not a hamlet that happens to be near the map centre
    acIndex(); const qn = acNorm(q);
    const hit = qn.length >= 2 && acLocal(q, ac.cities, [], 5).find(it => it.kind === 'city' && acNorm(it.name) === qn);
    if (hit && isFinite(hit.lat) && isFinite(hit.lon)) return { lat: hit.lat, lon: hit.lon, label: acLabel(hit) };
  } catch (_) {}
  try {
    const c = map.getCenter(), pl = ['de', 'fr', 'it'].includes(lang) ? lang : 'en', ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 5000);
    try {
      const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=1&lang=${pl}&lat=${c.lat.toFixed(1)}&lon=${c.lng.toFixed(1)}`, { signal: ctl.signal });
      const f = r.ok ? acPhoton((await r.json()).features?.[0]) : null;
      if (f) return { lat: f.lat, lon: f.lon, label: acLabel(f) };
    } finally { clearTimeout(to); }
  } catch (_) {}
  _nomAt = Math.max(Date.now(), _nomAt + 1100); await _sleep(_nomAt - Date.now());   // Nominatim: max 1 request/second, also when several lookups run at once
  const r = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1&countrycodes=${NOM_CC}&accept-language=${lang}`);
  const j = await r.json();
  return j[0] ? { lat:+j[0].lat, lon:+j[0].lon } : null;
}
function hKm(a, b, c, d) { return dist(a, b, c, d); }

// which countries does the route touch (sampled every ~15 km, bounding boxes: generous, used to know which files to load), in order of travel
function rtNeed(pts) {
  const need = [];
  let acc = 1e9;
  for (let i = 0; i < pts.length; i++) {
    if (i) acc += hKm(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    if (acc < 15 && i !== pts.length - 1) continue;
    acc = 0;
    const ll = L.latLng(pts[i][0], pts[i][1]);
    const cands = Object.entries(CB).filter(([, bb]) => bb.contains(ll)).map(([cc, bb]) => [cc, (bb.getNorth() - bb.getSouth()) * (bb.getEast() - bb.getWest())]).sort((x, y) => x[1] - y[1]);
    for (const [cc] of cands) if (!need.includes(cc)) need.push(cc);
  }
  return need;
}
// countries the route really drives in (for vignettes): the country of the nearest loaded pump within 12 km, sampled every ~15 km; two samples needed (bounding boxes overlap at borders)
function rtRouteCountries(pts, ccs) {
  const cnt = {}; let acc = 1e9;
  for (let i = 0; i < pts.length; i++) {
    if (i) acc += hKm(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    if (acc < 15) continue; acc = 0;
    const la = pts[i][0], lo = pts[i][1], cx = 111.32 * Math.cos(la * Math.PI / 180); let best = 144, bc = null;
    for (const cc of ccs) for (const s of (data[cc] || [])) {
      const dy = (s.lat - la) * 110.574; if (!s.lat || dy > 12 || dy < -12) continue;
      const d = dy * dy + ((s.lon - lo) * cx) ** 2; if (d < best) { best = d; bc = cc; }
    }
    if (bc) cnt[bc] = (cnt[bc] || 0) + 1;
  }
  return Object.keys(cnt).filter(k => cnt[k] >= 2);
}

async function rtGo(fromShare) {
  if (rt.busy) return;
  if (fromShare !== true) rt.shMsg = null;
  rt.fromTxt = document.getElementById('rt-from')?.value ?? rt.fromTxt;
  rt.toTxt = document.getElementById('rt-to')?.value ?? rt.toTxt;
  if (!rt.fromTxt.trim() || !rt.toTxt.trim()) {   // say what is missing instead of doing nothing
    const miss = document.getElementById(rt.fromTxt.trim() ? 'rt-to' : 'rt-from');
    const o = document.getElementById('rt-out'); if (o) o.innerHTML = `<p class="empty" role="alert">${esc(t('rtPh'))}</p>`;
    miss?.focus(); return;
  }
  if (fromShare !== true) track('route_planned');
  rt.vias.forEach((v, i) => { const el = document.getElementById('rt-via' + i); if (el) v.txt = el.value; });
  rt.vias = rt.vias.filter(v => v.txt.trim());             // an empty via field is simply not a via stop
  rt.busy = true; rt.res = null; document.getElementById('rt-go')?.setAttribute('disabled', '');
  try {
    rtSetStatus(t('rtSearching'));
    const jobs = [...['from', 'to'].filter(k => !rt[k]).map(k => ({ q: rt[k + 'Txt'].trim(), set: g => { rt[k] = g; rt[k + 'Txt'] = g.label || rt[k + 'Txt']; } })),
      ...rt.vias.filter(v => !v.ll).map(v => ({ q: v.txt.trim(), set: g => { v.ll = g; v.txt = g.label || v.txt; } }))];
    const found = await Promise.all(jobs.map(j => rtGeocode(j.q).catch(() => null)));   // all places at once; the field then shows the place that was understood
    const bad = jobs.findIndex((j, i) => !found[i]);
    if (bad >= 0) { rt.busy = false; renderRoute(); document.getElementById('rt-out').innerHTML = `<p class="empty">${t('rtNoPlace', { q: esc(jobs[bad].q) })}</p>`; return; }
    jobs.forEach((j, i) => j.set(found[i]));
    rtSetStatus(t('rtRouting'));
    const a = rt.from, b = rt.to;
    const rte = await rtRoute(a, b, rt.vias.map(v => v.ll));
    const pts = rte.pts;
    const alts = rtKeepAlts(rte, rte.alts || []);
    const need = rtNeed(pts), needAll = [...new Set([...need, ...alts.flatMap(x => rtNeed(x.pts))])];   // alternatives may touch more countries: their files are needed to find fares
    const todo = needAll.filter(cc => !loaded.has(cc));
    if (todo.length) {
      rtSetStatus(t('rtLoading', { c: todo.map(c => CNAMES[c] || c).join(', ') }));
      await Promise.all(todo.map(cc => loadCC(cc)));
    }
    const missing = needAll.filter(cc => !loaded.has(cc));   // a data file that failed to load must not look like "no pump near the route"
    rt.res = { pts, km: rte.km, min: rte.min, segs: rte.segs || null, ferry: rte.ferry, toll: !!rte.toll, via: rte.via, fb: !!rte.fb, countries: need, fuel: rtFuelKey(), alts, missing, dataFail: !!needAll.length && missing.length === needAll.length };
    rt.res.cc = rtRouteCountries(pts, needAll); alts.forEach(x => { x.cc = rtRouteCountries(x.pts, needAll); });
    await Promise.all([rtFaresLoad(), rtCyclesLoad(), rt.terrOn ? rtTerrLoad(rt.res).then(t => { rt.res.terr = t; rt.res.terrTried = true; }) : 0]);    // neither throws: null when a file cannot be loaded
    rtCorridor();
    rtRank();
    rtDraw(true); rtRecentSave();
  } catch (e) {
    console.warn('route', e);
    rt.res = { error: true };
  }
  rt.busy = false;
  renderRoute();
  if (rt.res && !rt.res.error && !rt.res.dataFail) document.getElementById('rt-plan')?.scrollIntoView({ block: 'start', behavior: 'smooth' });   // the answer, not the form, is what the user came for
}

// ── share a plan as a link (pure part: SH-PURE block) ──
function shState() {
  if (!rt.from || !rt.to) return null;
  return shNorm({ f: { la: rt.from.lat, lo: rt.from.lon, n: rt.fromTxt }, t: { la: rt.to.lat, lo: rt.to.lon, n: rt.toTxt }, w: rt.w, k: rtFuelKey() === 'DIESEL' ? 'D' : 'P', vi: rt.vias.filter(v => v.ll).map(v => ({ la: v.ll.lat, lo: v.ll.lon, n: v.txt })),
    fp: rt.fuelPct, bp: rt.battPct, r: rt.reserve, s: rt.cruise, v: rt.vot, d: rt.destChg, h: rt.hideUnknown, a: (a => a ? { p: a.p, c: a.cur } : null)(acpNow()) });
}
const shLink = () => { const h = (s => s && shEncode(s))(shState()); return h ? location.origin + location.pathname + h : null; };
async function shShare() {
  const url = shLink(), out = document.getElementById('rt-sh-out'); if (!out) return;
  if (!url) { out.innerHTML = `<p class="cmp-note">${esc(t('rtShFail'))}</p>`; return; }
  track('plan_shared');
  out.innerHTML = `<input readonly class="rt-sh-url" aria-label="${esc(t('rtShBtn'))}" value="${esc(url)}" data-on-focus="this.select()">`;
  const inp = out.firstChild; let ok = false;
  try { await navigator.clipboard.writeText(url); ok = true; } catch (_) {
    try { inp.select(); ok = document.execCommand('copy'); } catch (__) {}
  }
  if (ok) toast(t('rtShCopied')); else { inp.focus(); inp.select(); toast(t('rtShManual')); }
  if (navigator.share) { try { await navigator.share({ title: 'EuroFuelPrices', text: t('rtShText', { a: rt.fromTxt, b: rt.toTxt }), url }); } catch (_) {} }
}
function shApply(S) {
  Object.assign(rt, { vias: (S.vi || []).map(p => ({ txt: p.n, ll: { lat: p.la, lon: p.lo } })), from: { lat: S.f.la, lon: S.f.lo }, fromTxt: S.f.n, to: { lat: S.t.la, lon: S.t.lo }, toTxt: S.t.n, w: S.w, fuelPct: S.fp, battPct: S.bp, reserve: S.r, cruise: S.s,
    vot: S.v, destChg: !!S.d, hideUnknown: !!S.h, acpOv: S.a ? { p: S.a.p, cur: S.a.c } : null, asmOpen: true, res: null, pick: null });
  setCmpKey(S.k === 'D' ? 'diesel' : 'p95');
}
function shOpen() {
  const d = shDecode(location.hash); if (d.st === 'none') return;
  if (rt.busy) { toast(t('rtShBusy')); return; }       // a search is running: applying now would mix two plans
  closeStart(); goTab('route');
  if (d.st !== 'ok') { rt.shMsg = () => t(d.st === 'ver' ? 'rtShVer' : 'rtShBad', { v: d.v }); renderRoute(); return; }
  shApply(d.state);
  rt.shMsg = () => t('rtShOpened') + (d.state.a ? ' ' + t('rtShAc', { p: d.state.a.p, c: d.state.a.c }) : '');   // a function so a language switch re-words it
  renderRoute(); rtGo(true);
}
addEventListener('hashchange', () => { if (shDecode(location.hash).st !== 'none') shOpen(); });

// ── corridor search: grid of ~5.5 km cells over the polyline, then exact point–segment distance ──
function rtCorridor() {
  const R = rt.res, P = R.pts, w = rt.w;
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + hKm(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]));
  const STEP = 0.05;                                                   // degrees of latitude per cell
  const key = (la, lo) => { const li = Math.floor(la / STEP); const cw = STEP / Math.max(0.2, Math.cos((li + .5) * STEP * Math.PI / 180)); return li + ':' + Math.floor(lo / cw); };
  const grid = new Map();
  const add = (la, lo, i) => {
    const li = Math.floor(la / STEP);
    for (let dl = -1; dl <= 1; dl++) {
      const lat2 = la + dl * STEP, cw = STEP / Math.max(0.2, Math.cos(lat2 * Math.PI / 180));
      for (let dc = -1; dc <= 1; dc++) {
        const k = key(lat2, lo + dc * cw);
        let a = grid.get(k); if (!a) grid.set(k, a = []);
        if (a[a.length - 1] !== i) a.push(i);
      }
    }
  };
  for (let i = 0; i < P.length - 1; i++) {
    const len = cum[i + 1] - cum[i], n = Math.max(1, Math.ceil(len / 1.5));
    for (let k = 0; k <= n; k++) add(P[i][0] + (P[i + 1][0] - P[i][0]) * k / n, P[i][1] + (P[i + 1][1] - P[i][1]) * k / n, i);
  }
  const fk = R.fuel, out = [], sc = R.km / (cum[cum.length - 1] || 1);       // along = km on the router's route (the maneuver lengths add up to it)
  for (const cc of R.countries) for (const s of (data[cc] || [])) {
    if (!s.lat || !s.lon) continue;
    const segs = grid.get(key(s.lat, s.lon)); if (!segs) continue;
    const pr = minOf(s, fk); if (!pr || memberOnly(s)) continue;   // members-only shops are not a stop most drivers can use
    const cx = 111.32 * Math.cos(s.lat * Math.PI / 180);
    let best = 1e9, along = 0;
    for (const i of segs) {
      const ax = (P[i][1] - s.lon) * cx, ay = (P[i][0] - s.lat) * 110.574, bx = (P[i + 1][1] - s.lon) * cx, by = (P[i + 1][0] - s.lat) * 110.574;
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      let u = l2 ? -(ax * dx + ay * dy) / l2 : 0; u = Math.max(0, Math.min(1, u));
      const d = Math.hypot(ax + u * dx, ay + u * dy);
      if (d < best) { best = d; along = cum[i] + u * (cum[i + 1] - cum[i]); }
    }
    if (best <= w) out.push({ s, p: pr, off: best, along: along * sc });
  }
  R.cands = out;
}
// EUR per local unit: ECB rate from meta.json fx (see rateOf)
function rtRate(cc) { return fxRank(cc); }
// The plan (ONE object, shape in rtMakePlan) from every priced pump near the route; the pure code drops unverified ones. Wave 2 reads R.plan, R.speed and rtExtras.
function rtPlanNow(rows) {
  const R = rt.res, o = R.o, asm = { cruise: rt.cruise, vot: rt.vot, fuelPct: rt.fuelPct, battPct: rt.battPct, fill: rt.fill }, ref = R.median;
  const dated = {};                      // a country whose feed carries no price times at all (Germany via ANWB) would otherwise never be planned while any dated country is on the route
  // "dated" counts REAL source timestamps only: German pumps read from the official feed carry checked_at (a read time) and must not
  // tip the whole country into "has dated pumps", which would stop the planner from using the undated ANWB pumps around them
  for (const r of rows) { const d = dated[r.s.country] ??= { n: 0, k: 0 }; d.n++; if (r.p.updated_at) d.k++; }
  const cands = rows.filter(r => !r.out).map(r => ({ id: r.s.id, s: r.s, p: r.p, along: r.along, eur: r.eur, detourKm: r.detourKm, age: r.age,
    unc: r.age == null ? rtUnc(r.s.country, R.fuel) : null,
    cu: dated[r.s.country].k / dated[r.s.country].n < 0.1,
    tier: rtTier({ age: r.age, ps: r.s.ps, sus: suspectLow(r.s.country, r.p), stale: R.stale.includes(r.s.country) }) }));
  // fuel left on arrival is worth the cheapest trusted pump at the destination (the car gets filled there anyway): so the plan buys on the route only when that is cheaper than at the destination
  R.dest = cands.filter(c => c.tier === 0 && c.along >= o.km - 10).sort((a, b) => a.eur - b.eur)[0] || null;
  R.planArgs = { o, segs: R.segs, min: R.min, cands, ref, asm, endEur: R.dest ? R.dest.eur : 0, terr: rt.terrOn && R.terr ? R.terr : null }; R.vars = null; R.varSel = 'cheap';
  R.plan = rtMakePlan(R.planArgs);
  R.speed = ref != null ? rtSpeedCmp(R.segs, o, ref, rt.cruise) : null;
  R.priced = cands;                      // wave 2: every priced pump near the route (tier, along, eur, detourKm, s) for the border tip
  rtCostsNow(R);                         // wave 2: R.costs = { routes, costs, pick, unit }
}
// Measured error of the German ANWB prices against the official feed (de_accuracy.json, written by the scrape job): 90th percentile of |difference| per fuel
let rtAccData = null, rtAccTried = false;
async function rtAccLoad() {
  try { const r = await fetch('de_accuracy.json'); if (!r.ok) return false; const j = await r.json(); rtAccData = j && j.summary && j.summary.n >= 500 && Date.now() - Date.parse(j.updated) < 3 * 864e5 ? j.summary : null; } catch (_) { rtAccData = null; }   // older than 3 days = the meter stopped: no claim, no narrowed range
  return !!rtAccData;
}
// UNC-PURE-BEGIN  (no DOM, no globals: extracted and tested by tools/test_route_model.js)
function uncFromAcc(acc, cc, fuel) {          // EUR/L: the worse stratum's 90th-percentile |difference| for the fuel; strata under 100 checks are ignored
  if (cc !== 'DE' || !acc) return null;
  const f = fuel === 'DIESEL' ? 'diesel' : 'petrol';
  const p = Object.entries(acc.by || {}).filter(([k, v]) => k.startsWith(f + '|') && v && v.n >= 100 && isFinite(v.abs_p90_ct)).map(([, v]) => v.abs_p90_ct);
  return p.length ? Math.max(...p) / 100 : null;
}
// UNC-PURE-END
const rtUnc = (cc, fuel) => uncFromAcc(rtAccData, cc, fuel);
function rtRank() {
  const R = rt.res; if (!R || R.error) return;
  rt.edit = null;                                          // a new ranking is a new plan: any hand edit is gone
  if (!rtAccTried && R.countries.includes('DE')) { rtAccTried = true; rtAccLoad().then(ok => { if (ok && rt.res === R) { rtRank(); renderRoute(); } }); }
  const o = rtInputs(); o.km = R.km; R.o = o;
  const rates = {}, stale = new Set(R.countries.filter(cc => metaOf[cc]?.status === 'stale'));
  let beyond = 0;
  const rows = [];
  for (const c of R.cands) {
    const ts = c.p.updated_at || c.p.checked_at;   // checked_at: read from a near real time official feed (Tankerkönig), see src/scrapers/germany.py
    const age = ts ? (Date.now() - tsDate(ts)) / 3600000 : null;
    if (age == null && rt.hideUnknown) continue;
    const cc = c.s.country;
    if (!(cc in rates)) rates[cc] = rtRate(cc);
    const rate = rates[cc]; if (!rate) continue;
    const dk = 2 * c.off * ROAD_FACTOR, out = !rtFiltOk(c.s) || (rt.maxDet > 0 && dk > rt.maxDet);
    rows.push({ ...c, eur: (c.p.price - rtDisc(c.s) / 100) * rate, age, detourKm: dk, out });
  }
  R.stale = [...stale]; R.best = null; R.nOut = rows.filter(r => r.out).length;
  if (!rows.length) { R.rows = []; R.median = null; R.nRows = 0; R.beyond = 0; rtPlanNow(rows); rtRenderOut(); rtDraw(false); return; }
  R.median = rtMedian(rows.map(r => r.eur));
  const refB = {}, ok = [];                                  // shortcut: reference price per 20 km bucket (not an exact +/-100 km window per pump)
  for (const r of rows) {
    const b = Math.round(r.along / 20); refB[b] ??= rtRef(rows, b * 20, R.median);
    Object.assign(r, rtCand(o, r.along, r.detourKm, r.eur, refB[b]), { ref: refB[b] });
    r.tier = rtTier({ age: r.age, ps: r.s.ps, sus: suspectLow(r.s.country, r.p), stale: stale.has(r.s.country) });
    r.why = r.s.ps ? 'rtWhyPs' : suspectLow(r.s.country, r.p) ? 'rtWhySus' : stale.has(r.s.country) ? 'rtWhyCty' : r.age != null && r.age > 48 ? 'rtWhyAge' : '';
    if (r.out) continue; if (r.reachable) ok.push(r); else beyond++;
  }
  R.beyond = beyond;
  // trusted and dated first, then unknown age, then not verified; within a tier the biggest net saving first (detour already netted off)
  const ord = (a, b) => a.tier - b.tier || b.saving - a.saving || a.detourKm - b.detourKm;
  ok.sort(ord);
  const top = [], apart = r => top.every(t0 => Math.abs(t0.along - r.along) > 3 || t0.s.country !== r.s.country);
  // every country on the route gets its own best pump first (a driver fills up where the route is), then the next best overall
  for (const cc of R.countries) { const r = ok.find(x => x.s.country === cc); if (r && apart(r)) top.push(r); }
  for (const r of ok) { if (top.length >= 10) break; if (!top.includes(r) && apart(r)) top.push(r); }
  top.sort(ord);
  R.rows = top; R.nRows = ok.length;
  rtPlanNow(rows);
  R.best = top.find(r => r.tier === 0 && r.saving >= RT_MIN_SAVE) || null;     // only a dated, trusted pump may be called best
  rtRenderOut(); rtDraw(false);
}
// Plan card. Waves 2 and 3 fill the containers #rt-x-strip, -cost, -alts, -tank, -dep, -nav, -ac by setting rtExtras.<name> = (R, plan) => html
const rtX = ['nav', 'cost', 'costd', 'navd', 'night', 'terr', 'tank', 'dep', 'day', 'alts', 'var', 'strip', 'cty', 'ac', 'chg'], rtXMore = 2, rtExtras = {};   // the first two (trip total, navigation buttons) stay in view; the rest sit in the one Details fold
const rtLet = i => 'ABC'[i] || String(i + 1);
const rtL0 = v => Math.max(0, Math.round(v));
const rtHm = m => { const h = Math.floor(Math.round(m) / 60), r = Math.round(m) % 60; return (h ? h + ' h ' : '') + r + ' min'; };
// Trip currency: ONE currency for the whole trip, never a mix. The currency of most of the countries on the route (a tie goes to the start country); EUR when the Local|EUR switch says so or the rate is unknown.
// Amounts inside the planner are EUR; they are shown back in the trip currency at the same rate that converted the local prices.
// CURTRIP-PURE-BEGIN
function curForTrip(ccs, curOf, mode, hasRate) {
  if (mode === 'eur') return 'EUR';
  const n = {}, order = [];
  for (const cc of ccs || []) { const c = curOf(cc) || 'EUR'; if (!(c in n)) { n[c] = 0; order.push(c); } n[c]++; }
  let c = order[0];
  for (const x of order) if (n[x] > n[c]) c = x;
  return !c || c === 'EUR' || hasRate(c) ? c || 'EUR' : 'EUR';
}
// CURTRIP-PURE-END
let rtTripCur = 'EUR', rtTripRate = 1;   // rate = trip-currency units per EUR
function rtSetCur(R) {
  const ccs = (R && R.cc) || [], cur = curForTrip(ccs, cc => metaOf[cc]?.currency || CUR_DEF[cc], curMode, c => rateOf(c) > 0);
  rtTripCur = cur;
  const r0 = cur !== 'EUR' ? fxRank(ccs.find(cc => (metaOf[cc]?.currency || CUR_DEF[cc]) === cur)) : 1;
  rtTripRate = cur === 'EUR' ? 1 : (r0 > 0 ? 1 / r0 : rateOf(cur) || 1);
}
const rtLocal = v => v * rtTripRate;
function rtM(v) {                          // amount (EUR) in the trip currency
  if (rtTripCur === 'EUR') return money(v, 'EUR');
  const x = rtLocal(v);
  return `${x >= 100 ? Math.round(x) : dec(x.toFixed(2))} ${curLbl(rtTripCur)}`.trim();
}
const rtPL = v => p3(`${dec(rtLocal(v).toFixed(3))} ${curLbl(rtTripCur)}`.trim());   // price per litre (EUR in, trip currency out)
function rtRng(lo, hi) { const x = Math.round(rtLocal(lo)), y = Math.round(rtLocal(hi)); return (x === y ? '' + x : x + '–' + y) + ' ' + curLbl(rtTripCur); }
// ── Wave 2 UI: R4 cost card + alternatives, R5 fare list, R9 border tip, R10 noon note ──
const FARES_V = 1;   // data-hash:fares.json=0b4d09b5ff  (service worker serves ?v= URLs cache-first; after editing the file run: node tools/check_data_versions.js --fix)
let rtFaresData = null, rtFaresP = null;
function rtFaresLoad() {
  return rtFaresP = rtFaresP || fetch('fares.json?v=' + FARES_V).then(r => r.ok ? r.json() : Promise.reject()).then(j => rtFaresData = j).catch(() => { rtFaresP = null; return null; });
}
const rtToEur = cur => { if (cur === 'EUR') return 1; const c = metaCountries.find(m => m.currency === cur), r = c && fx(c.country); return r || null; };
function rtCostsNow(R) {                  // main route first, then the alternatives; same energy walk, fuel price and fare rules for all
  rtSetCur(R);
  const fu = rtFuelUnit(R.plan, R.median), vot = rt.vot || 0;
  const ctx = { o: R.o, cruise: rt.cruise, vot, u: fu ? fu.u : null, h: fu ? fu.h : 0, elecEur: R.o.elecEur, fares: rtFaresData, now: Date.now(), toEur: rtToEur, stopMin: R.plan.time.stopMin };
  const routes = [{ pts: R.pts, km: R.km, min: R.min, segs: R.segs, ferry: R.ferry, toll: R.toll, via: R.via, cc: R.cc }, ...(R.alts || [])];
  const costs = routes.map(r => rtTripCost(r, ctx));
  R.costs = { routes, costs, pick: rtPick(costs, vot), unit: fu };
}
const rtCap = x => x.charAt(0).toUpperCase() + x.slice(1);
const rtEurRng = x => rtRng(x.lo, x.hi);
const rtDay = d => String(d).slice(0, 10);
function rtFareLines(c) {                 // one line per matched entry, then the generic "unknown" line; every fare says "check operator"
  const f = c.fares, eur = v => rtM(v), L = [];
  f.priced.forEach(x => L.push(t('rtFareItem', { n: esc(x.e.name), p: x.cur === rtTripCur || !(x.eur > 0) ? x.amount + ' ' + curLbl(x.cur) : rtM(x.eur), e: '', b: esc(x.e.trip_price.basis), d: rtDay(x.e.seen_on) })));
  f.unknown.forEach(x => L.push(x.old ? t('rtFareOld', { n: esc(x.e.name), d: rtDay(x.e.seen_on) }) : t('rtFareUnk', { n: esc(x.e.name) })));
  if (f.unmatched) L.push(t('rtFareUnkGen'));
  if (f.noFlags) L.push(t('rtFareOsrm'));
  else if (!L.length) L.push(t('rtFareNone'));
  return L;
}
const rtGoFares = () => { rt.faresOpen = true; rtRenderFares(); const e = document.getElementById('rt-fares'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
function rtCostHtml(R, detail) {          // detail=false: the trip total only (always visible); true: breakdown + fare lines (inside Details)
  const C = R.costs, c = C.costs[0]; if (!c) return '';
  const parts = [c.fuel ? t('rtCostFuel', { c: rtEurRng(c.fuel) }) : '', c.elec != null ? t('rtCostElec', { c: rtM(c.elec) }) : '', c.fare > 0 ? t('rtCostFares', { c: rtM(c.fare) }) : ''].filter(Boolean);
  const head = c.total ? t(c.fareUnknown ? 'rtCostHeadU' : 'rtCostHead', { c: rtEurRng(c.total) }) : t('rtCostNoFuel');
  const noEl = c.total && R.o.phev && c.kwh > 0.05 && c.elec == null ? ' ' + t('rtCostNoElec') : '';
  const sub = (c.total && parts.length > 1 ? rtCap(parts.join(', ')) + '.' : '') + noEl;
  if (!detail) return `<div class="rt-xc"><div class="tverdict same">${head}</div></div>`;
  return `<div class="rt-xc">${sub ? `<p class="mc-hint">${sub}</p>` : ''}
    <ul class="rt-fl">${rtFareLines(c).map(x => `<li>${x}</li>`).join('')}</ul>
    <p class="mc-hint">${t('rtCostNote')} <button type="button" class="rt-lnk" data-on-click="rtGoFares()">${t('rtFaresAll')}</button></p></div>`;
}
function rtAltsHtml(R) {
  const C = R.costs, n = C.costs.length;
  if (n < 2) return `<p class="rt-fresh">${esc(t('rtAltNone'))}</p>`;
  const nm = i => t(i ? 'rtAltName' : 'rtAltPlan', { n: i + 1 }), time = c => rtHm(c.min), cost = c => c.total ? rtEurRng(c.total) + (c.fareUnknown ? '<small> ' + t('rtAltFaresUnk') + '</small>' : '') : '–';
  const by = new Map();                   // one row per winning route; a route that wins several picks carries all the labels
  [['cheap', 'rtAltCheap'], ['bal', 'rtAltBal'], ['fast', 'rtAltFast']].forEach(([k, lab]) => { const i = C.pick[k]; if (i != null) by.set(i, [...(by.get(i) || []), t(lab)]); });
  const rows = [...by].map(([i, labs]) => { const c = C.costs[i]; return `<tr><td><b>${labs.join(', ')}</b></td><td>${esc(nm(i))}</td><td>${time(c)}</td><td>${cost(c)}</td></tr>`; }).join('');
  const detail = C.costs.map((c, i) => {
    const ferry = C.routes[i].ferry ? t('rtAltFerry') : t('rtAltNoFerry');
    const en = [c.fuel ? t('rtCostFuel', { c: rtEurRng(c.fuel) }) : '', c.elec != null ? t('rtCostElec', { c: rtM(c.elec) }) : ''].filter(Boolean).join(', ');
    return `<p><b>${esc(nm(i))}</b>: ${Math.round(c.km)} km, ${time(c)}, ${ferry}.${en ? ' ' + rtCap(en) + '.' : ''}</p><ul class="rt-fl">${rtFareLines(c).map(x => `<li>${x}</li>`).join('')}</ul>`;
  }).join('');
  return `<div class="rt-xc"><h4 class="rt-xh">${t('rtAltsH')}</h4>
    <table class="ev-tbl wide"><tr><th>${t('rtAltColPick')}</th><th>${t('rtAltColRoute')}</th><th>${t('rtAltColTime')}</th><th>${t('rtAltColCost')}</th></tr>${rows}</table>
    ${rt.vot > 0 ? '' : `<p class="mc-hint">${t('rtAltNoBal')}</p>`}${C.pick.skipped ? `<p class="mc-hint">${t('rtAltSkip')}</p>` : ''}${R.o.phev && C.costs.some(c => c.kwh > 0.05 && c.elec == null) ? `<p class="mc-hint">${t('rtCostNoElec')}</p>` : ''}
    <p class="mc-hint">${t('rtAltNote')}${rt.vot > 0 ? ' ' + t('rtAltNoteBal', { v: rtM(rt.vot) }) : ''}</p>
    <details class="ev-how"><summary>${t('rtAltDetail')}</summary>${detail}</details></div>`;
}
function rtTankHtml(R, P) {
  const tips = rtTank(R.priced || [], P, R.o, R.km).slice(0, 3); if (!tips.length) return '';
  const fuel = t(R.fuel === 'DIESEL' ? 'rtFuelDiesel' : 'rtFuelPetrol');
  return `<div class="rt-xc">${tips.map(x => {
    const p = x.pump, v = { a: CNAMES[x.from] || x.from, b: CNAMES[x.to] || x.to, f: fuel, c: Math.round(x.diff * 100), l: rtL0(x.litres), s: rtM(x.save), n: esc(p.s.name || p.s.brand || '—') + (p.s.city && !(p.s.name || '').includes(p.s.city) ? ', ' + esc(p.s.city) : ''), p: p3(p.eur.toFixed(3) + ' €') };
    return `<p class="rt-tip"><b>${t('rtTankH', v)}</b> ${t(x.dir === 'before' ? 'rtTankBefore' : 'rtTankAfter', v)}${x.dir === 'before' && x.planned ? ' ' + t('rtTankPlanned') : ''}</p>`;
  }).join('')}</div>`;
}
rtExtras.cost = (R, P) => R.costs ? rtCostHtml(R, false) : '';
rtExtras.costd = (R, P) => R.costs ? rtCostHtml(R, true) : '';
rtExtras.alts = (R, P) => R.costs ? rtAltsHtml(R) : '';
rtExtras.tank = (R, P) => rtTankHtml(R, P);
// ── Wave 3 UI: R8 energy strip, R13 navigation export, R14 return trip, R15 backup pump, R16 AC verdict, R18 departure hint ──
const RT_AC_MIN = 30;                                   // minutes of public AC charging judged in the verdict
const RT_AC_DEF = { SE: { p: 5.5, cur: 'SEK' } };       // owner's default for external (public) charging in Sweden (SEK/kWh) when no price is given, since 2026-12-08 (was 3.5): an assumption, labelled as one; no default elsewhere
const VEH_AC = { 'hyundai-santa-fe-1-6-t-gdi-plug-in-hybrid-253-hp-4wd': 3.6 };   // on-board AC charger (kW) of catalogue cars we know it for: ADAC catalogue, see the vehicles.json note
const rtChg = () => car.chg > 0 ? car.chg : VEH_AC[car.veh] || null;
let rtCycData = null, rtCycP = null;
function rtCyclesLoad() {                               // our own static file, same origin; absent or thin = no hint
  return rtCycP = rtCycP || fetch('price_cycles.json').then(r => r.ok ? r.json() : null).then(j => rtCycData = j && j.schema === 1 && j.series ? j : null).catch(() => null);
}
rtCyclesLoad().then(() => { try { updLabel(); } catch (_) {} });   // the country note reads the same file
const rtPumpName = x => rtDedupe(x.s.name || x.s.brand || '—') + (x.s.city && !(x.s.name || '').includes(x.s.city) ? ', ' + x.s.city : '');
const rtNum1 = v => dec((Math.round(v * 10) / 10).toFixed(1));
function rtBackupHtml(R, s) {
  const b = rtBackup(s, R.priced || [], R.o); if (!b) return '';
  const c = b.pump;
  return `<div class="sub rt-bk">${t('rtBackup', { k: b.km < 10 ? rtNum1(b.km) : Math.round(b.km), n: esc(rtPumpName(c)), p: cTxtH(c.p.price, c.p.currency) + '/L' })}${c.age == null ? ' (' + t('rtUndated') + ')' : ''}</div>`;
}
function rtBackHtml(R) {
  const o = R.o; if (!rt.destChg || !o.phev) return '';
  const b = rtBackTrip(o, o.elecKmFull, R.km, R.median); if (!b || b.elecKm < 1) return '';
  return `<p class="rt-fresh" id="rt-plan-back">${t('rtBack', { k: Math.round(b.elecKm), l: rtNum1(b.litres), e: b.eur != null ? t('rtBackE', { c: rtM(b.eur) }) : '' })}</p>`;
}
function rtStripHtml(R, P) {
  const m = P.status === 'ok' ? rtStrip(P, R.o) : null; if (!m) return '';
  const X0 = 8, W = 284, Y0 = 14, H = 48, px = x => (X0 + x * W).toFixed(1), py = y => (Y0 + (1 - y) * H).toFixed(1), path = a => a.map(p => px(p[0]) + ',' + py(p[1])).join(' ');
  const marks = m.marks.map((k, i) => `<line x1="${px(k.x)}" x2="${px(k.x)}" y1="${Y0 - 1}" y2="${py(0)}" stroke="var(--sub)" stroke-width="1" stroke-dasharray="2 2"/><circle cx="${px(k.x)}" cy="7" r="6.5" fill="var(--ink)"/><text x="${px(k.x)}" y="10" text-anchor="middle" fill="var(--surf)">${rtLet(i)}</text>`).join('');
  const batt = m.batt ? `<polygon points="${px(m.batt[0][0])},${py(0)} ${path(m.batt)} ${px(m.batt[m.batt.length - 1][0])},${py(0)}" fill="var(--acc-soft)"/><polyline points="${path(m.batt)}" fill="none" stroke="var(--acc)" stroke-width="2" stroke-linejoin="round"/>` : '';
  const end = P.track[P.track.length - 1].km, atEnd = m.low.km >= end - 0.5;
  const cap = [m.batt ? (m.batEmptyAt != null ? t('rtStripBatt', { x: Math.round(m.batEmptyAt) }) : t('rtStripBattAll')) : '',
    t(m.low.L >= P.track[0].fuelL - 0.5 ? 'rtStripFlat' : atEnd ? 'rtStripLowEnd' : 'rtStripLow', { l: rtL0(m.low.L), k: Math.round(m.low.km) }),
    m.marks.length ? t('rtStripFill', { x: m.marks.map((k, i) => t('rtStripMk', { a: rtLet(i), k: Math.round(k.km), l: rtL0(k.litres) })).join('; ') }) : t('rtStripNoFill')].filter(Boolean).join(' ');
  const leg = [['ink', t('rtStripLegFuel')], ...(m.batt ? [['acc', t('rtStripLegBatt')]] : []), ['res', t('rtStripLegRes')]].map(([c, x]) => `<span><i class="sw ${c}"></i>${esc(x)}</span>`).join('') + (m.marks.length ? `<span><i class="sw mk"></i>${esc(t('rtStripLegFill'))}</span>` : '');
  return `<div class="rt-xc rt-strip"><h4 class="rt-xh">${t('rtStripH')}</h4>
    <svg viewBox="0 0 300 66" role="img" aria-labelledby="rt-strip-cap" focusable="false"><line x1="${X0}" x2="${X0 + W}" y1="${py(0)}" y2="${py(0)}" stroke="var(--line)" stroke-width="1"/>
      <line x1="${X0}" x2="${X0 + W}" y1="${py(m.reserve)}" y2="${py(m.reserve)}" stroke="var(--warn-t)" stroke-width="1" stroke-dasharray="3 3"/>${batt}
      <polyline points="${path(m.fuel)}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>${marks}</svg>
    <div class="rt-lg">${leg}</div><p class="rt-fresh" id="rt-strip-cap">${esc(cap)}</p></div>`;
}
const rtNavDest = R => (rt.toTxt || '').trim() || t('rtNavDest');
// every waypoint of the trip in driving order: the user's own stops (rt.vias) and the planned fuel stops, ordered by distance along the route
function rtNavItems(R, P) {
  const pts = R.pts, seg = (i) => hKm(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]), cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + seg(i));
  const scale = R.km / (cum[cum.length - 1] || 1);
  const alongOf = ll => { let b = 1e9, bi = 0; pts.forEach((p, i) => { const d = hKm(p[0], p[1], ll.lat, ll.lon); if (d < b) { b = d; bi = i; } }); return cum[bi] * scale; };
  return [...rt.vias.filter(v => v.ll).map((v, i) => ({ lat: v.ll.lat, lon: v.ll.lon, along: alongOf(v.ll), via: true, name: v.txt.trim() })),
    ...P.stops.map((s, i) => ({ lat: s.s.lat, lon: s.s.lon, along: s.along, name: rtPumpName(s), s, i }))].sort((a, b) => a.along - b.along);
}
function rtNavHtml(R, P, detail) {   // detail=false: heading + buttons; true: hints and leg list (inside Details)
  if (P.status !== 'ok' || (!P.nStops && !rt.vias.length)) return '';
  const items = rtNavItems(R, P), stops = items.map(x => ({ lat: x.lat, lon: x.lon })), e = R.pts[R.pts.length - 1], dest = rtNavDest(R);
  const L = rtNavLinks(stops, { lat: e[0], lon: e[1] }), A = { waze: [t('rtNavWazeBtn'), L.waze[0]], google: [t('rtNavGoogle'), L.google], apple: [t('rtNavApple'), L.apple] };
  const iosOk = NAV_APPS.find(x => x.id === 'apple')?.show();
  const order = ['waze', 'google', 'apple'].filter(k => A[k][1] && (k !== 'apple' || iosOk)), pi = order.indexOf(navPref); if (pi > 0) order.unshift(order.splice(pi, 1)[0]);   // the app you picked in App settings goes first
  const lnk = (u, x, c) => `<a${c ? ` class="${c}"` : ''} href="${esc(u)}" target="_blank" rel="noopener noreferrer">${x}</a>`;
  const legs = [...items.map(x => t('rtNavLeg', { l: x.via ? '→' : rtLet(x.i), n: esc(x.name) })), t('rtNavFinal', { n: esc(dest) })].map((x, i) => `<li>${lnk(L.waze[i], x)}</li>`).join('');
  if (!detail) return `<div class="rt-xc"><h4 class="rt-xh">${t('rtNavH')}</h4>
    <div class="rt-navb">${order.map((k, i) => lnk(A[k][1], esc(A[k][0]), i ? '' : 'pri')).join('')}<button type="button" data-on-click="rtNavCopy()">${t('rtNavCopy')}</button><button type="button" data-on-click="rtGpx()">${t('rtGpx')}</button></div></div>`;
  return `<div class="rt-xc">
    <p class="mc-hint">${t('rtNavWazeNote')}${L.google ? '' : ' ' + t('rtNavMax', { n: RT_NAV_MAX })}</p>
    <ol class="rt-legs" aria-label="${esc(t('rtNavLegs'))}">${legs}</ol><p class="mc-hint">${t('rtNavPriv')}</p></div>`;
}
function rtGpx() {                                       // the whole route as a track, the stops and the destination as waypoints; opens in any navigation app
  const R = rt.res, P = R && R.plan; if (!P) return;
  const e = R.pts[R.pts.length - 1], x = v => esc(String(v)), wpt = (la, lo, n) => `<wpt lat="${la}" lon="${lo}"><name>${x(n)}</name></wpt>`;
  const w = [...rtNavItems(R, P).map(i => wpt(i.lat, i.lon, (i.via ? '→ ' : rtLet(i.i) + ' ') + i.name)), wpt(e[0], e[1], rtNavDest(R))].join('');
  const gpx = `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="EuroFuelPrices" xmlns="http://www.topografix.com/GPX/1/1">${w}<trk><name>${x(rt.fromTxt + ' → ' + rt.toTxt)}</name><trkseg>${R.pts.map(p => `<trkpt lat="${p[0]}" lon="${p[1]}"/>`).join('')}</trkseg></trk></gpx>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([gpx], { type: 'application/gpx+xml' })); a.download = 'route.gpx'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function rtNavCopy() {
  const R = rt.res, P = R && R.plan; if (!P || (!P.stops.length && !rt.vias.length)) return;
  const e = R.pts[R.pts.length - 1];
  const txt = t('rtNavTxtH') + '\n' + rtNavText([...rtNavItems(R, P).map(x => ({ label: x.via ? '→ ' + x.name : t('rtNavTxtLine', { l: rtLet(x.i), n: x.name, p: cTxt(x.s.p.price, x.s.p.currency), q: rtL0(x.s.litres) }), p: { lat: x.lat, lon: x.lon } })),
    { label: t('rtNavTxtDest', { n: rtNavDest(R) }), p: { lat: e[0], lon: e[1] } }]);
  try { await navigator.clipboard.writeText(txt); toast(t('rtNavCopied')); } catch (_) { toast(txt, 9000); }
}
function rtAcPrice(R) {                                  // { p, cur, eur, own } or null: your own price, else the Swedish default when the trip starts in Sweden
  const o = acpNow(), d = RT_AC_DEF[(R.cc && R.cc[0]) || R.countries[0]];
  const x = o ? { p: o.p, cur: o.cur, own: true } : d ? { ...d, own: false } : null, r = x && rtToEur(x.cur);
  return r ? { ...x, eur: x.p * r } : null;
}
function rtAcHtml(R, P) {
  const o = R.o, E = P.energy, a = o.phev && P.status === 'ok' && E.batEmptyAt != null && E.petrolL >= 0.5 ? rtAcPrice(R) : null, chg = rtChg(); if (!a || !chg) return '';
  const fu = R.costs && R.costs.unit, stopEur = RT_STOP_EUR + (rt.vot || 0) * RT_AC_MIN / 60;
  const v = rtAcVerdict({ chgKw: chg, min: RT_AC_MIN, kwh100: o.kwh100, cons: o.cons, gEl: o.gEl, acEur: a.eur, petrolEur: fu ? fu.u : R.median, battKwh: car.batt, leftKm: R.km - E.batEmptyAt, stopEur });
  if (!v) return '';
  const eur = x => rtM(x), vars = { m: v.min, c: dec(String(chg)), k: rtNum1(v.kwh), d: Math.round(v.km), l: rtNum1(v.litres), s: eur(v.saved), e: eur(v.cost), n: eur(v.net), x: eur(stopEur), b: eur(v.breakEven) };
  return `<div class="rt-xc"><p class="rt-tip"><b>${t('rtAcH')}</b> ${t(v.pays ? 'rtAcYes' : v.dearer ? 'rtAcDear' : 'rtAcNo', vars)}</p>
    <p class="mc-hint">${t(a.own ? 'rtAcOwn' : 'rtAcDef', { p: money(a.p, a.cur) })}</p></div>`;
}
function rtDepHtml(R, P) {
  if (!rtCycData || P.status !== 'ok' || !P.nStops) return '';
  const cs = R.cc || R.countries || [], cc = cs[0];
  if (cs.length !== 1 || RT_NOON[cc]) return '';   // the national cycle says when to fuel, in one country: not for border trips, and DE/AT show the noon rule instead
  const h = rtDepartHint(rtCycData, cc, R.fuel === 'DIESEL' ? 'diesel' : 'p95'); if (!h) return '';
  const hh = x => String(x % 24).padStart(2, '0') + ':00', day = new Date(2024, 0, 1 + h.wd).toLocaleDateString(lang, { weekday: 'long' });
  return `<div class="rt-xc"><p class="rt-tip">${t('rtDep', { d: day + ' ' + hh(h.hr) + '–' + hh(h.hr + h.width), c: CNAMES[cc] || cc, f: t(R.fuel === 'DIESEL' ? 'rtFuelDiesel' : 'rtFuelPetrol'), p: dec(Math.abs(h.lvl).toFixed(1)) })}</p></div>`;
}
Object.assign(rtExtras, { strip: rtStripHtml, nav: (R, P) => rtNavHtml(R, P, false), navd: (R, P) => rtNavHtml(R, P, true), ac: rtAcHtml, dep: rtDepHtml, day: rtDayHtml, var: rtVarHtml, terr: rtTerrHtml, cty: rtCtyHtml, night: rtNightHtml });
// ── Charging posts (Type 2): map layer, sheet, list near the destination. Posts: data/ev_<cc>.json (src/chargers.py, docs/CHARGERS_PIPELINE.md). Prices: web/ac_tariffs.json (docs/AC_TARIFFS.md), never from the post data. ──
const CHG_CC = ['SE', 'NO', 'DK', 'DE', 'NL', 'BE', 'IE', 'IS', 'FR', 'GB'];                 // countries that have a data file: add one here when src/chargers.py gains it
const CHG_ZOOM = 11, CHG_MAX_MARKERS = 400;
const CHG_DC_CC = ['SE', 'NO', 'DK', 'DE', 'IE', 'IS', 'FR', 'GB'];                                   // countries with a fast-charger file (data/ev_dc_<cc>.json, src/chargers.py)
const chg = { on: store.get('efp_chg', false) === true, dcOn: store.get('efp_chgdc', false) === true, dcFiles: {}, dcLoading: {}, files: {}, loading: {}, tariffs: null, tarP: null, tarDone: false, layer: L.layerGroup().addTo(map), told: new Set() };
const CHG_DC_ICON = L.divIcon({ className: '', html: `<div class="chg-mk dc">${ico('bolt')}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] });
const CHG_ICON = L.divIcon({ className: '', html: `<div class="chg-mk">${ico('bolt')}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] });
function chgTariffs() {
  return chg.tarP = chg.tarP || fetch('ac_tariffs.json').then(r => r.ok ? r.json() : null).then(j => { chg.tariffs = j && j.schema === 1 && Array.isArray(j.entries) ? j.entries : null; }).catch(() => {}).then(() => { chg.tarDone = true; });
}
function chgLoad(cc) {                                   // files[cc]: undefined = not asked yet, null = failed (asked again after a minute), object = ready
  if (!CHG_CC.includes(cc)) return Promise.resolve(null);
  return chg.loading[cc] = chg.loading[cc] || fetch('ev_' + cc.toLowerCase() + '.json').then(r => r.ok ? r.json() : null).then(chgDecode).catch(() => null)
    .then(f => { chg.files[cc] = f; if (!f) setTimeout(() => { delete chg.loading[cc]; delete chg.files[cc]; }, 60000); return f; });
}
function chgLoadDc(cc) {                                 // same states as chgLoad, for the fast-charger file
  if (!CHG_DC_CC.includes(cc)) return Promise.resolve(null);
  return chg.dcLoading[cc] = chg.dcLoading[cc] || fetch('ev_dc_' + cc.toLowerCase() + '.json').then(r => r.ok ? r.json() : null).then(chgDecode).catch(() => null)
    .then(f => { chg.dcFiles[cc] = f; if (!f) setTimeout(() => { delete chg.dcLoading[cc]; delete chg.dcFiles[cc]; }, 60000); return f; });
}
const chgOwn = acpNow;
const chgFind = (cc, i, dc) => { const f = (dc ? chg.dcFiles : chg.files)[cc]; return f && f.posts.find(x => x.i === i) || null; };
// Price of external charging when the operator publishes none: the owner's default (5.50 SEK per kWh in Sweden), an assumption that is always labelled. null = no default for this country or currency.
function chgDefault(p, pcur) { try { const d = (p.dc ? EV_PUB : RT_AC_DEF)[p.cc]; return d && d.cur === pcur ? d : null; } catch (_) { return null; } }
function chgView(p) {                                    // everything the sheet and the list say about one post
  const entry = p.dc ? null : chgMatchTariff(chg.tariffs, p.cc, p.op), own = p.dc ? null : chgOwn(), pcur = metaOf[p.cc]?.currency || CUR_DEF[p.cc] || 'EUR', pr0 = chgPrice(p, entry, own && own.cur === pcur ? own : null, Date.now()), dflt = pr0.kind === 'none' ? chgDefault(p, pcur) : null,
    pr = dflt ? { kind: 'default', lo: dflt.p, hi: dflt.p, cur: dflt.cur, start: null, idle: null } : pr0,   kwh = car.batt > 0 ? car.batt : null, cv = p.dc && car.veh && _veh && _veh.by[car.veh], carKw = p.dc ? (cv && cv.dc_kw > 0 ? cv.dc_kw : null) : rtChg();
  const min = chgMinutes(kwh, p.kw, carKw), cost = kwh ? chgCost(pr, kwh, min) : null;
  const rate = pr.cur ? rtToEur(pr.cur) : null;   // no rate: unknown, never 1:1
  return { pr, kwh, carKw, min, cost, eur: pr.kind === 'default' ? null : rate && cost && !cost.free ? (cost.lo + cost.hi) / 2 * rate : rate && (pr.kind === 'own' || pr.kind === 'list') ? (pr.lo + pr.hi) / 2 * rate : null };   // an assumed price shows a cost but never ranks above a real one   // without a battery size there is no cost: rank by the price per kWh
}
const chgRng = (c, cur) => Math.abs(c.hi - c.lo) < 0.005 ? money(c.lo, cur) : t('chgCostRange', { a: money(c.lo, cur), b: money(c.hi, cur) });
const chgShort = v => v.pr.kind === 'free' ? t('chgShortFree') : v.pr.kind === 'default' ? t('chgShortDef', { c: v.cost ? chgRng(v.cost, v.pr.cur) : cTxt(v.pr.lo, v.pr.cur, 2) + '/kWh' }) : v.cost ? t('chgShortCost', { c: chgRng(v.cost, v.pr.cur) }) : v.pr.kind === 'old' ? t('chgShortOld') : v.pr.kind === 'none' ? t('chgShortNone') : (v.pr.from ? t('chgFrom') + ' ' : '') + (v.pr.hi > v.pr.lo ? cTxt(v.pr.lo, v.pr.cur, 2) + '–' + cTxt(v.pr.hi, v.pr.cur, 2) : cTxt(v.pr.lo, v.pr.cur, 2)) + '/kWh';
const CHG_KWK = { low: 'chgKwLow', mid: 'chgKwMid', high: 'chgKwHigh' };
function chgHead(p, popup) {
  const sub = [t(p.dc ? 'chgFastPost' : 'chgPost'), p.title, myLat != null ? fmtDist(dist(myLat, myLon, p.lat, p.lon)) : ''].filter(Boolean).join(' · ');
  return `<div class="st-top"><div class="st-id"><div class="st-name"${popup ? '' : ' id="st-name"'} tabindex="-1">${esc(p.op || t('chgPost'))}</div><div class="st-sub">${esc(sub)}</div></div>${popup ? '' : `<button class="st-x" aria-label="${esc(t('close'))}" data-on-click="closeStation()">${ico('close')}</button>`}</div>`;
}
function chgBody(p) {
  const v = chgView(p), pr = v.pr, cur = pr.cur, f = (p.dc ? chg.dcFiles : chg.files)[p.cc], row = (k, x) => `<dt>${esc(t(k))}</dt><dd>${x}</dd>`;
  const rng = pr.hi > pr.lo ? t('chgCostRange', { a: cTxt(pr.lo, cur, 2), b: cTxt(pr.hi, cur, 2) }) : cTxt(pr.lo || 0, cur, 2), seen = esc(rtDay(pr.seen));
  const price = pr.kind === 'free' ? t('chgPrFree') : pr.kind === 'own' ? t('chgPrOwn', { p: cTxt(pr.lo, cur, 2) })
    : pr.kind === 'old' ? t('chgPrOld', { d: seen, p: rng })
    : pr.kind === 'default' ? t('chgPrDef', { p: cTxt(pr.lo, cur, 2) })
    : pr.kind === 'list' ? t('chgPrList', { f: pr.from ? t('chgFrom') : '', p: rng, s: pr.start > 0 ? t('chgPrStart', { s: money(pr.start, cur) }) : t('chgPrNoStart'), d: seen }) : t('chgPrNone');
  const idle = pr.kind === 'list' && pr.idle && chgNum(pr.idle.after_min) ? `<p class="chg-p">${esc(t(pr.idle.unit === 'minute' ? 'chgIdleMin' : pr.idle.unit === 'session' ? 'chgIdleSes' : 'chgIdleU', { a: money(pr.idle.amount, pr.idle.currency || cur), m: pr.idle.after_min }))}</p>` : '';
  const mem = pr.kind === 'list' && pr.member != null ? `<p class="chg-p">${esc(t(pr.memberSub ? 'chgMemSub' : 'chgMemReg', { p: cTxt(pr.member, cur, 2) }))}</p>` : '';
  const time = !v.kwh ? '' : v.min != null ? t('chgTime', { k: dec(String(Math.round(v.kwh * 10) / 10)), h: rtHm(v.min) }) : t('chgNoCarKw');
  const est = !v.kwh ? t('chgNoBatt') : pr.kind === 'free' ? t('chgCostFree') : pr.kind === 'old' ? t('chgCostOld') : v.cost ? t('chgCostEst', { c: chgRng(v.cost, cur), x: (v.cost.startIn ? t('chgCostStart') : '') + (v.cost.idleIn ? t('chgCostIdle') : '') }) : t('chgCostNone');
  const group = chgKwGroup(p.kw), park = chgParking(p.f), tags = chgTags(p.f).map(k => esc(t('chgTag' + k[0].toUpperCase() + k.slice(1)))).join('; ');
  const car2 = v.carKw ? t('chgCar', { c: dec(String(v.carKw)) }) + (p.kw > v.carKw ? ' ' + t('chgCarFast') : '') : '';
  const age = f ? chgStale(f.generated, Date.now()) : 0;
  return `<div class="chg-pr${pr.kind === 'old' ? ' old' : ''}">${esc(price)}</div>${idle}${mem}
    <p class="chg-p">${esc(est)} ${esc(time)}</p>
    <dl class="chg-dl">${row('chgOp', esc(p.op || t('chgOpUnk')))}${row('chgPower', (p.kw ? esc(t('chgKwVal', { k: p.kw })) + (group !== 'unk' ? ' (' + esc(t(CHG_KWK[group])) + ')' : '') : esc(t('chgKwNone'))) + (car2 ? '<br>' + esc(car2) : ''))}
      ${p.dc && f ? row('chgConn', esc(Object.entries(f.conn).filter(([b]) => p.mask & +b).map(([, n]) => n).join(', ') || '–')) : ''}${p.pts ? row('chgPoints', p.pts) : ''}${row('chgParking', esc(t(park === 'yes' ? 'chgParkYes' : park === 'hint' ? 'chgParkHint' : 'chgParkNone')))}</dl>
    ${tags ? `<p class="chg-p">${tags}.</p>` : ''}${p.note ? `<p class="chg-p">${esc(t('chgNote', { n: p.note }))}</p>` : ''}
    <p class="chg-p">${p.yy ? esc(t('chgVer', { y: 2000 + p.yy })) : ''} ${age ? esc(t('chgStale', { d: age })) : ''}</p>
    ${f && f.generated ? `<p class="chg-p">${esc(t('chgListed', { d: f.generated }))}</p>` : ''}
    <div class="rt-navb"><button type="button" class="pri" data-on-click="chgNavPost('${p.cc}',${p.i},${p.dc ? 1 : 0})">${ico('go', 'sm')}&nbsp;${esc(t('chgNav'))}</button></div>
    ${mcQ('chgWhat')}${f ? `<p class="ev-note">${esc(t('chgSrc', { a: f.attribution.join('; ') }))}</p>` : ''}`;
}
function chgOpen(cc, i, dc) {
  const p = chgFind(cc, i, dc); if (!p) return;
  chgTariffs().then(() => {                                // price table first, so the sheet never flashes 'not published'
    if (!DESK.matches) { chg.sel = p; openStationSheet(p, true, { head: chgHead(p), body: chgBody(p) }); return; }
    if (map.getZoom() < 14) map.setView([p.lat, p.lon], 14);
    L.popup({ maxWidth: 290, offset: [0, -6], autoPanPadding: [12, 70] }).setLatLng([p.lat, p.lon]).setContent(`<div class="pop">${chgHead(p, true)}${chgBody(p)}</div>`).openOn(map);
  });
}
function chgNavPost(cc, i, dc) { const p = chgFind(cc, i, dc); if (p) navTo({ lat: p.lat, lon: p.lon, name: p.op || t('chgPost') }); }
let _chgT = null;
function chgSched(ms = 120) { clearTimeout(_chgT); _chgT = setTimeout(chgRender, ms); }
function chgRender() {
  chg.layer.clearLayers(); if ((!chg.on && !chg.dcOn) || map.getZoom() < CHG_ZOOM) return;
  const bd = map.getBounds().pad(0.15), n = bd.getNorth(), s = bd.getSouth(), w = bd.getWest(), e = bd.getEast(), ccs = CHG_CC.filter(cc => CB[cc] && bd.intersects(CB[cc]));
  if (!ccs.length) { const c = centerCountry(); if (c && !chg.told.has('nd' + c)) { chg.told.add('nd' + c); toast(t('chgNoData', { c: CNAMES[c] || c })); } return; }
  let list = [];
  const take = (files, cc) => { const f = files[cc]; if (f) for (const p of f.posts) if (p.lat <= n && p.lat >= s && p.lon >= w && p.lon <= e) list.push(p); };
  if (chg.on) { ccs.filter(cc => chg.files[cc] === undefined).forEach(cc => chgLoad(cc).then(f => { if (!f && !chg.told.has('lf')) { chg.told.add('lf'); toast(t('chgLoadFail')); } chgSched(0); })); for (const cc of ccs) take(chg.files, cc); }
  if (chg.dcOn) {
    const dcc = ccs.filter(cc => CHG_DC_CC.includes(cc));
    if (!dcc.length) { const c = centerCountry(); if (c && !chg.told.has('nf' + c)) { chg.told.add('nf' + c); toast(t('chgNoData', { c: CNAMES[c] || c })); } }
    dcc.filter(cc => chg.dcFiles[cc] === undefined).forEach(cc => chgLoadDc(cc).then(f => { if (!f && !chg.told.has('lf')) { chg.told.add('lf'); toast(t('chgLoadFail')); } chgSched(0); }));
    for (const cc of dcc) take(chg.dcFiles, cc);
  }
  if (list.length > CHG_MAX_MARKERS) {
    const c = map.getCenter(), k = Math.cos(c.lat * Math.PI / 180);
    list = list.map(p => [(p.lat - c.lat) ** 2 + ((p.lon - c.lng) * k) ** 2, p]).sort((a, b) => a[0] - b[0]).slice(0, CHG_MAX_MARKERS).map(x => x[1]);
    if (!chg.told.has('cap')) { chg.told.add('cap'); toast(t('chgCap', { n: CHG_MAX_MARKERS }), 5000); }
  }
  for (const p of list) L.marker([p.lat, p.lon], { icon: p.dc ? CHG_DC_ICON : CHG_ICON, keyboard: false, zIndexOffset: p.dc ? -190 : -200 }).on('click', () => chgOpen(p.cc, p.i, p.dc)).addTo(chg.layer);
}
// The chip that fits the car comes first: slow charging (Type 2) for a plug-in hybrid, fast charging for an electric car
function chgUi() {
  for (const [id, on, first] of [['chip-chg', chg.on, car.type !== 'ev'], ['chip-dcf', chg.dcOn, car.type === 'ev']]) {
    const b = $id(id); if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.style.order = first ? -1 : 0; }
  }
}
// Until the driver has used either chip, picking a car switches on the fitting one
function chgAuto() {
  if (store.get('efp_chg_touched', false) || !isEl(car.type)) return;
  chg.on = car.type === 'phev'; chg.dcOn = car.type === 'ev'; store.set('efp_chg', chg.on); store.set('efp_chgdc', chg.dcOn);
  if (chg.on) chgTariffs();
  chgUi(); chgRender();
}
function chgDcToggle() {
  chg.dcOn = !chg.dcOn; store.set('efp_chgdc', chg.dcOn); store.set('efp_chg_touched', true); chg.told.clear(); chgUi(); toggleMore(false);
  if (chg.dcOn && map.getZoom() < CHG_ZOOM) toast(t('chgZoom'), 4500);
  chgRender();
}
function chgToggle() {
  chg.on = !chg.on; store.set('efp_chg', chg.on); store.set('efp_chg_touched', true); chg.told.clear(); chgUi(); toggleMore(false);
  if (chg.on) { chgTariffs(); if (map.getZoom() < CHG_ZOOM) toast(t('chgZoom'), 4500); }
  chgRender();
}
map.on('moveend zoomend', () => chgSched());
chgUi(); if (chg.on || chg.dcOn) chgSched(600);
// Posts near the end of the route. Loads the data file of the country (or two, at a border) when the plan is drawn; nothing is shown for a country without a file.
function chgDest(R) {
  const e = R.pts[R.pts.length - 1], ccs = CHG_CC.filter(cc => CB[cc] && CB[cc].contains([e[0], e[1]]));
  if (!ccs.length) return { status: 'none' };
  ccs.filter(cc => chg.files[cc] === undefined).forEach(cc => chgLoad(cc).then(rtChgRefresh));
  if (!chg.tarDone) chgTariffs().then(rtChgRefresh);
  if (ccs.some(cc => chg.files[cc] === undefined) || !chg.tarDone) return { status: 'loading' };
  const fs = ccs.map(cc => chg.files[cc]).filter(Boolean); if (!fs.length) return { status: 'none' };
  return { status: 'ready', files: fs, near: fs.flatMap(f => chgNearest(f.posts, e[0], e[1], CHG_RADIUS_KM)).sort((a, b) => a.km - b.km) };
}
function rtChgNHtml(R) {                                 // R14: 'I can charge at the destination' ticked, so say how many public posts are near as well
  if (!rt.destChg || !R.o || !R.o.phev) return '';
  const d = chgDest(R); if (d.status !== 'ready') return '';
  const n = d.near.length;
  return `<p class="rt-fresh">${esc(t(n === 0 ? 'chgDestN0' : n === 1 ? 'chgDestN1' : 'chgDestN', { n, r: CHG_RADIUS_KM }))}</p>`;
}
function rtChgHtml(R, P) {
  const d = chgDest(R); if (d.status !== 'ready') return '';
  const items = d.near.map(x => { const v = chgView(x.p); return { x, v, free: v.pr.kind === 'free', eur: v.eur, km: x.km }; }), n = items.length, top = chgRank(items).slice(0, CHG_MAX_LIST);
  const kc = chgKwCounts(d.near.map(x => x.p)), kw = ['low', 'mid', 'high'].filter(g => kc[g]).map(g => t('chgNearKwN', { n: kc[g], g: t(CHG_KWK[g]) })).concat(kc.unk ? [t('chgNearKwU', { n: kc.unk })] : []).join('; ');
  const carKw = rtChg(), full = car.batt > 0 && carKw ? chgMinutes(car.batt, 0, carKw) : null, age = Math.max(0, ...d.files.map(f => chgStale(f.generated, Date.now())));
  const rows = top.map(({ x, v }) => { const p = x.p, park = chgParking(p.f);
    return `<div class="chg-li"><div><div class="nm">${esc(p.op || t('chgPost'))}</div><div class="sub">${esc([t('chgNearAway', { d: fmtDist(x.km) }), p.kw ? t('chgKwVal', { k: p.kw }) : '', park === 'none' ? '' : t(park === 'yes' ? 'chgParkYes' : 'chgParkHint')].filter(Boolean).join(' · '))}</div></div>
      <div class="pr">${esc(chgShort(v))}</div><div class="btns"><button type="button" class="rt-lnk" data-on-click="chgOpen('${p.cc}',${p.i})">${esc(t('chgDetails'))}</button><button type="button" class="rt-lnk" data-on-click="chgNavPost('${p.cc}',${p.i},${p.dc ? 1 : 0})">${esc(t('chgNav'))}</button></div></div>`; }).join('');
  return `<div class="rt-xc"><h4 class="rt-xh">${esc(t('chgNearH'))}</h4>
    <p class="mc-hint">${esc(t(n === 0 ? 'chgNearNone' : n === 1 ? 'chgNearN1' : 'chgNearN', { n, r: CHG_RADIUS_KM }))}${kw ? ' ' + esc(t('chgNearKw', { x: kw })) : ''}</p>
    ${rows}${n > 1 ? `<p class="mc-hint">${esc(t('chgNearSort', { m: top.length, n }))}</p>` : ''}
    <p class="chg-p">${esc(full != null ? t('chgNearHotel', { h: rtHm(full), c: dec(String(carKw)) }) : t('chgNearHotel0'))}</p>
    ${age ? `<p class="mc-hint">${esc(t('chgStale', { d: age }))}</p>` : ''}${mcQ('chgWhat2')}<p class="ev-note">${esc(d.files.flatMap(f => f.attribution).filter((a, i, l) => l.indexOf(a) === i).join('; '))}</p></div>`;
}
function rtChgSumHtml(R) {                               // main card line: the battery runs out on the way, so say what charging exists at the end (the full list stays under Details)
  const P = R.plan, E = P && P.energy;
  if (!R.o || !R.o.phev || !E || E.batEmptyAt == null || E.batEmptyAt >= R.km - 0.5) return '';
  const d = chgDest(R); if (d.status !== 'ready') return '';
  const n = d.near.length;
  if (!n) return `<p class="rt-fresh">${esc(t('chgSumNone', { r: CHG_RADIUS_KM }))}</p>`;
  const items = d.near.map(x => { const v = chgView(x.p); return { x, free: v.pr.kind === 'free', eur: v.eur, km: x.km }; }), b = chgRank(items)[0];
  const best = b.free ? t('chgSumFree') : b.eur != null ? t('chgSumCost', { c: rtM(b.eur) }) : '';
  return `<p class="rt-fresh">${esc(t(n === 1 ? 'chgSumN1' : 'chgSumN', { n, r: CHG_RADIUS_KM, b: best }))}</p>`;
}
function rtChgRefresh() {                                // a data file or the price table arrived after the plan was drawn
  const R = rt.res; if (!R || R.error || !R.plan || !R.pts) return;
  const a = $id('rt-x-chg'), b = $id('rt-chg-n'), c = $id('rt-chg-s');
  if (a) a.innerHTML = rtChgHtml(R, R.plan); if (b) b.innerHTML = rtChgNHtml(R); if (c) c.innerHTML = rtChgSumHtml(R);
}
rtExtras.chg = rtChgHtml;
function rtNoonHtml(s) {                  // DE/AT stops only; wording from docs/NOON_RULE (no cent figures of our own)
  const now = Date.now(), k = rtNoonNote(s.s.country, s.age == null ? null : now - s.age * 36e5, now);
  return k ? `<br>${k === 'risen' ? esc(t('rtNoonRisen')) + ' ' : ''}${esc(t('rtNoonHint'))}` : '';
}
// R5: the hand-kept fare list, loaded lazily (also reachable from the cost card). Entries older than 90 days are greyed and never used in a cost.
function rtRenderFares() {
  const box = document.getElementById('rt-fares'); if (!box) return;
  if (rt.faresOpen && !rtFaresData) rtFaresLoad().then(() => rtRenderFares());
  const now = Date.now(), list = rtFaresData && rtFaresData.entries || [];
  const items = !rt.faresOpen ? '' : !rtFaresData ? `<p class="mc-hint">${esc(t(rtFaresP ? 'rtFaresLoading' : 'rtFaresFail'))}</p>` : list.filter(e => e.open !== false).map(e => {
    const tp = e.trip_price, old = !(rtFareAge(e, now) <= RT_FARE_OLD_DAYS), host = (() => { try { return new URL(e.source).hostname; } catch (_) { return ''; } })();
    return `<div class="rt-fare${old ? ' old' : ''}"><div><div class="nm">${esc(e.name)}</div>
      <div class="sub">${t('rtFaresSeen', { d: rtDay(e.seen_on) })}${old ? ' · ' + t('rtFaresOld') : ''} · ${t('rtFaresChk')}<br>${/^https?:\/\//.test(e.source) ? `<a href="${esc(e.source)}" target="_blank" rel="noopener noreferrer">${t('rtFaresSrc')}${host ? ' (' + esc(host) + ')' : ''}</a>` : ''}</div>
      <details class="ev-how"><summary>${t('rtFaresCond')}</summary><p>${esc(e.conditions || '')}</p></details></div>
      <div class="pr">${tp ? esc(tp.amount + ' ' + tp.currency) + '<small>' + esc(tp.basis) + '</small>' : '<small>' + t('rtFaresNoTrip') + '</small>'}</div></div>`;
  }).join('');
  box.innerHTML = `<details class="car-box ev-box mc-fold" ${rt.faresOpen ? 'open' : ''} data-on-toggle="rtFaresOpen(this.open)"><summary>${t('rtFaresH')}</summary>${rt.faresOpen ? `<p class="mc-hint">${t('rtFaresIntro')}</p>${items}` : ''}</details>`;
}
function rtSegTable(P) {
  const cl = [['rtSegFast', v => v >= 90], ['rtSegMid', v => v >= 60 && v < 90], ['rtSegSlow', v => v < 60]].map(([k, f]) => ({ k, f, km: 0, e: 0, min: 0 }));
  let ferry = 0, tot = 0;
  for (const s of P.segs || []) { if (s.ferry) { ferry += s.km; continue; } const v = s.min > 0 ? s.km / s.min * 60 : 100, c = cl.find(c => c.f(v)); c.km += s.km; c.e += s.km * s.f; c.min += s.min; tot += s.km * s.f; }
  const rows = cl.filter(c => c.km > 0.5).map(c => `<tr><td>${esc(t(c.k))}</td><td>${Math.round(c.km)} km</td><td>${c.min > 0 ? Math.round(c.km / c.min * 60) : '–'} km/h</td><td>${tot ? Math.round(c.e / tot * 100) : 0} %</td></tr>`);
  if (ferry > 0.5) rows.push(`<tr><td>${esc(t('rtSegFerry'))}</td><td>${Math.round(ferry)} km</td><td>–</td><td>0 %</td></tr>`);
  return rows.length ? `<table class="ev-tbl wide"><tr><th>${esc(t('rtSegH'))}</th><th>km</th><th>${esc(t('rtSegSpd'))}</th><th>${esc(t('rtSegShare'))}</th></tr>${rows.join('')}</table>` : '';
}
function rtPlanHtml(R, extra) {   // extra: html that joins the one Details fold (route summary, other stations, fare list)
  rtSetCur(R);
  const P = R.plan, I = R.o, E = P.energy, eur = v => rtM(v), n = P.nStops;
  const arr = P.arrive ? ' ' + (rtL0(P.arrive.lo) === rtL0(P.arrive.hi) ? t('rtPlanArriveOne', { a: rtL0(P.arrive.mid) }) : t('rtPlanArrive', { a: rtL0(P.arrive.mid), lo: rtL0(P.arrive.lo), hi: rtL0(P.arrive.hi) })) : '';
  const kw = E.elecKm > 0 ? t('rtAndKwh', { k: Math.round(E.kwh) }) + (E.elecCost != null ? ' (' + eur(E.elecCost) + ')' : '') : '';
  let head, cls = 'same', sub = '';
  if (P.status !== 'ok' && I.fuelL < I.reserveL - 1e-9 && E.reachKm <= 0) { head = t('rtPlanLow', { f: rtL0(I.fuelL), r: rtL0(I.reserveL) }); cls = 'bad'; }
  else if (P.status !== 'ok') { const w = P.why || {}, r = Math.round(E.reachKm), d = Math.round(R.km); head = w.kind === 'stops' ? t('rtPlanNoneStops', { t: w.full, n: w.need, m: w.max }) : w.kind === 'gap' ? t('rtPlanNoneGap', { r, d, at: w.at, to: w.to }) : t('rtPlanNone2', { r, d }); cls = 'bad'; }
  else if (!n) { head = (E.petrolL < 0.5 ? t('rtPlan0E', { k: Math.round(E.kwh), c: E.elecCost != null ? ', ' + eur(E.elecCost) : '' }) : t('rtPlan0', { l: rtL0(E.petrolL), e: kw })) + arr; cls = 'good'; }
  else { head = t(n === 1 ? 'rtPlan1' : 'rtPlanN', { n, l: rtL0(P.stops.reduce((a, s) => a + s.litres, 0)), c: rtRng(P.fuelCost.lo, P.fuelCost.hi) }) + arr; }
  if (P.undated) head += ' ' + t('rtPlanUndated2', { u: P.nUndated, n: P.nStops });
  sub = t(n ? 'rtPlanTime' : 'rtPlanTime0', { h: rtHm(P.time.totalMin), m: RT_STOP_MIN }) + (P.relaxed ? ' ' + t('rtPlanRelaxed') : '');
  const stops = P.stops.map((s, i) => {
    const nm = rtDedupe(s.s.name || s.s.brand || '—'), why = s.age == null ? t('rtWhyUndated') : s.reason === 'cheap' ? t('rtWhyCheap', { d: Math.round(s.refDelta * 100), m: rtPL(R.median) }) : t('rtWhyNeed');
    const dc = rtDisc(s.s), why2 = dc ? why + ' · ' + t('rtDiscTag', { c: dec(dc.toFixed(dc % 1 ? 1 : 0)) }) : why;
    return `<div class="rt-stop" data-on-click="rtPlanFocus(${i})"><div class="rt-n">${rtLet(i)}</div>
      <div><div class="nm">${FLAGS[s.s.country] || ''} ${esc(nm)}</div>
        <div class="sub">${esc(s.s.city || '')} · ${t('rtAlong', { k: Math.round(s.along), n: Math.round(R.km) })} · ${t('rtDetour', { k: s.detourKm < 1 ? '<1' : s.detourKm.toFixed(1) })}<br><b>${t('rtBuy', { l: rtL0(s.litres), c: rtRng(s.cost.lo, s.cost.hi) })}</b>${rtLitHtml(I, s, i)}${t('rtTankLine', { a: rtL0(s.fuelArrive), b: rtL0(s.fuelAfter) })}<br>${esc(why2)}</div>
        <details class="rt-sd" data-on-click="event.stopPropagation()"><summary>${t('rtStopMore')}</summary><div class="sub">${esc(srcName(s.p.source || s.s.source || ''))}${s.p.source || s.s.source ? ' · ' : ''}${ageTxt(s.p.updated_at)}${s.age == null ? ' · ' + t('rtUndated') : ''}${rtNoonHtml(s)}</div>${rtBackupHtml(R, s)}</details><div class="acts"><button data-on-click="event.stopPropagation();doNav('${escId(s.s.id)}')">${ico('go', 'sm')} ${t('go')}</button><button data-on-click="event.stopPropagation();rtEdit(${i})">${t('rtChange')}</button></div>${rt.edit === i ? rtAltHtml(R, P, i) : ''}</div>
      <div class="pr">${cTxtH(s.p.price, s.p.currency)}<small>±${Math.round(s.band * 100)} ¢/L</small></div></div>`;
  }).join('');
  const F = n ? P.fresh : P.areaFresh, hrs = F.minH == null ? '' : Math.round(F.minH) === Math.round(F.maxH) ? t('rtFrOne', { a: Math.max(1, Math.round(F.minH)) }) : t('rtFrRange', { a: Math.round(F.minH), b: Math.round(F.maxH) });
  const fresh = !F.n ? '' : F.nDated === 0 ? t(n ? 'rtFrNone' : 'rtFrNoneArea', { n: F.n }) : (n ? t('rtFrDated', { h: hrs }) : t('rtFrArea', { d: F.nDated, n: F.n, h: hrs })) + (F.nDated < F.n ? ' ' + t(n ? 'rtFrUndated' : 'rtFrUndatedArea', { u: F.n - F.nDated, n: F.n }) : '');
  const en = E.elecKm > 0 ? (E.batEmptyAt != null ? t('rtEnBatt', { k: Math.round(E.elecKm), kwh: Math.round(E.kwh), x: Math.round(E.batEmptyAt), l: rtL0(E.petrolL) }) : t('rtEnBattAll', { k: Math.round(R.km), kwh: Math.round(E.kwh), b: Math.round((P.track.length ? P.track[P.track.length - 1].batt : 0) * rt.battPct) })) : t('rtEnPetrol', { l: rtL0(E.petrolL), d: Math.round(R.km), c: (E.petrolL / Math.max(1, R.km) * 100).toFixed(1) });
  const assump = [t('rtH2', { m: Math.round(RT_MARGIN * 100) }), t('rtH3', { l: rtL0(P.minFillL), m: RT_STOP_MIN, e: eur(RT_STOP_EUR) }), t('rtH4', { v: RT_V_REF }), t('rtH5', { a: Math.round(rtBand(1) * 100), b: Math.round(rtBand(null) * 100) })];
  return `<section class="tcard rt-plan" id="rt-plan" aria-label="${esc(t('rtPlanH'))}">
    <h3>${ico('pump')} ${t('rtPlanH')}</h3>
    <div class="tverdict ${cls}" id="rt-plan-head" aria-live="polite">${head}<small>${sub}</small></div>
    ${rtSumHtml(R, P)}
    <p class="rt-assume">${t('rtAssume', { t: Math.round(I.tank), c: dec((Math.round(I.cons * 10) / 10).toFixed(1)), s: rt.fuelPct === 100 ? t('rtStartFull') : t('rtStartPct', { p: rt.fuelPct }), r: rtL0(I.reserveL) })} ${P.nStops ? t(P.filled ? 'rtFillAll' : rt.fill === 'full' ? 'rtFillFallback' : 'rtFillPart') : ''} <button type="button" class="rt-lnk" data-on-click="rtOpenAsm()">${t('rtAssumeEdit')}</button></p>
    ${rtDestLine(R, P)}
    <div id="rt-plan-stops">${stops}</div>
    ${fresh ? `<p class="rt-fresh" id="rt-plan-fresh">${fresh}</p>` : ''}
    ${rtX.slice(0, rtXMore).map(k => `<div id="rt-x-${k}">${rtExtras[k] ? rtExtras[k](R, P) : ''}</div>`).join('')}
    <details class="car-box ev-box mc-fold rt-det" id="rt-det" ${rt.detOpen ? 'open' : ''} data-on-toggle="rtOpen('det',this.open)"><summary>${esc(t('rtMore'))}<small>${esc(t('rtMoreS'))}</small></summary>
      <p class="rt-fresh" id="rt-plan-energy">${en}</p>
      ${rtBackHtml(R)}
      <div id="rt-chg-s">${rtChgSumHtml(R)}</div>
      <div id="rt-chg-n">${rtChgNHtml(R)}</div>
      ${rtX.slice(rtXMore).map(k => `<div id="rt-x-${k}">${rtExtras[k] ? rtExtras[k](R, P) : ''}</div>`).join('')}
      ${mcQ('rtWhat')}${mcQ('rtRange')}${mcQ('rtMin')}
      ${extra || ''}
      <details class="ev-how"><summary>${esc(t('rtHow'))}</summary><p>${esc(t('rtH1'))}</p>${rtSegTable(P)}${assump.map(x => `<p>${esc(x)}</p>`).join('')}</details>
    </details>
  </section>`;
}
function rtDestLine(R, P) {              // route or destination: where is filling up cheapest?
  if (!R.dest || P.status !== 'ok') return '';
  const dn = esc(rtPumpName(R.dest)), dp = rtPL(R.dest.eur), I = R.o;
  if (!P.nStops) return `<p class="rt-assume" id="rt-dest">${t('rtDest0', { r: rtL0(I.reserveL), n: dn, p: dp })}</p>`;
  const ls = P.stops.reduce((a, s) => a + s.litres, 0), avg = P.stops.reduce((a, s) => a + s.litres * s.eur, 0) / Math.max(1e-9, ls), d = R.dest.eur - avg;
  return `<p class="rt-assume" id="rt-dest">${d >= 0.0005 ? t('rtDestRoute', { d: rtPL(d), n: dn, p: dp }) : t('rtDestNeed', { n: dn, p: dp })}</p>`;
}
function rtSpeedLine(R) {
  if (!rt.cruise) return `<p class="mc-hint">${esc(t('rtSpAuto'))}</p>`;
  if (!R || R.error || !R.plan) return '';
  if (!R.segs) return `<p class="mc-hint">${esc(t('rtSpNoSegs'))}</p>`;
  const c = R.speed; if (!c) return '';
  if (c.perHour == null) return `<p class="mc-hint">${esc(t('rtSpNone'))}</p>`;
  const eur = v => rtM(v), slow = c.dMin > 0, v = rt.vot || 0;
  const pays = v > 0 ? ' ' + t(slow ? (c.perHour >= v ? 'rtSpVotYes' : 'rtSpVotNo') : (v >= c.perHour ? 'rtSpVotYesF' : 'rtSpVotNoF'), { v: eur(v), s: rt.cruise }) : '';
  return `<p class="mc-hint rt-spd">${esc(t(slow ? 'rtSpSlow' : 'rtSpFast', { s: rt.cruise, m: Math.round(Math.abs(c.dMin)), e: eur(Math.abs(c.dEur)), h: eur(c.perHour) }) + pays)}</p>`;
}
// ── Route extras: summary line, litres slider, change a stop, country price strip, weekday table, day by day ──
function rtSumHtml(R, P) {
  if (P.status !== 'ok') return '';
  const n = P.nStops, L = P.stops.reduce((a, x) => a + x.litres, 0), save = P.stops.reduce((a, x) => a + (x.refDelta != null && x.age != null ? x.litres * x.refDelta : 0), 0);
  const bits = [n ? t(n === 1 ? 'rtSumStops1' : 'rtSumStopsN', { n }) : t('rtSum0'), ...(n ? [rtL0(L) + ' L', rtRng(P.fuelCost.lo, P.fuelCost.hi)] : []), ...(save >= 1 ? [t('rtSumSave', { s: rtM(save) })] : []), rtHm(P.time.totalMin)];
  const low = P.adj && ((P.arrive && P.arrive.mid < R.o.reserveL - 0.5) || P.stops.some(x => x.fuelArrive < R.o.reserveL - 0.5));
  let prev = '';
  if (R.prev && n && !P.adj) { const d = P.fuelCost.mid - R.prev.c, a = fmtAgo(R.prev.ts); prev = `<p class="rt-fresh" id="rt-prev">${Math.abs(d) < 0.5 ? t('rtPrevSame', { a, n: rtM(P.fuelCost.mid) }) : t('rtPrev', { a, o: rtM(R.prev.c), n: rtM(P.fuelCost.mid), d: (d > 0 ? '+' : '−') + rtM(Math.abs(d)) })}</p>`; }
  return `<p class="rt-sumline" id="rt-sum"><b>${bits.map(esc).join(' · ')}</b></p>${prev}`
    + (P.adj ? `<p class="rt-fresh" id="rt-adj">${t('rtAdjNote')}${low ? ' <b>' + t('rtAdjLow') + '</b>' : ''} <button type="button" class="rt-lnk" data-on-click="rtReset()">${t('rtAdjReset')}</button></p>` : '');
}
function rtReset() { rtRank(); }
// re-walk the stops with the litres they hold now (after a slider move or a swapped pump): arrival fuel, costs, track and time all follow
function rtWalk(R, P) {
  if (P.status !== 'ok' || !P.segs) return;
  const o = R.o, sg = P.segs.map(x => ({ km: x.km, min: x.min, f: x.f })), mk = sc => rtProfile(sg, o, sc), mid = mk(1), hi = mk(1 + RT_MARGIN), lo = mk(1 - RT_MARGIN);
  P.stops.forEach(x => { x.detourL = mid.Lat(x.along).L < mid.e ? 0 : x.detourKm * o.cons / 100; });
  const walk = (prof, fix) => {
    let leave = o.fuelL, pf = 0; const a = [];
    P.stops.forEach((x, i) => { const pc = prof.P(prof.Lat(x.along).L), ar = leave - (pc - pf) - x.detourL / 2, q = fix ? fix[i] : Math.max(0, Math.min(x.litres, o.tank - ar)); a.push([ar, q]); leave = Math.min(o.tank, ar + q) - x.detourL / 2; pf = pc; });
    return { a, end: leave - (prof.P(prof.total.L) - pf) };
  };
  const m = walk(mid), q = m.a.map(x => x[1]);
  P.stops.forEach((x, i) => { x.litres = q[i]; x.fuelArrive = m.a[i][0]; x.fuelAfter = m.a[i][0] + q[i]; x.cost = { mid: q[i] * x.eur, lo: q[i] * (x.eur - x.band), hi: q[i] * (x.eur + x.band) }; });
  P.arrive = { mid: m.end, lo: walk(hi, q).end, hi: walk(lo, q).end };
  P.fuelCost = P.stops.reduce((a, x) => ({ mid: a.mid + x.cost.mid, lo: a.lo + x.cost.lo, hi: a.hi + x.cost.hi }), { mid: 0, lo: 0, hi: 0 });
  P.fresh = rtFresh(P.stops); P.undated = P.stops.some(x => x.age == null); P.nUndated = P.stops.filter(x => x.age == null).length;
  const dm = P.stops.reduce((a, x) => a + x.detourKm, 0), n = P.stops.length;
  P.time = { ...P.time, stopMin: n * RT_STOP_MIN, detourMin: dm, totalMin: P.time.driveMin + n * RT_STOP_MIN + dm };
  const track = []; let bought = 0, si = 0;
  const batt = x => mid.e > 0 ? Math.max(0, 1 - x / mid.e) : 0, fuelAt = km => o.fuelL - mid.P(mid.Lat(km).L) + bought;
  for (const pt of mid.pts) {
    while (si < n && P.stops[si].along <= pt.km) { const a = P.stops[si].along, b = batt(mid.Lat(a).L); track.push({ km: a, fuelL: fuelAt(a), batt: b }); bought += P.stops[si].litres; track.push({ km: a, fuelL: fuelAt(a), batt: b }); si++; }
    track.push({ km: pt.km, fuelL: fuelAt(pt.km), batt: batt(pt.L) });
  }
  P.track = track;
}
function rtLitHtml(I, s, i) {
  const max = Math.max(Math.ceil(s.litres), Math.floor(I.tank - s.fuelArrive));
  return `<div class="rt-lit" data-on-click="event.stopPropagation()"><input type="range" min="0" max="${max}" step="1" value="${Math.round(s.litres)}" aria-label="${esc(t('rtLitresLbl'))}" data-on-input="litLabel(this)" data-on-change="rtLitres(${i},this.value)"><output>${Math.round(s.litres)} L</output></div>`;
}
function rtLitres(i, v) {
  const R = rt.res, P = R && R.plan, s = P && P.stops[i]; if (!s) return;
  s.litres = Math.max(0, Math.min(+v || 0, R.o.tank - s.fuelArrive)); P.adj = true; rtWalk(R, P); rtRenderOut();
}
function rtEdit(i) { rt.edit = rt.edit === i ? null : i; rtRenderOut(); }
function rtAltFor(R, P, i) {                              // other priced pumps within 40 km of this stop, between the stops before and after it
  const s = P.stops[i], lo = i ? P.stops[i - 1].along + 1 : -1, hi = i < P.stops.length - 1 ? P.stops[i + 1].along - 1 : R.km + 1, out = [];
  for (const c of R.cands) {
    if (c.s.id === s.s.id || Math.abs(c.along - s.along) > 40 || c.along <= lo || c.along >= hi) continue;
    const rate = rtRate(c.s.country); if (!rate || !c.p.price) continue;
    const ts = c.p.updated_at || c.p.checked_at, age = ts ? (Date.now() - tsDate(ts)) / 3600000 : null;
    const tier = rtTier({ age, ps: c.s.ps, sus: suspectLow(c.s.country, c.p), stale: R.stale.includes(c.s.country) }); if (tier > 1) continue;
    out.push({ id: c.s.id, s: c.s, p: c.p, along: c.along, eur: c.p.price * rate, age, tier, detourKm: 2 * c.off * ROAD_FACTOR, unc: age == null ? rtUnc(c.s.country, R.fuel) : null });
  }
  return out.sort((a, b) => (a.eur + a.detourKm * 0.02) - (b.eur + b.detourKm * 0.02)).slice(0, 6);
}
function rtAltHtml(R, P, i) {
  const l = rt.editList = rtAltFor(R, P, i), s = P.stops[i];
  return `<div class="rt-alt" data-on-click="event.stopPropagation()"><div class="sub"><b>${t('rtChangeH')}</b></div>${l.length ? l.map((c, k) => { const d = Math.round(c.along - s.along);
    return `<button type="button" class="rt-alt-r" data-on-click="rtStopSwap(${k})"><span>${FLAGS[c.s.country] || ''} ${esc(rtPumpName(c))}<small>${t('rtDetour', { k: c.detourKm < 1 ? '<1' : c.detourKm.toFixed(1) })} · ${d > 0 ? '+' : ''}${d} km${c.age == null ? ' · ' + esc(t('rtUndated')) : ''}</small></span><b>${cTxtH(c.p.price, c.p.currency)}</b></button>`; }).join('') : `<p class="sub">${t('rtChangeNone')}</p>`}</div>`;
}
function rtStopSwap(k) {
  const R = rt.res, P = R && R.plan, i = rt.edit, c = rt.editList && rt.editList[k]; if (!P || i == null || !c) return;
  const rd = R.median != null ? R.median - c.eur : null;
  Object.assign(P.stops[i], c, { band: rtBand(c.age, c.unc), refDelta: rd, reason: rd != null && c.age != null && rd >= 0.02 ? 'cheap' : 'need' });
  rt.edit = null; P.adj = true; rtWalk(R, P); rtDraw(false); rtRenderOut();
}
// country price strip: the route cut by country (nearest loaded pump within 12 km, a sample every ~15 km), coloured by the median price near the route against the route median
function rtCtySegs(R) {
  if (R.ctyS) return R.ctyS;
  const pts = R.pts, cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hKm(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]));
  const sc = R.km / (cum[cum.length - 1] || 1), raw = []; let acc = 1e9, last = null;
  for (let i = 0; i < pts.length; i++) {
    if (i) acc += hKm(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    if (acc < 15 && i < pts.length - 1) continue; acc = 0;
    const la = pts[i][0], lo = pts[i][1], cx = 111.32 * Math.cos(la * Math.PI / 180); let best = 144, bc = null;
    for (const cc of R.countries) for (const x of (data[cc] || [])) { const dy = (x.lat - la) * 110.574; if (!x.lat || dy > 12 || dy < -12) continue; const d = dy * dy + ((x.lon - lo) * cx) ** 2; if (d < best) { best = d; bc = cc; } }
    bc = bc || last; if (!bc) continue; last = bc;
    if (!raw.length || raw[raw.length - 1].cc !== bc) raw.push({ cc: bc, from: cum[i] * sc });
  }
  raw.forEach((x, i) => { x.to = i < raw.length - 1 ? raw[i + 1].from : R.km; });
  const out = []; for (const x of raw) { if (x.to - x.from < 20 && out.length) out[out.length - 1].to = x.to; else out.push({ ...x }); }   // a sliver of a border is not a country
  return R.ctyS = out;
}
function rtCtyHtml(R, P) {
  if (P.status !== 'ok' || !R.cands || !R.median) return '';
  const segs = rtCtySegs(R); if (new Set(segs.map(x => x.cc)).size < 2) return '';
  const by = {}; for (const c of R.cands) { const r = rtRate(c.s.country); if (r && c.p.price) (by[c.s.country] ??= []).push(c.p.price * r); }
  const med = {}; for (const cc in by) if (by[cc].length >= 3) med[cc] = rtMedian(by[cc]);
  const col = cc => { const v = med[cc] / R.median; return v < 0.97 ? 'g' : v < 1.01 ? 'y' : v < 1.04 ? 'o' : 'r'; };
  const have = Object.keys(med).filter(cc => segs.some(x => x.cc === cc)); if (have.length < 2) return '';
  const cheap = have.reduce((a, b) => med[b] < med[a] ? b : a);
  const cap = have.map(cc => `${CNAMES[cc] || cc} ${rtPL(med[cc])}`).join(' · ') + '. ' + t('rtCtyCheap', { c: CNAMES[cheap] || cheap });
  return `<div class="rt-xc"><h4 class="rt-xh">${t('rtCtyH')}</h4><div class="rt-cty" role="img" aria-label="${esc(cap)}">${segs.map(x => `<div style="flex:${Math.max(1, Math.round(x.to - x.from))};background:${med[x.cc] ? `var(--b-${col(x.cc)})` : 'var(--line)'}"><span>${FLAGS[x.cc] || x.cc}${med[x.cc] ? ' ' + rtPL(med[x.cc]) : ''}</span></div>`).join('')}${P.stops.map((x, i) => `<i class="rt-cty-m" style="left:clamp(10px,${(x.along / R.km * 100).toFixed(1)}%,calc(100% - 10px))">${rtLet(i)}</i>`).join('')}</div><p class="rt-fresh">${esc(cap)}</p></div>`;
}
// weekday table: average daytime (07-20) price level per weekday from the same price_cycles.json as the departure hint; the planned fuel cost is moved by that level, stop by stop
function rtDayLvl(file, cc, fuel, wd) {
  const st = file && file.schema === 1 && file.series && file.series[cc] && file.series[cc][fuel], c = st && st.c;
  if (typeof c !== 'string' || c.length !== 504 || /[^A-Za-z0-9_-]/.test(c)) return null;
  let sum = 0, n = 0; for (let hr = 7; hr <= 20; hr++) { const x = rtCycCell(c, wd * 24 + hr); if (x.n >= RT_CYC_MIN_N) { sum += x.lvl; n++; } }
  return n >= 10 ? sum / n : null;
}
function rtDayHtml(R, P) {
  if (!rtCycData || P.status !== 'ok' || !P.nStops) return '';
  const fuel = R.fuel === 'DIESEL' ? 'diesel' : 'p95', w = [0, 0, 0, 0, 0, 0, 0], used = new Set(); let skipped = 0;
  for (const s of P.stops) {
    const lv = [0, 1, 2, 3, 4, 5, 6].map(d => rtDayLvl(rtCycData, s.s.country, fuel, d));
    if (lv.some(x => x == null)) { skipped++; continue; }
    used.add(s.s.country); lv.forEach((x, d) => { w[d] += s.cost.mid * x / 100; });
  }
  if (!used.size) return '';
  const avg = w.reduce((a, b) => a + b, 0) / 7, rel = w.map(x => x - avg), bi = rel.indexOf(Math.min(...rel)), wi = rel.indexOf(Math.max(...rel)), spread = rel[wi] - rel[bi];
  const day = (d, f) => new Date(2024, 0, 1 + d).toLocaleDateString(lang, { weekday: f });
  const note = skipped ? ' ' + t('rtDayNote', { c: [...used].map(c => CNAMES[c] || c).join(', ') }) : '';
  if (spread < 0.5) return `<div class="rt-xc"><h4 class="rt-xh">${t('rtDayH')}</h4><p class="rt-fresh">${t('rtDayFlat', { e: rtM(0.5) })}${esc(note)}</p></div>`;
  return `<div class="rt-xc"><h4 class="rt-xh">${t('rtDayH')}</h4><div class="rt-days">${rel.map((x, d) => `<span class="rt-day${d === bi ? ' best' : ''}"><b>${esc(day(d, 'short'))}</b>${x >= 0 ? '+' : '−'}${rtM(Math.abs(x))}</span>`).join('')}</div><p class="rt-fresh">${t('rtDayLine', { a: esc(day(bi, 'long')), b: esc(day(wi, 'long')), e: rtM(spread) })}${esc(note)}</p></div>`;
}
// day by day: cut the trip where the day's driving (plus ~10 min per fuel stop) reaches the limit chosen under Tank and settings
function rtNightHtml(R, P) {
  const H = rt.dayH; if (!H || P.status !== 'ok' || !P.segs || P.time.totalMin <= H * 60) return '';
  const pts = [[0, 0]]; let k = 0, m = 0; for (const x of P.segs) { k += x.km; m += x.min; pts.push([k, m]); }
  const drive = km => { for (let i = 1; i < pts.length; i++) if (km <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (b[0] > a[0] ? (km - a[0]) / (b[0] - a[0]) : 0); } return pts[pts.length - 1][1]; };
  const minAt = km => drive(km) + RT_STOP_MIN * P.stops.filter(x => x.along <= km).length;
  const cuts = []; let base = 0;
  for (let km = 1; km < R.km; km++) if (minAt(km) - base >= H * 60) { cuts.push(km); base = minAt(km); }
  while (cuts.length && minAt(R.km) - minAt(cuts[cuts.length - 1]) < 45) cuts.pop();   // a last day of under 45 min is part of the day before
  if (!cuts.length) return '';
  const near = km => { let b = null, bd = 25; for (const c of R.cands || []) { const d = Math.abs(c.along - km); if (d < bd && c.s.city) { bd = d; b = c; } } return b ? t('rtNightNear', { c: esc(b.s.city) }) + ' ' + (FLAGS[b.s.country] || '') : t('rtNightKmAt', { k: Math.round(km) }); };
  const ends = [...cuts, R.km], nm = km => km >= R.km ? esc((rt.toTxt || '').split(',')[0]) : near(km);
  let st = 0, from = esc((rt.fromTxt || '').split(',')[0]);
  const rows = ends.map((en, i) => {
    const fs = P.stops.filter(x => x.along > st && x.along <= en), fc = fs.reduce((a, x) => a + x.cost.mid, 0), to = nm(en);
    const row = `<li>${t('rtNightDay', { n: i + 1, a: from, b: to, k: Math.round(en - st), t: rtHm(minAt(en) - minAt(st)) })}${fs.length ? ' · ' + t('rtNightFuel', { c: rtM(fc) }) : ''}</li>`;
    st = en; from = to; return row;
  });
  return `<div class="rt-xc"><h4 class="rt-xh">${t('rtNightH')}</h4><ol class="rt-legs">${rows.join('')}</ol><p class="rt-fresh">${t('rtNightNote', { m: RT_STOP_MIN })}</p></div>`;
}
// ── Route: load on the car, fuel cards, other ways to plan ──
function rtLoad(k) {
  if (!(k in RT_LOADS)) return;
  rt.loads = rt.loads.includes(k) ? rt.loads.filter(x => x !== k) : [...rt.loads, k];
  if (rt.res && rt.res.cands) rtRank();
  renderRoute();
}
function rtLoadHtml() {
  const f = Math.round((rtLoadF() - 1) * 100);
  return `<label>${t('rtLoadH')}</label><div class="tchips">${Object.keys(RT_LOADS).map(k => `<button class="${rt.loads.includes(k) ? 'on' : ''}" aria-pressed="${rt.loads.includes(k)}" data-on-click="rtLoad('${k}')">${t('rtLoad_' + k)} +${Math.round(RT_LOADS[k] * 100)} %</button>`).join('')}</div>
    <p class="mc-hint">${t('rtLoadHint')}${f ? ' ' + t('rtLoadOn', { p: f }) : ''}</p>`;
}
// fuel cards: a discount per litre for a brand, in hundredths of the pump's own currency (25 = 25 öre or 25 cents); the plan uses the price after the discount
function rtDiscList() { return store.get(RT_DISC_KEY, []).filter(d => d && typeof d.b === 'string' && d.c > 0); }
function rtDisc(s) {
  const nm = ((s.brand || '') + ' ' + (s.name || '')).toLowerCase(); let best = 0;
  for (const d of rtDiscList()) if (nm.includes(d.b.toLowerCase()) && d.c > best) best = d.c;
  return best;
}
function rtDiscAdd() {
  const b = (document.getElementById('rt-disc-b')?.value || '').trim().slice(0, 40), c = parseFloat(String(document.getElementById('rt-disc-c')?.value || '').replace(',', '.'));
  if (!b || !(c > 0) || c > 99) return;
  store.set(RT_DISC_KEY, [...rtDiscList().filter(d => d.b.toLowerCase() !== b.toLowerCase()), { b, c }].slice(0, 12));
  if (rt.res && rt.res.cands) rtRank();
  renderRoute();
}
function rtDiscDel(i) { const l = rtDiscList(); l.splice(i, 1); store.set(RT_DISC_KEY, l); if (rt.res && rt.res.cands) rtRank(); renderRoute(); }
function rtDiscHtml() {
  const l = rtDiscList();
  return `<label>${t('rtDiscH')}</label>${l.length ? `<div class="tchips">${l.map((d, i) => `<button type="button" title="${esc(t('rtDiscDel'))}" aria-label="${esc(t('rtDiscDel'))}" data-on-click="rtDiscDel(${i})">${esc(d.b)} −${dec(String(d.c))} ✕</button>`).join('')}</div>` : ''}
    <div class="rt-field"><input id="rt-disc-b" autocomplete="off" maxlength="40" placeholder="${esc(t('rtDiscBrand'))}" aria-label="${esc(t('rtDiscBrand'))}"><input id="rt-disc-c" inputmode="decimal" autocomplete="off" maxlength="5" style="max-width:6em" placeholder="${esc(t('rtDiscAmt'))}" aria-label="${esc(t('rtDiscAmt'))}"><button type="button" data-on-click="rtDiscAdd()">${esc(t('rtDiscAdd'))}</button></div>
    <p class="mc-hint">${t('rtDiscHint')}</p>`;
}
// other ways to plan: the same candidates and tank, but a heavier price on a stop (fewest stops) or on a kilometre of detour (least detour)
function rtVariants(R) {
  if (R.vars) return R.vars;
  const a = R.planArgs; if (!a) return {};
  const ids = p => p.stops.map(x => x.id).join('|'), base = R.plan && !R.plan.adj ? R.plan : rtMakePlan(a), v = { cheap: base };
  const fewest = rtMakePlan({ ...a, stopEur: 15 }), near = rtMakePlan({ ...a, detourEur: 1.2 });
  if (fewest.status === 'ok' && ids(fewest) !== ids(base)) v.fewest = fewest;
  if (near.status === 'ok' && ids(near) !== ids(base) && (!v.fewest || ids(near) !== ids(v.fewest))) v.near = near;
  return R.vars = v;
}
function rtUseVar(k) {
  const R = rt.res, v = R && rtVariants(R); if (!v || !v[k]) return;
  R.plan = v[k]; R.varSel = k; rt.edit = null; rtDraw(false); rtRenderOut();
}
function rtVarHtml(R, P) {
  if (!R.planArgs || (P.status !== 'ok' && !R.vars)) return '';
  const v = rtVariants(R), ks = Object.keys(v); if (ks.length < 2) return P.nStops ? `<div class="rt-xc"><h4 class="rt-xh">${t('rtVarH')}</h4><p class="rt-fresh">${t('rtVarSame')}</p></div>` : '';
  const row = k => { const p = v[k], n = p.nStops, km = p.stops.reduce((a, x) => a + x.detourKm, 0), on = R.varSel === k;
    return `<div class="rt-var"><b>${t('rtVar_' + k)}</b><span>${[n ? t(n === 1 ? 'rtSumStops1' : 'rtSumStopsN', { n }) : t('rtSum0'), n ? rtRng(p.fuelCost.lo, p.fuelCost.hi) : '', t('rtVarKm', { k: km < 1 ? '<1' : Math.round(km * 10) / 10 }), rtHm(p.time.totalMin)].filter(Boolean).map(esc).join(' · ')}</span>${on ? `<em>${t('rtVarOn')}</em>` : `<button type="button" class="rt-lnk" data-on-click="rtUseVar('${k}')">${t('rtVarUse')}</button>`}</div>`; };
  return `<div class="rt-xc"><h4 class="rt-xh">${t('rtVarH')}</h4>${ks.map(row).join('')}</div>`;
}
// ── Route: station filters (brand and detour). Hidden pumps still count for the route's median price; they are only not offered. ──
const rtBrandList = v => String(v || '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean);
function rtFiltOk(st) {
  const nm = ((st.brand || '') + ' ' + (st.name || '')).toLowerCase(), only = rtBrandList(rt.filt.only), skip = rtBrandList(rt.filt.skip);
  return (!only.length || only.some(b => nm.includes(b))) && !skip.some(b => nm.includes(b));
}
function rtFilt(k, v) {
  rt.filt = { ...rt.filt, [k]: String(v || '').slice(0, 120) }; store.set('efp_rt_filt', rt.filt);
  if (rt.res && rt.res.cands) rtRank();
}
function rtFiltHtml() {
  return `<label>${t('rtFiltH')}</label>
    <div class="rt-field"><input autocomplete="off" maxlength="120" value="${esc(rt.filt.only)}" placeholder="${esc(t('rtFiltOnly'))}" aria-label="${esc(t('rtFiltOnly'))}" data-on-change="rtFilt('only',this.value)"></div>
    <div class="rt-field"><input autocomplete="off" maxlength="120" value="${esc(rt.filt.skip)}" placeholder="${esc(t('rtFiltSkip'))}" aria-label="${esc(t('rtFiltSkip'))}" data-on-change="rtFilt('skip',this.value)"></div>
    <label>${t('rtFiltDet')}</label><div class="tchips">${[0, 2, 4, 8].map(v => `<button class="${(rt.maxDet || 0) === v ? 'on' : ''}" data-k="maxDet" data-v="${v}" aria-pressed="${(rt.maxDet || 0) === v}" data-on-click="rtSet('maxDet',${v})">${v ? v + ' km' : t('rtFiltOff')}</button>`).join('')}</div>`;
}
// ── Route: terrain and weather. Climbs, temperature and wind change the fuel use; the planner gets the changed energy per segment. ──
// Elevation: Valhalla /height (OpenStreetMap routing server, one request). Weather: Open-Meteo (free for non-commercial use, already allowed by the CSP), one request for a handful of points, forecast for the hour you pass. All estimates; any failure = the plain model.
const RT_CLIMB_L_PER_M = 0.002, RT_DESC_BACK = 0.3;          // litres of petrol per metre climbed at 7 L/100 km (a 1.6 t car: m*g*h / (32 MJ/L * ~25 %)), 30 % of it comes back on the way down
const RT_HILL_BASE = 3;                                        // m of climb (and of descent) per km that a normal consumption figure already includes
const rtTerrCache = new Map();
function rtBearing(a, b) { const r = Math.PI / 180, y = Math.sin((b[1] - a[1]) * r) * Math.cos(b[0] * r), x = Math.cos(a[0] * r) * Math.sin(b[0] * r) - Math.sin(a[0] * r) * Math.cos(b[0] * r) * Math.cos((b[1] - a[1]) * r); return (Math.atan2(y, x) / r + 360) % 360; }
async function rtTerrLoad(R) {
  try {
    const pts = R.pts, cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hKm(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]));
    const tot = cum[cum.length - 1] || 1, sc = R.km / tot, at = km => { let i = 1; while (i < cum.length - 1 && cum[i] < km / sc) i++; return i; };
    const ne = Math.min(290, Math.max(2, Math.ceil(R.km / 10))), el = [];
    for (let k = 0; k <= ne; k++) { const i = at(k / ne * R.km); el.push({ km: k / ne * R.km, ll: pts[Math.min(i, pts.length - 1)] }); }
    const nw = Math.min(16, Math.max(1, Math.ceil(R.km / 120))), wx = [];
    for (let k = 0; k < nw; k++) { const km = (k + 0.5) / nw * R.km, i = at(km); wx.push({ km, ll: pts[i], br: rtBearing(pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]) }); }
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
    const hP = fetch(VALHALLA.replace(/route$/, 'height'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ range: false, shape: el.map(x => ({ lat: +x.ll[0].toFixed(5), lon: +x.ll[1].toFixed(5) })) }), signal: ctl.signal })
      .then(r => r.ok ? r.json() : null).then(j => j && Array.isArray(j.height) && j.height.length === el.length ? j.height : null).catch(() => null);
    // weather: ONE Open-Meteo request for all points still missing from the 10-minute cache (api.met.no is not in our CSP, so the old per-point calls were blocked on every route)
    const wKeys = wx.map(x => x.ll[0].toFixed(1) + ',' + x.ll[1].toFixed(1));
    const need = wx.map((x, i) => i).filter(i => { const hit = rtTerrCache.get(wKeys[i]); return !(hit && Date.now() - hit.t < 6e5); });
    const wP = need.length ? fetch(`https://api.open-meteo.com/v1/forecast?latitude=${need.map(i => wx[i].ll[0].toFixed(2)).join(',')}&longitude=${need.map(i => wx[i].ll[1].toFixed(2)).join(',')}&hourly=temperature_2m,wind_speed_10m,wind_direction_10m&wind_speed_unit=ms&forecast_days=3`, { signal: ctl.signal })
      .then(r => r.ok ? r.json() : null).then(j => { const a = Array.isArray(j) ? j : j ? [j] : [];
        need.forEach((i, k) => { const hh = a[k] && a[k].hourly; if (!hh || !Array.isArray(hh.time)) return;
          const ts = hh.time.map((tm, n) => ({ time: tm + 'Z', data: { instant: { details: { air_temperature: hh.temperature_2m[n], wind_speed: hh.wind_speed_10m[n], wind_from_direction: hh.wind_direction_10m[n] } } } }));   // same shape the code below reads (Open-Meteo style); Open-Meteo hourly times are GMT
          rtTerrCache.set(wKeys[i], { t: Date.now(), j: { properties: { timeseries: ts } } }); }); }).catch(() => null) : Promise.resolve();
    const [h] = await Promise.all([hP, wP]); clearTimeout(to);
    const ws = wKeys.map(k => (rtTerrCache.get(k) || {}).j || null);
    const eta = km => Date.now() + (R.min || 0) * 60000 * (km / R.km);
    const elev = h ? el.map((x, i) => ({ km: x.km, h: Number.isFinite(h[i]) ? h[i] : (i ? h[i - 1] : 0) })) : null;
    const wxo = wx.map((x, i) => { const ts = ws[i] && ws[i].properties && ws[i].properties.timeseries; if (!ts || !ts.length) return null; const want = eta(x.km); let b = ts[0];
      for (const e of ts) if (Math.abs(Date.parse(e.time) - want) < Math.abs(Date.parse(b.time) - want)) b = e;
      const d = b.data && b.data.instant && b.data.instant.details; if (!d || !Number.isFinite(d.air_temperature)) return null;
      return { km: x.km, T: d.air_temperature, ws: Number.isFinite(d.wind_speed) ? d.wind_speed : 0, wd: Number.isFinite(d.wind_from_direction) ? d.wind_from_direction : 0, br: x.br }; }).filter(Boolean);
    return elev || wxo.length ? { elev, wx: wxo, eff: null } : null;
  } catch (_) { return null; }
}
// segs = [{ km, min, f, ferry }] from rtSegs, changed in place; terr.eff gets the summary the card shows
function rtTerrApply(segs, terr) {
  const cold = T => 1 + 0.004 * Math.max(0, Math.min(25, 15 - T)), wx = terr.wx || [], el = terr.elev;
  const near = km => { let b = null; for (const w of wx) if (!b || Math.abs(w.km - km) < Math.abs(b.km - km)) b = w; return b; };
  let k0 = 0, before = 0, after = 0, asc = 0, desc = 0, gA = 0, gD = 0, tS = 0, tN = 0, hwS = 0, hwN = 0;
  for (const x of segs) {
    const k1 = k0 + x.km; before += x.km * x.f;
    if (!x.ferry) {
      let f = x.f; const mid = (k0 + k1) / 2, w = near(mid);
      if (w) {
        f *= cold(w.T); tS += w.T * x.km; tN += x.km;
        const v = x.min > 0 ? x.km / x.min * 60 : 100, u = Math.max(-40, Math.min(40, w.ws * 3.6 * Math.cos((w.wd - w.br) * Math.PI / 180)));   // headwind > 0 in km/h
        f += RT_AERO * (((v + u) * Math.abs(v + u)) - v * v) / (RT_V_REF * RT_V_REF); hwS += u * x.km; hwN += x.km;
      }
      if (el && x.km > 0) {
        let a = 0, d = 0;
        for (let i = 1; i < el.length; i++) { if (el[i].km <= k0 || el[i - 1].km >= k1) continue; const dh = el[i].h - el[i - 1].h; if (dh > 0) a += dh; else d -= dh; }
        gA += a; gD += d; a = Math.max(0, a - RT_HILL_BASE * x.km); d = Math.max(0, d - RT_HILL_BASE * x.km);   // the base consumption already contains ordinary hills
        asc += a; desc += d; f += (RT_CLIMB_L_PER_M * a - RT_CLIMB_L_PER_M * RT_DESC_BACK * d) * 100 / 7 / x.km;
      }
      x.f = Math.max(0.4, f);
    }
    after += x.km * x.f; k0 = k1;
  }
  terr.eff = { pct: before > 0 ? (after / before - 1) * 100 : 0, asc: gA, desc: gD, T: tN ? tS / tN : null, hw: hwN ? hwS / hwN : null };
}
function rtTerrOn(v) {
  rt.terrOn = v ? 1 : 0; const R = rt.res;
  if (R && R.cands && rt.terrOn && !R.terrTried) { R.terrTried = true; rtTerrLoad(R).then(t => { R.terr = t; if (rt.res === R) { rtRank(); renderRoute(); } }); }
  else if (R && R.cands) rtRank();
  renderRoute();
}
function rtTerrSetHtml() {
  return `<label>${t('rtTerrSet')}</label><div class="tchips">${[[1, t('rtTerrOnL')], [0, t('rtTerrOffL')]].map(([v, x]) => `<button class="${rt.terrOn === v ? 'on' : ''}" aria-pressed="${rt.terrOn === v}" data-on-click="rtTerrOn(${v})">${x}</button>`).join('')}</div><p class="mc-hint">${t('rtTerrHint')}</p>`;
}
function rtTerrHtml(R, P) {
  if (!rt.terrOn || P.status !== 'ok') return '';
  const e = R.terr && R.terr.eff; if (!e) return R.terrTried ? `<div class="rt-xc"><p class="rt-fresh">${t('rtTerrNone')}</p></div>` : '';
  const hw = e.hw == null ? '' : Math.abs(e.hw) < 4 ? t('rtTerrCalm') : t(e.hw > 0 ? 'rtTerrHead' : 'rtTerrTail', { k: Math.round(Math.abs(e.hw)) });
  const bits = [e.asc || e.desc ? t('rtTerrClimb', { a: Math.round(e.asc).toLocaleString(), d: Math.round(e.desc).toLocaleString() }) : '', e.T != null ? Math.round(e.T) + ' °C' : '', hw].filter(Boolean).join(' · ');
  return `<div class="rt-xc"><h4 class="rt-xh">${t('rtTerrH')}</h4><p class="rt-fresh">${t('rtTerrLine', { p: (e.pct >= 0 ? '+' : '−') + dec(Math.abs(e.pct).toFixed(1)) })} ${esc(bits)}</p></div>`;
}
function rtRenderOut() {
  const o = document.getElementById('rt-out'); if (!o || (rt.busy && !rt.res)) return;
  const R = rt.res;
  if (!R) { o.innerHTML = ''; return; }
  if (R.error) { o.innerHTML = `<p class="empty">${t('rtFail')}</p>`; return; }
  if (R.dataFail) { o.innerHTML = `<p class="empty">${t('rtDataFail', { c: esc(R.missing.map(c => CNAMES[c] || c).join(', ')) })}</p><button type="button" class="rt-go" data-on-click="rtGo()">${t('rtRetry')}</button>`; return; }
  const P = R.plan, I = R.o, eur = v => rtM(v);
  const sum = t('rtSummary', { d: Math.round(R.km), h: rtHm(P.time.driveMin), n: (R.nRows || 0).toLocaleString(), w: rt.w });
  const used = `<br>${t(R.fb ? 'rtUsedFb' : 'rtUsed', { r: t(R.via === 'valhalla' ? 'rtProvVal' : 'rtProvOsrm') })}${R.ferry ? ' ' + t('rtFerryNote') : ''}`;
  const clr = `<button class="upd-line" style="margin-left:6px" data-on-click="rtClear()">${ico('close', 'sm')} ${t('rtClear')}</button>`;
  const best = R.best ? t('rtBest', { s: eur(R.best.saving) }) : t('rtNoBest', { s: eur(RT_MIN_SAVE) });
  const notes = [used.slice(4), R.missing.length ? t('rtMissing', { c: R.missing.map(c => CNAMES[c] || c).join(', ') }) : '', R.nOut ? t('rtFiltNote', { n: R.nOut }) : '', R.stale.length ? t('rtStaleCty', { c: R.stale.map(c => CNAMES[c] || c).join(', ') }) : '', R.beyond ? t('rtBeyond', { n: R.beyond }) : '',
    R.segs ? '' : t('rtNoSegs'), I.withCar ? '' : t('rtNoCar', { c: trip.cons })].filter(Boolean).map(x => `<br>${x}`).join('');
  const fares = '<div id="rt-fares"></div>';
  if (!R.rows?.length) { o.innerHTML = rtPlanHtml(R, `<p class="rt-sum">${sum}${notes}${clr}</p><p class="empty">${t('rtNone', { w: rt.w })}</p>${fares}`); rtRenderFares(); return; }
  const fl = cmpKey === 'diesel' ? 'Diesel' : '95';
  let sep = false;
  o.innerHTML = rtPlanHtml(R, `<p class="rt-sum">${sum}<br><b>${fl}</b> · ${t('rtMedian', { p: rtPL(R.median) })}${notes}${clr}</p>
    <h3 class="rt-oh">${t('rtOther')}</h3><p class="rt-sum" style="margin-top:0">${best}</p>
    ${R.rows.map((r, i) => {
      const d = r.ref - r.eur, s = r.saving;
      const cmp = d >= 0.0005 ? t('rtCheaper', { d: rtPL(d) }) : t('rtSame');
      const net = s >= 0.1 ? t('rtNetSave', { s: eur(s) }) : s <= -0.1 ? t('rtNetCost', { s: eur(-s) }) : t('rtNetNone');
      const nm = rtDedupe(r.s.name || r.s.brand || '—');
      const head = r.tier > 0 && !sep ? (sep = true, `<p class="rt-sep">${t('rtBelow')}</p>`) : '';
      return `${head}<div class="rt-stop${r.tier ? ' weak' : ''}" data-on-click="rtFocus(${i})"><div class="rt-n dot" aria-hidden="true"></div>
        <div><div class="nm">${FLAGS[r.s.country] || ''} ${esc(nm)}</div>
          <div class="sub">${esc(r.s.city || '')} · ${t('rtAlong', { k: Math.round(r.along), n: Math.round(R.km) })} · ${t('rtDetour', { k: r.detourKm < 1 ? '<1' : r.detourKm.toFixed(1) })}<br>${esc(srcName(r.p.source || r.s.source || ''))}${r.p.source || r.s.source ? ' · ' : ''}${ageTxt(r.p.updated_at)}${r.why ? '<br>' + t(r.why) : ''}<br>${net}</div>
          <div class="acts"><button data-on-click="event.stopPropagation();doNav('${escId(r.s.id)}')">${ico('go', 'sm')} ${t('go')}</button><button data-on-click="event.stopPropagation();rtVia(${i})">${ico('route', 'sm')} ${t('rtVia')}</button></div></div>
        <div class="pr">${cTxtH(r.p.price, r.p.currency)}<small>${cmp}</small></div></div>`;
    }).join('')}${fares}`);
  rtRenderFares();
}
function rtDraw(fit) {
  const R = rt.res; if (!R || R.error) return;
  map.closePopup();
  if (rt.layer) map.removeLayer(rt.layer);
  const g = rt.layer = L.layerGroup().addTo(map);
  // own pane above the price tags (markerPane is 600): the line used to disappear under them
  const pane = map.getPane('rtpane') ? 'rtpane' : (map.createPane('rtpane').style.zIndex = 605, 'rtpane');
  (R.alts || []).forEach((a, i) => L.polyline(a.pts, { pane, color:'#7A8794', weight:4, opacity:.8, dashArray:'6 8' }).bindTooltip(t('rtAltName', { n: i + 2 }) + ' · ' + Math.round(a.km) + ' km').addTo(g));
  L.polyline(R.pts, { pane, color:'#fff', weight:9, opacity:.85, interactive:false }).addTo(g);   // casing
  L.polyline(R.pts, { pane, color:'#0B8F6E', weight:5, opacity:.95, interactive:false }).addTo(g);
  L.circleMarker(R.pts[0], { pane, radius:7, color:'#fff', weight:3, fillColor:'#0B8F6E', fillOpacity:1 }).addTo(g);
  L.circleMarker(R.pts[R.pts.length - 1], { pane, radius:7, color:'#fff', weight:3, fillColor:'#0F2037', fillOpacity:1 }).addTo(g);
  (R.rows || []).forEach((r, i) => L.marker([r.s.lat, r.s.lon], { icon:L.divIcon({ className:'', html:`<div class="rt-pin dot"></div>`, iconSize:[14, 14], iconAnchor:[7, 7] }), pane, zIndexOffset:700 })
    .on('click', () => rtFocus(i)).addTo(g));
  (R.plan?.stops || []).forEach((st, i) => L.marker([st.s.lat, st.s.lon], { icon:L.divIcon({ className:'', html:`<div class="rt-pin plan">${rtLet(i)}</div>`, iconSize:[26, 26], iconAnchor:[13, 13] }), pane, zIndexOffset:900 })
    .on('click', () => rtPlanFocus(i)).addTo(g));
  if (fit) { map.fitBounds(L.latLngBounds(R.pts), { paddingTopLeft:[20, 70], paddingBottomRight:[20, Math.round(innerHeight * 0.5)] }); setSheet('half'); }
}
function rtFocus(i) {
  const r = rt.res?.rows?.[i]; if (!r) return;
  map.setView([r.s.lat, r.s.lon], Math.max(map.getZoom(), 14));
  setTimeout(() => openStation(r.s), 400);
  setSheet('peek');
}
function rtPlanFocus(i) {
  const st = rt.res?.plan?.stops?.[i]; if (!st) return;
  map.setView([st.s.lat, st.s.lon], Math.max(map.getZoom(), 14));
  setTimeout(() => openStation(st.s), 400);
  setSheet('peek');
}
function rtPlanVia(i) {                 // one stop as a Google Maps waypoint; the whole plan goes out through the navigation block (rtNavHtml)
  const R = rt.res, st = R?.plan?.stops?.[i]; if (!st) return;
  const a = R.pts[0], b = R.pts[R.pts.length - 1];
  window.open(`https://www.google.com/maps/dir/?api=1&origin=${a[0]},${a[1]}&destination=${b[0]},${b[1]}&waypoints=${st.s.lat},${st.s.lon}&travelmode=driving`, '_blank', 'noopener');
}
function rtVia(i) {
  const R = rt.res, r = R?.rows?.[i]; if (!r) return;
  const a = R.pts[0], b = R.pts[R.pts.length - 1];
  window.open(`https://www.google.com/maps/dir/?api=1&origin=${a[0]},${a[1]}&destination=${b[0]},${b[1]}&waypoints=${r.s.lat},${r.s.lon}&travelmode=driving`, '_blank', 'noopener');
}
function rtClear() { rt.res = null; if (rt.layer) { map.removeLayer(rt.layer); rt.layer = null; } renderRoute(); }

// ════════════════════════════════════════════════════
// Legend
// ════════════════════════════════════════════════════
function renderLegend() {
  const el = document.getElementById('legend');
  if (!el) return;
  const body = colorBy === 'price'
    ? `<div class="lg-ramp">${['g', 'y', 'o', 'r'].map(b => `<i style="background:var(--b-${b});border-bottom-color:var(--bu-${b})"></i>`).join('')}</div>
       <div class="lg-ends"><span>${t('lgCheap')}</span><span>${t('lgDear')}</span></div>
       <div class="lg-un"><i></i>${t('lgUnverified')}</div>`
    : `<div class="lg-grades">${Object.entries(GRADE_COL).filter(([g]) => g !== 'L').map(([g,c]) => `<span><i style="background:${c}"></i>${g}</span>`).join('')}</div>`;
  el.innerHTML = `<div class="lg-top"><span class="lg-title">${t(colorBy === 'price' ? 'lgPrice' : 'lgSource')}</span>
    <span class="lg-btns"><button type="button" class="lg-mode" aria-label="${esc(t('lgToggle'))}" title="${esc(t('lgToggle'))}" data-on-click="toggleColorBy()">${ico('refresh')}</button><button type="button" class="lg-mode" aria-label="${esc(t('gradeInfo'))}" title="${esc(t('gradeInfo'))}" data-on-click="openTrust()">${ico('info')}</button></span></div>${body}`;
}
function toggleColorBy() {
  colorBy = colorBy === 'price' ? 'source' : 'price';
  renderLegend();
  applyFilters();
}

// ════════════════════════════════════════════════════
// Country comparison (median + middle 80 %, EUR) from meta.json stats_eur
// ════════════════════════════════════════════════════
function setCmpKey(k) {
  cmpKey = k;
  if (typeof rt !== 'undefined' && rt.res) rt.res = null;
  document.querySelectorAll('#p-compare .seg button, #route-fuel button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  if (activeTab === 'route') renderRoute(); else renderCompare();
}
function setCmpView(v) {
  cmpView = v;
  document.querySelectorAll('#cmp-views button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  if (v === 'trip') renderTrip(); else renderCompare();
}

// ── Trip calculator: border run + road trip, on each country's median price (EUR, from meta.json) ──
let trip = Object.assign({ cons:7, extra:30, km:600, from:'', to:'', via:[] }, store.get('efp_trip', {}));
const tripSave = () => store.set('efp_trip', trip);
function tripPrice(cc) { return metaCountries.find(c => c.country === cc)?.stats_eur?.[cmpKey]?.median ?? null; }
function tripList() { return metaCountries.filter(c => c.stats_eur?.[cmpKey]).map(c => c.country).sort((a, b) => (CNAMES[a] || a).localeCompare(CNAMES[b] || b)); }
function tripSet(k, v) { trip[k] = v; tripSave(); renderTrip(); }
function tripToggleVia(cc) { const i = trip.via.indexOf(cc); if (i >= 0) trip.via.splice(i, 1); else trip.via.push(cc); tripSave(); renderTrip(); }
function tripStep(d) { trip.cons = Math.min(20, Math.max(2, Math.round((trip.cons + d) * 2) / 2)); tripSave(); renderTrip(); }
function tripLive(k, v) { trip[k] = +v || 0; tripSave(); tripCalc(); }

// Land borders (plus the Öresund bridge) for the border-run default; AD/GB/UK both spellings are harmless
const LAND_BORDERS = { AD:['ES','FR'], AT:['CH','CZ','DE','HU','IT','LI','SI','SK'], BE:['DE','FR','LU','NL'], BA:['HR','ME','RS'], BG:['GR','MK','RO','RS','TR'], HR:['BA','HU','RS','SI','ME'], CZ:['AT','DE','PL','SK'], DK:['DE','SE'], EE:['LV'], FI:['NO','SE'], FR:['AD','BE','CH','DE','ES','IT','LU'], DE:['AT','BE','CH','CZ','DK','FR','LU','NL','PL'], GR:['BG','MK','TR'], HU:['AT','HR','RS','RO','SK','SI'], IE:['GB','UK'], GB:['IE'], UK:['IE'], IT:['AT','CH','FR','SI'], LV:['EE','LT'], LI:['AT','CH'], LT:['LV','PL'], LU:['BE','DE','FR'], ME:['BA','HR','RS','MK'], MK:['BG','GR','ME','RS'], NL:['BE','DE'], NO:['FI','SE'], PL:['CZ','DE','LT','SK'], PT:['ES'], RO:['BG','HU','RS'], RS:['BA','BG','HR','HU','ME','MK','RO'], SK:['AT','CZ','HU','PL'], SI:['AT','HR','HU','IT'], ES:['AD','FR','PT'], SE:['DK','FI','NO'], CH:['AT','DE','FR','IT','LI'], TR:['BG','GR'] };
function renderTrip() {
  const el = document.getElementById('cmp-body'); if (!el) return;
  const list = tripList();
  if (list.length < 2) { el.innerHTML = `<p class="empty">${t('cmpNoData')}</p>`; return; }
  if (!list.includes(trip.from)) trip.from = (centerCountry() && list.includes(centerCountry())) ? centerCountry() : (list.includes(myCountry) ? myCountry : list[0]);
  if (!list.includes(trip.to) || trip.to === trip.from) {
    const lb = LAND_BORDERS[trip.from] || [], nb0 = list.filter(c => lb.includes(c));   // real borders first: bounding boxes overlap for SE/LT, which a driver cannot cross
    const nb = nb0.length ? nb0 : list.filter(c => c !== trip.from && CB[c] && CB[trip.from] && CB[c].intersects(CB[trip.from]));
    const pool = nb.length ? nb : list.filter(c => c !== trip.from);
    trip.to = pool.sort((a, b) => (tripPrice(a) ?? 9) - (tripPrice(b) ?? 9))[0];
  }
  const opts = sel => list.map(c => `<option value="${c}"${c === sel ? ' selected' : ''}>${FLAGE[c] || ''} ${esc(CNAMES[c] || c)}</option>`).join('');
  el.innerHTML = `
    <div class="tcard">
      <label style="margin-top:0">${t('tripCons')}</label>
      <div class="tstep"><button data-on-click="tripStep(-0.5)">−</button><b>${trip.cons.toFixed(1)} ${t('tripLper')}</b><button data-on-click="tripStep(0.5)">+</button></div>
    </div>
    <div class="tcard">
      <h3>${ico('car')} ${t('tripBorder')}</h3>
      <label>${t('tripFrom')}</label><select data-on-change="tripSet('from',this.value)">${opts(trip.from)}</select>
      <label>${t('tripTo')}</label><select data-on-change="tripSet('to',this.value)">${opts(trip.to)}</select>
      <label id="t-extra-lbl"></label>
      <input type="range" min="0" max="250" step="5" value="${trip.extra}" data-on-input="tripLive('extra',this.value)">
      <div id="t-border"></div>
    </div>
    <div class="tcard">
      <h3>${ico('route')} ${t('tripRoad')}</h3>
      <label style="margin-top:0">${t('tripDist')}</label>
      <input type="number" inputmode="numeric" min="10" max="9999" value="${trip.km}" data-on-change="tripLive('km',this.value)">
      <label>${t('tripVia')}</label>
      <div class="tchips">${list.map(c => `<button class="${trip.via.includes(c) ? 'on' : ''}" data-on-click="tripToggleVia('${c}')">${FLAGS[c] || ''} ${c}</button>`).join('')}</div>
      <div id="t-road"></div>
    </div>
    <p class="cmp-note">${t('tripNote')}</p>`;
  tripCalc();
}
function tripCalc() {
  track('trip_calc');
  const L = tank, cons = trip.cons;
  const pf = tripPrice(trip.from), pt = tripPrice(trip.to);
  const lbl = document.getElementById('t-extra-lbl'); if (lbl) lbl.textContent = t('tripExtra', { k: trip.extra });
  const bEl = document.getElementById('t-border');
  if (bEl && pf != null && pt != null) {
    const drive = trip.extra * cons / 100 * pt;                // fuel burnt on the detour, bought over there
    const save = L * pf - (L * pt + drive);
    const brk = (L * (pf - pt)) / (pt * cons / 100);
    bEl.innerHTML = `<div class="tverdict ${save > 0 ? 'good' : 'bad'}">${t(save > 0 ? 'tripWorth' : 'tripNot', { s: money(Math.abs(save), 'EUR') })}
      <small>${FLAGS[trip.from] || ''} ${p3(pf.toFixed(3) + ' €')} → ${FLAGS[trip.to] || ''} ${p3(pt.toFixed(3) + ' €')} / L${brk > 0 ? ' · ' + t('tripBreak', { k: Math.round(brk), l: L }) : ''}</small></div>`;
  } else if (bEl) bEl.innerHTML = '';
  const rEl = document.getElementById('t-road'); if (!rEl) return;
  const via = trip.via.filter(c => tripPrice(c) != null);
  if (via.length < 2) { rEl.innerHTML = `<p class="cmp-note">${t('tripPick')}</p>`; return; }
  const need = trip.km * cons / 100, stops = Math.max(1, Math.ceil(need / L));
  const rows = via.map(c => ({ c, cost: need * tripPrice(c) })).sort((a, b) => a.cost - b.cost);
  const best = rows[0], worst = rows[rows.length - 1];
  rEl.innerHTML = `<p class="cmp-note" style="margin:8px 0">${t('tripNeed', { l: Math.round(need), n: stops, t: L })}</p>
    <div class="tverdict good">${t('tripBest', { c: (FLAGS[best.c] || '') + ' ' + (CNAMES[best.c] || best.c), s: money(worst.cost - best.cost, 'EUR'), w: (CNAMES[worst.c] || worst.c) })}</div>
    <label>${t('tripAll')}</label>
    ${rows.map((r, i) => `<div class="trow${i === 0 ? ' best' : ''}"><span>${FLAGS[r.c] || ''} ${esc(CNAMES[r.c] || r.c)}</span><span class="d">${i ? '+' + money(r.cost - best.cost, 'EUR') : ''}</span><span>${money(r.cost, 'EUR')}</span></div>`).join('')}`;
}
function renderCompare() {
  const el = document.getElementById('cmp-body');
  if (!el) return;
  if (cmpView === 'trip') { renderTrip(); return; }
  const rows = metaCountries.filter(c => c.stats_eur?.[cmpKey])
    .map(c => ({ cc:c.country, st:c.stats_eur[cmpKey] }))
    .sort((a,b) => a.st.median - b.st.median);
  if (!rows.length) { el.innerHTML = `<p class="empty">${t('cmpNoData')}</p>`; return; }

  const lo = rows[0], hi = rows[rows.length-1];
  const a0 = Math.floor(Math.min(...rows.map(r => r.st.p10)) * 10) / 10;
  const a1 = Math.ceil (Math.max(...rows.map(r => r.st.p90)) * 10) / 10;
  const pos = v => ((v - a0) / (a1 - a0) * 100).toFixed(2);
  const step = (a1 - a0) > 1.6 ? 0.5 : 0.25;
  const ticks = [];
  for (let v = Math.ceil(a0 / step) * step; v <= a1 + 1e-9; v += step) ticks.push(v);
  const spread = Math.round((hi.st.median / lo.st.median - 1) * 100);
  const nm = r => `${FLAGS[r.cc] || ''} ${CNAMES[r.cc] || r.cc}`;
  // each country in its own currency (or EUR under the switch), the other one small underneath; bars stay on the shared ECB-EUR axis
  const curOf = r => metaCountries.find(c => c.country === r.cc)?.currency || 'EUR';
  const pv = (r, v) => { const cur = curOf(r), q = rateOf(cur);
    if (cur === 'EUR' || !q) return { main: p3(`€${v.toFixed(3)}`), alt: '' };
    const loc = p3(`${(v * q).toFixed(3)} ${curLbl(cur)}`), e = p3(`€${cEur(v * q, cur).toFixed(3)}`);
    return curMode === 'eur' ? { main: e, alt: loc } : { main: loc, alt: e }; };
  const cls = r => (r.cc === fCountry ? ' sel' : '') + (r.cc === myCountry ? ' me' : '') + (r.st.n < 30 ? ' few' : '');

  el.innerHTML = `
    <div class="cmp-sum">
      <div class="cmp-stat"><div class="k">${t('cmpCheapest')}</div><div class="v" style="--sc:${RAMP_U[0]}">${pv(lo, lo.st.median).main}</div><div class="d">${nm(lo)}${pv(lo, lo.st.median).alt ? ' · ' + pv(lo, lo.st.median).alt : ''}</div></div>
      <div class="cmp-stat"><div class="k">${t('cmpPriciest')}</div><div class="v" style="--sc:${RAMP_U[4]}">${pv(hi, hi.st.median).main}</div><div class="d">${nm(hi)}${pv(hi, hi.st.median).alt ? ' · ' + pv(hi, hi.st.median).alt : ''} · ${t('cmpSpread', { p: spread })}</div></div>
    </div>
    <div class="cmp-key"><span><i class="kd"></i>${t('cmpMedian')}</span><span><i class="kr"></i>${t('cmpRange')}</span><span>€/L ${t('cmpAxisNote')}</span></div>
    <div class="cmp-axis"><span></span><div class="ax">${ticks.map(v => `<span style="left:${pos(v)}%">${v.toFixed(2).replace(/0$/,'')}</span>`).join('')}</div><span></span></div>
    ${rows.map((r, i) => {
      const col = RAMP_U[Math.min(4, Math.floor(i / rows.length * 5))];
      return `<div class="cmp-row${cls(r)}" role="button" tabindex="0" data-on-click="pickCountry('${r.cc}')" title="${esc(t('cmpStations', { n: r.st.n.toLocaleString() }))}">
        <div class="cmp-name">${nm(r)}</div>
        <div class="cmp-track">${ticks.map(v => `<span class="gl" style="left:${pos(v)}%"></span>`).join('')}
          <span class="rng" style="left:${pos(r.st.p10)}%;width:${(pos(r.st.p90) - pos(r.st.p10)).toFixed(2)}%"></span>
          <span class="dot" style="left:${pos(r.st.median)}%;background:${col}"></span></div>
        <div class="cmp-val">${pv(r, r.st.median).main}${pv(r, r.st.median).alt ? `<small>${pv(r, r.st.median).alt}</small>` : ''}</div></div>`;
    }).join('')}
    <p class="cmp-note">${t('cmpNote')}</p><p class="cmp-note fx-src"></p>`;
  fxSrcUpd();
}
function pickCountry(cc) {
  if (fCountry === cc) { setCountry(''); renderCompare(); return; }
  setCountry(cc);
  if (CB[cc]) map.fitBounds(CB[cc], { padding:[24,24] });
  renderCompare();
  autoClose();
}

// ════════════════════════════════════════════════════
// Price labels
// ════════════════════════════════════════════════════
function updPriceLbls() { map.getContainer().classList.toggle('hide-prices', map.getZoom() < PRICE_ZOOM); }
map.on('zoomend', updPriceLbls);

// ════════════════════════════════════════════════════
// Progress bar
// ════════════════════════════════════════════════════
function updProgress() {
  const tot = Object.keys(CB).length;
  const done = loaded.size;
  const pct  = tot > 0 ? Math.round((done / tot) * 100) : 0;
  const fill = document.getElementById('progress-fill');
  if (fill) fill.style.width = pct + '%';
  if (pct >= 100) setTimeout(() => { if (fill) fill.style.opacity = '0'; }, 600);
}

// ════════════════════════════════════════════════════
// Status
// ════════════════════════════════════════════════════
function updStatus() {
  const n   = Object.values(data).reduce((x, a) => x + a.length, 0);
  const act = loading.size;
  const badge = document.getElementById('badge');
  const z = map.getZoom();
  const cc = z >= 5 ? centerCountry() : null;
  const spin = act > 0 ? ' <i class="spin"></i>' : '';
  let html, cls = 'ok', retry = false;
  if (!cc) {
    // only the countries you have looked at are downloaded — say so, instead of presenting 29,008 as "Europe's" station count
    html = `<div class="pl-row1">${FLAGS.EU} Europe${spin}</div><div class="pl-row2"><span class="pl-sub">${metaTotal > n ? t('statsLoaded', { n: n.toLocaleString(), tot: metaTotal.toLocaleString() }) : t('statsStations', { n: n.toLocaleString() })}</span></div>`;
  } else if (!loaded.has(cc)) {
    const failed = failedCC.has(cc) && !loading.has(cc);      // used to say "Loading…" with a spinner forever after a failed download
    retry = failed;
    html = `<div class="pl-row1">${FLAGS[cc] || ''} ${esc(CNAMES[cc] || cc)}${failed ? '' : ' <i class="spin"></i>'}</div><div class="pl-row2"><span class="pl-sub">${failed ? ico('warn', 'sm') + ' ' + esc(t('loadFailShort')) : t('loadingEllipsis')}</span></div>`;
    cls = failed ? 'ok' : 'loading';
  } else {
    const st = cstat(cc);
    const bits = [st.p95 != null && `<span>95 <b>${cNum(st.p95, st.cur)}</b> ${cUn(st.cur)}</span>`, st.d != null && `<span>D <b>${cNum(st.d, st.cur)}</b> ${cUn(st.cur)}</span>`].filter(Boolean).join('');
    html = `<div class="pl-row1">${FLAGS[cc] || ''} ${esc(CNAMES[cc] || cc)}${spin}</div><div class="pl-row2">${bits || `<span class="pl-sub">${t('noPricesShort')}</span>`}</div>`;
  }
  badge.innerHTML = html; badge.className = cls;
  badge.onclick = retry ? retryFailed : () => goTab('compare');
  updCounts();
  updProgress();
}
map.on('moveend', updStatus);
let _vt = null;
map.on('moveend', () => {
  clearTimeout(_vt);
  _vt = setTimeout(() => { if (sortMode === 'view' && curPanel && curPanel.id === 'p-stations') rebuildList(); }, 350);
});

// ════════════════════════════════════════════════════
// PWA
// ════════════════════════════════════════════════════
Object.assign(I18N.en, { shareGone:'This shared station was not found. It may have closed or been removed.' });
Object.assign(I18N.sv, { shareGone:'Den delade stationen hittades inte. Den kan ha stängt eller tagits bort.' });
Object.assign(I18N.de, { shareGone:'Die geteilte Station wurde nicht gefunden. Sie ist möglicherweise geschlossen oder entfernt worden.' });
Object.assign(I18N.fr, { shareGone:'La station partagée est introuvable. Elle a peut-être fermé ou été retirée.' });
Object.assign(I18N.es, { shareGone:'No se encontró la estación compartida. Puede haber cerrado o haberse eliminado.' });
Object.assign(I18N.en, { brandUncertain:'This brand is often a few cents off in our checks against the official feed.' });
Object.assign(I18N.sv, { brandUncertain:'Det här varumärket avviker ofta några ören i våra kontroller mot den officiella källan.' });
Object.assign(I18N.de, { brandUncertain:'Diese Marke weicht in unseren Prüfungen gegen die amtliche Quelle oft um einige Cent ab.' });
Object.assign(I18N.fr, { brandUncertain:'Cette marque s’écarte souvent de quelques centimes dans nos contrôles par rapport à la source officielle.' });
Object.assign(I18N.es, { brandUncertain:'Esta marca se desvía a menudo unos céntimos en nuestras comprobaciones con la fuente oficial.' });
Object.assign(I18N.en, { chainPrice:"Many stations of this chain show exactly this price: probably the chain's list price. Your pump may differ." });
Object.assign(I18N.sv, { chainPrice:'Många stationer i den här kedjan visar exakt samma pris: troligen kedjans listpris. Din pump kan avvika.' });
Object.assign(I18N.de, { chainPrice:"Viele Stationen dieser Kette zeigen genau diesen Preis: wahrscheinlich der Listenpreis der Kette. Ihre Zapfsäule kann abweichen." });
Object.assign(I18N.fr, { chainPrice:"De nombreuses stations de cette enseigne affichent exactement ce prix : probablement le prix catalogue de l’enseigne. Votre pompe peut différer." });
Object.assign(I18N.es, { chainPrice:"Muchas estaciones de esta cadena muestran exactamente este precio: probablemente el precio de lista de la cadena. Tu surtidor puede diferir." });
Object.assign(I18N.en, { installMenu:'Open your browser menu and choose “Install app” or “Add to Home screen”.' });
Object.assign(I18N.sv, { installMenu:'Öppna webbläsarens meny och välj ”Installera app” eller ”Lägg till på hemskärmen”.' });
Object.assign(I18N.de, { installMenu:'Öffne das Browsermenü und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.' });
Object.assign(I18N.fr, { installMenu:'Ouvrez le menu du navigateur et choisissez « Installer l’appli » ou « Ajouter à l’écran d’accueil ».' });
Object.assign(I18N.es, { installMenu:'Abre el menú del navegador y elige «Instalar aplicación» o «Añadir a la pantalla de inicio».' });
let swReg = null;
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () =>
    navigator.serviceWorker.register('sw.js').then(r => { swReg = r; }).catch(e => console.warn('SW:', e))
  );
  // A home-screen app is resumed from memory, not reloaded, so it could keep an old layout for days. When it comes back to the
  // front: ask for a new service worker (at most every 30 min), and reload a page that has been in the background for 6 h or more.
  let hiddenAt = 0, lastUpd = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (swReg && Date.now() - lastUpd > 30 * 60e3) { lastUpd = Date.now(); swReg.update().catch(() => {}); }
    if (hiddenAt && Date.now() - hiddenAt > 6 * 3600e3 && !isTextField(document.activeElement)) location.reload();
  });
}
let _installEvt = null;
const IS_STANDALONE = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); _installEvt = e; showInstallRow(); });
function showInstallRow() { const r = document.getElementById('install-row'); if (r && !IS_STANDALONE) r.style.display = 'block'; }
async function installApp() {
  if (_installEvt) { _installEvt.prompt(); try { await _installEvt.userChoice; } catch (_) {} _installEvt = null; return; }
  toast(t(IS_IOS ? 'iosInstall' : 'installMenu'), 6500);   // no install event: iOS has its own steps, other browsers use their menu
}
window.addEventListener('appinstalled', () => { track('app_installed'); const r = document.getElementById('install-row'); if (r) r.style.display = 'none'; });
// Gentle install nudge: from the 2nd visit on, once per 3 weeks, never when already installed; dismissal is remembered.
(function installNudge() {
  if (IS_STANDALONE) return;
  let n = 0, last = 0;
  try { n = +localStorage.getItem('efp_visits') || 0; last = +localStorage.getItem('efp_nudge') || 0; localStorage.setItem('efp_visits', String(n + 1)); } catch (_) { return; }
  if (n < 1 || Date.now() - last < 21 * 864e5) return;
  setTimeout(() => {
    if (document.getElementById('install-nudge')) return;
    const ios = !_installEvt && /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (!_installEvt && !ios) return;
    const b = document.createElement('div'); b.id = 'install-nudge';
    b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2900;display:flex;gap:10px;align-items:center;background:var(--inv-bg);color:var(--inv-fg);border-radius:14px;padding:10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.28);font-size:14px';
    const close = () => { try { localStorage.setItem('efp_nudge', String(Date.now())); } catch (_) {} b.remove(); };
    const msg = document.createElement('span'); msg.style.flex = '1'; msg.textContent = ios ? t('iosInstall') : t('installApp2');
    b.appendChild(msg);
    if (!ios) { const go = document.createElement('button'); go.type = 'button'; go.className = 'btn-acc'; go.textContent = t('installApp2'); go.onclick = () => { installApp(); close(); }; msg.textContent = ''; b.appendChild(go); }
    const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', t('cancel')); x.style.cssText = 'background:none;border:0;color:inherit;font-size:18px;padding:6px 8px;cursor:pointer'; x.onclick = close;
    b.appendChild(x); document.body.appendChild(b);
  }, 8000);
})();

// ════════════════════════════════════════════════════
// Theme
// ════════════════════════════════════════════════════
function curTheme() { try { return localStorage.getItem('efp_theme') || 'auto'; } catch (_) { return 'auto'; } }
function applyTheme() {
  const v = curTheme();
  if (v === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v;
  document.querySelectorAll('.theme-btn[data-theme]').forEach(b => { const on = b.dataset.theme === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  document.querySelectorAll('meta[name=theme-color]').forEach(m => { m.content = curTheme() !== 'auto' ? (isDark() ? '#0E1A29' : '#E9EEF3') : (/dark/.test(m.media) ? '#0E1A29' : '#E9EEF3'); });
  applyBasemap();
}
function setTheme(v) { try { if (v === 'auto') localStorage.removeItem('efp_theme'); else localStorage.setItem('efp_theme', v); } catch (_) {} applyTheme(); }
(_darkMQ.addEventListener ? _darkMQ.addEventListener('change', applyTheme) : _darkMQ.addListener(applyTheme));

// ════════════════════════════════════════════════════
// iPhone Safari: keep the app exactly the visible height (address bar / toolbar / keyboard)
// ════════════════════════════════════════════════════
// 100dvh handles current iOS; this covers iOS < 15.4 and, above all, the on-screen keyboard, which iOS does not
// resize the layout for — the search sheet would sit behind it. visualViewport tells us the real visible height.
// Keyboard open ⇒ hide the tab bar (it rode on top of the keyboard and ate a third of the visible height on a 573 px screen).
// iOS 26 resizes the LAYOUT viewport instead of the visual one, so the visualViewport test below never fired there; focus on a
// text field is the signal that works everywhere. (Not for the desktop sidebar, where the tab strip is navigation.)
const isTextField = el => !!(el && el.matches && el.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]), textarea'));
function updKb() {
  const vv = window.visualViewport;
  const kb = !DESK.matches && (isTextField(document.activeElement) || (vv && window.innerHeight - vv.height > 140));
  document.body.classList.toggle('kb', !!kb);
}
document.addEventListener('focusin', updKb);
document.addEventListener('focusout', () => setTimeout(updKb, 80));

(function fitViewport() {
  const vv = window.visualViewport, root = document.documentElement;
  const dvh = window.CSS && CSS.supports && CSS.supports('height', '100dvh');
  if (!vv || (dvh && !IS_IOS)) return;
  const sync = () => {
    root.style.setProperty('--app-h', Math.round(vv.height) + 'px');
    const kb = window.innerHeight - vv.height > 140;           // keyboard open (iOS ≤ 25)
    updKb();
    if (!kb && window.scrollY) window.scrollTo(0, 0);            // iOS leaves the page shifted after the keyboard closes
    if (map) map.invalidateSize({ pan:false });
  };
  vv.addEventListener('resize', sync); vv.addEventListener('scroll', () => { if (window.scrollY || vv.offsetTop) window.scrollTo(0, 0); });
  window.addEventListener('orientationchange', () => setTimeout(sync, 250));
  sync();
})();

// ════════════════════════════════════════════════════
// Boot
// ════════════════════════════════════════════════════
(async () => {
  applyStaticI18n(); applyTheme(); curUi();
  typeSync();
  // desktop (list and map are already side by side) goes straight to the map; the start screen is for phones, where it hides nothing useful
  try { if (!DESK.matches && !localStorage.getItem('efp_start_seen') && !new URLSearchParams(location.search).get('s')) showStart(); } catch (_) { if (!DESK.matches) showStart(); }
  metaReady = fetchMeta();
  await Promise.race([metaReady, _sleep(2500)]);
  setFuel(null, fFuel, true); carInit();
  updStatus(); updPriceLbls(); renderLegend(); renderCompare(); updLabel();
  document.querySelectorAll('#p-stations .panel-scroll').forEach(initPTR);

  // The source-grade explainer opens from the legend, the grade chip on any station, or My car.

  if (DESK.matches) goTab('stations');
  DESK.addEventListener?.('change', e => { if (e.matches) goTab('stations'); else closePanel(); setTimeout(() => map.invalidateSize(), 50); });

  syncTankUi(); updFavCount(); fillNavPref();
  if (IS_IOS && !IS_STANDALONE) showInstallRow();
  // Home country: the region of the browser language (sv-SE → SE, de-AT → AT …); Sweden otherwise
  let home = 'SE';
  try {
    const rg = (navigator.language || '').split('-')[1];
    if (rg && CNAMES[rg.toUpperCase()]) home = rg.toUpperCase();
    else {   // plain "en"/"de": the device time zone is a good proxy for where the driver is
      const TZ = { Stockholm:'SE', Oslo:'NO', Copenhagen:'DK', Helsinki:'FI', Berlin:'DE', Paris:'FR', Madrid:'ES', Rome:'IT', Amsterdam:'NL', Brussels:'BE',
        Vienna:'AT', Zurich:'CH', Warsaw:'PL', Prague:'CZ', Lisbon:'PT', Athens:'GR', Dublin:'IE', London:'GB', Budapest:'HU', Bucharest:'RO', Sofia:'BG',
        Zagreb:'HR', Istanbul:'TR', Tallinn:'EE', Riga:'LV', Vilnius:'LT', Bratislava:'SK', Ljubljana:'SI', Belgrade:'RS', Luxembourg:'LU', Reykjavik:'IS', Malta:'MT' };
      const city = (Intl.DateTimeFormat().resolvedOptions().timeZone || '').split('/')[1];
      if (city && TZ[city]) home = TZ[city];
    }
  } catch (_) {}
  // Where the driver actually is: Cloudflare's same-origin /cdn-cgi/trace reports the visitor's country (404 off-Cloudflare, e.g. localhost → ignored)
  try {
    const loc = /^loc=([A-Z]{2})$/m.exec(await (await fetch('/cdn-cgi/trace', { signal: AbortSignal.timeout(800) })).text());
    if (loc && CNAMES[loc[1]]) home = loc[1];
  } catch (_) {}
  if (home !== 'SE' && CB[home] && !new URLSearchParams(location.search).get('s')) map.fitBounds(CB[home], { padding:[10,10] });
  loadCC(home);
  schedVP();

  try { if (new URLSearchParams(location.search).get('veh')) vehLoad(); } catch (_) {}   // car link: load the catalogue now, not on the first My car visit
  // Shared station link: ?s=<station id>
  try {
    const sid = new URLSearchParams(location.search).get('s');
    const scc = sid ? sid.slice(0, 2).toUpperCase() : '';
    if (sid && CNAMES[scc]) {
      await loadCC(scc);
      const st = findStation(sid);
      if (st && st.lat) { map.setView([st.lat, st.lon], 15); setTimeout(() => selectStation(sid), 900); }
      else toast(t('shareGone'), 6000);
    } else if (sid) toast(t('shareGone'), 6000);   // a link to a station that is gone or never existed: say so instead of showing an unexplained default map
  } catch (_) {}

  // Auto-trigger Near Me on mobile if geolocation was previously granted
  if (true && navigator.permissions) {
    try {
      const perm = await navigator.permissions.query({ name:'geolocation' });
      if (perm.state === 'granted' && shDecode(location.hash).st === 'none') goNearby();   // a plan link never triggers location
    } catch (_) {}
  }
  shOpen();
})();

// ACT-PURE-BEGIN  (no DOM, no globals: extracted and tested by tools/test_actions.js)
// Markup handlers (data-on-click="goTab('car')" and so on) are run by this small interpreter instead of the browser's inline-handler eval, so the page's
// Content-Security-Policy can drop 'unsafe-inline' for scripts. It understands only what the markup uses: calls of functions in the ACT allowlist,
// `;` sequences, if(...) / { } blocks, `return`, string/number/true/false/null literals, this / event / map, member reads, !, ===, !==, &&, ||.
// Anything else throws, so a handler that slipped in through injected markup cannot do more than call an allowlisted function.
function actCompile(src) {
  const T = []; let i = 0;
  for (let m; i < src.length;) {
    if (/\s/.test(src[i])) { i++; continue; }
    if ((m = /^[A-Za-z_$][\w$]*/.exec(src.slice(i)))) { T.push({ k: 'id', v: m[0] }); i += m[0].length; continue; }
    if ((m = /^-?\d+(\.\d+)?/.exec(src.slice(i)))) { T.push({ k: 'v', v: +m[0] }); i += m[0].length; continue; }
    if (src[i] === "'" || src[i] === '"') {
      const q = src[i++]; let s = '';
      while (i < src.length && src[i] !== q) { if (src[i] === '\\') i++; s += src[i++]; }
      if (src[i++] !== q) throw new Error('unterminated string');
      T.push({ k: 'v', v: s }); continue;
    }
    if ((m = /^(===|!==|&&|\|\||[(){};,.!])/.exec(src.slice(i)))) { T.push({ k: 'op', v: m[0] }); i += m[0].length; continue; }
    throw new Error('unexpected ' + src[i]);
  }
  let p = 0;
  const is = v => T[p] && T[p].k === 'op' && T[p].v === v, eat = v => { if (!is(v)) throw new Error('expected ' + v); p++; };
  const LIT = { true: true, false: false, null: null, undefined: undefined };
  const METHODS = new Set(['preventDefault', 'stopPropagation', 'select', 'zoomIn', 'zoomOut']);   // the only methods a handler may call on this / event / map
  function prim() {
    const t = T[p++]; if (!t) throw new Error('unexpected end');
    if (t.k === 'v') return () => t.v;
    if (t.k === 'op' && t.v === '(') { const e = expr(); eat(')'); return e; }
    if (t.k !== 'id') throw new Error('unexpected ' + t.v);
    if (Object.prototype.hasOwnProperty.call(LIT, t.v) && !is('.') && !is('(')) return () => LIT[t.v];
    const path = [t.v]; while (is('.')) { p++; path.push(T[p++].v); }
    let args = null;
    if (is('(')) { p++; args = []; if (!is(')')) { do args.push(expr()); while (is(',') && p++); } eat(')'); }
    const root = path[0], rest = path.slice(1);
    return c => {
      if (args && root !== 'this' && root !== 'event' && root !== 'map') {                     // a plain call: only allowlisted functions
        if (rest.length || !Object.prototype.hasOwnProperty.call(c.ACT, root)) throw new Error('not allowed: ' + path.join('.'));
        return c.ACT[root](...args.map(a => a(c)));
      }
      let o = root === 'this' ? c.el : root === 'event' ? c.ev : root === 'map' ? c.map : undefined;
      if (o === undefined) throw new Error('unknown name: ' + root);
      const last = args ? rest.length - 1 : rest.length;
      for (let k = 0; k < last; k++) o = o == null ? undefined : o[rest[k]];
      if (!args) return o;
      const name = rest[last]; if (!METHODS.has(name) || o == null) throw new Error('not allowed: ' + path.join('.'));
      return o[name](...args.map(a => a(c)));
    };
  }
  function unary() { if (is('!')) { p++; const e = unary(); return c => !e(c); } return prim(); }
  function eq() {
    let l = unary();
    while (is('===') || is('!==')) { const neg = T[p++].v === '!==', r = unary(), a = l; l = c => (a(c) === r(c)) !== neg; }
    return l;
  }
  function and() { let l = eq(); while (is('&&')) { p++; const r = eq(), a = l; l = c => a(c) && r(c); } return l; }
  function expr() { let l = and(); while (is('||')) { p++; const r = and(), a = l; l = c => a(c) || r(c); } return l; }
  function stmt() {
    if (is('{')) { p++; const b = prog('}'); eat('}'); return b; }
    if (T[p] && T[p].k === 'id' && T[p].v === 'if' && T[p + 1] && T[p + 1].v === '(') {
      p += 2; const cond = expr(); eat(')'); const body = stmt(); return c => { if (cond(c)) return body(c); };
    }
    if (T[p] && T[p].k === 'id' && T[p].v === 'return') { p++; const e = p < T.length && !is(';') && !is('}') ? expr() : () => undefined; return c => { c.ret = e(c); return c.ret; }; }
    return expr();
  }
  function prog(end) {
    const l = [];
    while (p < T.length && !is(end || ';;')) { if (is(';')) { p++; continue; } l.push(stmt()); }
    return c => { for (const s of l) { s(c); if (c.ret !== undefined) return; } };
  }
  const body = prog(null); if (p < T.length) throw new Error('unexpected ' + T[p].v);
  return body;
}
// Runs one handler text for an element: `return false` means preventDefault, like an inline handler. Returns true when the handler asked to stop bubbling.
function actRun(cache, src, el, ev, ACT, map) {
  let f = cache.get(src); if (!f) cache.set(src, f = actCompile(src));
  const c = { el, ev, ACT, map, ret: undefined };
  const sp = ev.stopPropagation; let stopped = false;
  c.ev = new Proxy(ev, { get: (t, k) => k === 'stopPropagation' ? () => { stopped = true; t.stopPropagation(); } : (typeof t[k] === 'function' ? t[k].bind(t) : t[k]) });
  f(c);
  if (c.ret === false) ev.preventDefault();
  return stopped;
}
// ACT-PURE-END

// ── Handlers that used to be assignments inside onclick/oninput attributes ──
function rtTxt(k, v) { rt[k + 'Txt'] = v; rt[k] = null; }
function rtViaTxt(i, v) { rt.vias[i].txt = v; rt.vias[i].ll = null; }
function rtOpen(k, v) { rt[k + 'Open'] = v; }
function rtWidth(w) { rt.w = w; rt.res = null; renderRoute(); }
function rtHideUnknown(v) { rt.hideUnknown = v; if (rt.res) rtRank(); }
function rtFaresOpen(v) { if (rt.faresOpen !== v) { rt.faresOpen = v; rtRenderFares(); } }
function litLabel(el) { el.nextElementSibling.textContent = el.value + ' L'; }

// ── Markup handlers: data-on-click="goTab('car')" etc. (see ACT-PURE above). Only the functions listed here can be called from markup. ──
const ACT = {
  carCur, carSet, cardSet, chgDcToggle, dcOpenCard, chgNavPost, chgOpen, chgToggle, chipTap, closeNav, closePanel, closeSearch, closeStart, closeStation, closeTrust, copyAddr,
  cycleSort, doNav, evFcSel, evReset, evSet, evSetMode, factoryReset, fbClick, fbSnooze, goNearby, goTab, installApp, kommunFind, litLabel, loadFac,
  loadMore, mcGo, nearGo, opSel, openSearch, openStation, openTrust, peekTap, pickCountry, pickNav, pollAns, pollSnooze, refreshData,
  resetAll, retryFailed, rtClear, rtEdit, rtFaresOpen, rtFocus, rtGo, rtDiscAdd, rtDiscDel, rtTerrOn, rtFilt, rtGoFares, rtGpx, rtLoad, rtUseVar, rtHideUnknown, rtLitres, rtNavCopy, rtOpen, rtOpenAsm,
  rtPickOnMap, rtPlanFocus, rtRecentUse, rtReset, rtSet, rtStopSwap, rtSwap, rtTxt, rtUseMe, rtVia, rtViaAdd, rtViaDel, rtViaTxt, rtViaUp, rtWidth,
  findStation, runSearch, selectStation, setAcNet, setCmpKey, setCmpView, setCountry, setCurMode, setFuel, setLang, setListMode, setNavPref, setSMode, setTheme,
  setWorthKey, shareStation, showFavs, spZone, startGo, startSearch, tankPick, tfReset, tfSet, tfUse, tmpAllow, tmpMode, tmpPosUpdate, tmpSetT,
  toggleColorBy, toggleFac, toggleFav, toggleMore, tripLive, tripSet, tripStep, tripToggleVia, typePick, vehBuild, vehPick, xlogAdd,
  xlogDel, xlogUse,
};
const _actCache = new Map();
function actDispatch(type, e) {
  for (let el = e.target instanceof Element ? e.target : null; el; el = el.parentElement) {
    const src = el.getAttribute('data-on-' + type);
    if (src == null) continue;
    try { if (actRun(_actCache, src, el, e, ACT, map)) break; } catch (err) { console.warn('handler: ' + err.message, src); }
  }
}
for (const t of ['click', 'input', 'change', 'keydown', 'submit']) document.addEventListener(t, e => actDispatch(t, e));
document.addEventListener('focusin', e => actDispatch('focus', e));
document.addEventListener('toggle', e => actDispatch('toggle', e), true);   // toggle does not bubble: catch it on the way down
