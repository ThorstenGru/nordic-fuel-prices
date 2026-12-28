# Bestandsaufnahme Preisregeln 2027 (Phase 0)

Stand: 28.12.2026, Commit `41febeb7575`, Live-Daten von 17:15 UTC. Es wurde kein Code geändert.
Grundlage: `SPEC-Preisregeln-2027.md`, `price-events-2027.json`, `cap_import.py`, `test_cap_import.py`, `mtsk-cap-sample.csv`.

## 1. Fundstellen

| Punkt | Befund | Fundstelle |
|---|---|---|
| DE-Import | ANWB als Basis (14.851 Stationen), Tankerkönig ersetzt Treffer im Umkreis von 150 m. Modus `test`: 5 Suchkreise je Lauf, mind. 62 s Abstand | `src/scrapers/germany.py`, Repo-Variable `TANKERKOENIG_MODE=test` |
| Intervall | DE frühestens nach 27 min neu (30 × 0,9). Läufe starten zuletzt etwa alle 19 min | `src/main.py:305`, `.github/workflows/scrape.yml` |
| Cache | Tankerkönig-Werte werden 8 h (Stadt) oder 12 h (Land) weitergetragen | `germany.py`, `TK_TTL_H` |
| Fehlerverhalten | Bei Fehler oder starkem Schwund bleibt die letzte gute Datei, Status `stale` | `src/main.py`, `_run_one` |
| Plausibilität, Grenzen | Hart: 0,40 bis 4,50 € (verworfen). Weich: 0,80 bis 3,40 € (markiert) | `src/main.py:54`, `src/plausibility.py:36` |
| Plausibilität, Änderung je Lauf | Gibt es nicht. Verglichen wird mit dem Median **desselben** Laufs (0,6 bis 1,6) und mit Nachbarn | `src/plausibility.py:41`, `:225` |
| Mediansprung | Über 3 % je Lauf wird nur gemeldet, nichts verworfen | `src/data_checks.py:88`, `src/main.py:424` |
| Regulierte Höchstpreise | `basis: regulated_max`, füllt nur Lücken und zählt nie im Ranking. Aktiv u. a. für BE, LU, ME, MK, XK, AL, IL | `src/merge_engine.py:487`, `src/scrapers/montenegro.py:119` |
| HR, SI | Stationspreise aus amtlichen Portalen, kein eigener Deckelwert | `croatia.py`, `slovenia.py` |
| `p95` für DE | Gemischt: je Station der günstigste Wert aus E5, E10 und "95" (ANWB nennt die Sorte nicht) | `src/main.py:155` |
| Autobahn-Kennzeichen | Nicht vorhanden. Nur eine Wortliste, die Ausreißer milder einstuft | `src/plausibility.py:217` |
| 12-Uhr-Regel | DE ohne Enddatum; Texte in 7 Sprachen, DE und AT stehen gemeinsam im Satz | `web/app.js:9119`, `:9233`, `:6159`, Texte ab `:430`, `:799` |
| 12-Uhr-Regel, Facebook | Tipp "fill up before 12:00" für DE und AT in der Rotation | `tools/fb_daily.py:123` |
| Tankrabatt, `rebate` | Keine Texte gefunden | – |
| Feste Spritsteuer DE | Keine gefunden (nur USt. 19 % für Strom) | `web/app.js:8001` |
| Diagramm `/de/` | SVG aus dem EU Oil Bulletin, wöchentlich, 2 Jahre. Keine Ereignismarker | `src/seo_pages.py:473` |
| Zeitzonen | Daten in UTC. Seiten nutzen `Europe/Paris` (gleich Berlin). 12-Uhr-Uhr nutzt Berlin, ihr Datumsvergleich aber UTC | `seo_pages.py:87`, `web/app.js:9242` |
| Sprachen | App: en, sv, de, fr, es, it, nl, Schlüssel flach (`rtNoonHint`). Länderseiten: eigene Texte | `web/app.js`, `src/seo_text.py` |
| Seiten | `/de/` und Orte: `seo_pages.py`. `/europe/`, Vergleiche, `/open-data/`: `europe_index.py`. Widget: `web/widget.html` liest `meta.json` | – |
| Preisübersicht | Ländervergleich mit Median je Land | `web/app.js:10740` |

## 2. Abweichungen zwischen Code und Spec

| Nr. | Spec | Tatsächlich | Folge |
|---|---|---|---|
| 1 | 4.1: Filter verwirft Sprünge von 20 bis 30 ct | Es gibt keinen solchen Filter; ein Sprung im ganzen Land verschiebt den Median mit | Lockerung unnötig. Stattdessen Test mit +30 ct |
| 2 | nicht erwähnt | Tankerkönig-Werte bleiben bis 8 bzw. 12 h im Bestand, gelten als "geprüft" und dürfen "günstigste" sein (`app.js:5371`, `:6810`) | **Größtes Risiko am 01.01.:** alte Preise mit Rabatt gewinnen bis mittags. Werte vor einem Stichtag müssen verfallen |
| 3 | 6.2: Vergleich nur mit Preis unter 60 min | ANWB hat keine Zeit. Von 6.305 MTS-K-Stationen sind 1.025 jünger als 60 min, Median 199 min | Höchstens rund 7 % der Stationen prüfbar |
| 4 | 6.2: zwei Abrufe nacheinander | Ein Kreis wird erst nach Stunden erneut gelesen | Mit dem freien Zugang praktisch nicht erfüllbar |
| 5 | 6.2: E5 mit E5, E10 mit E10 | Getrennt nur bei 6.007 Stationen (rund 40 %) | Übrige Stationen: kein Benzinvergleich |
| 6 | 6.2: geschlossene Stationen nicht markieren | Öffnungsstatus wird nicht eingelesen | Feld ergänzen |
| 7 | 5.1, 5.2: Tabelle, YAML | Keine Datenbank, kein YAML; statische JSON-Dateien. Jeder Deploy ersetzt `gh-pages` ganz | JSON-Datei plus Wiederherstellungsschritt in `scrape.yml`, sonst geht der Verlauf verloren |
| 8 | 5.3: feste Abrufzeiten (alle 10 min, 11:45, 12:05) | GitHub Actions garantiert keine Uhrzeit | Unkritisch: `gueltig_ab` kommt mit, die Umschaltung läuft im Browser |
| 9 | 4.4: 12-Uhr-Regel ausblenden | `until` allein reicht nicht: Datumsvergleich in UTC schaltet um 01:00 statt 00:00 ab, und der Text für AT nennt weiter Deutschland | Berliner Datum nutzen, eigener Text für AT |
| 10 | 4.4: alte Muster nicht nutzen | "Oft am günstigsten" (`app.js:7474`) nutzt den gelernten Preiszyklus aus 2026. Die Route zeigt ihn für DE nicht, solange DE in `RT_NOON` steht (auch mit Enddatum) | DE-Reihe in `price_cycles.json` zum 01.01. neu beginnen |
| 11 | 12.4: Deckel in PL, CZ, RS abschalten | Für diese Länder gibt es keinen Deckel im Code | Kein Code nötig; nur `about.html:110` nennt PL und CZ als gedeckelt |
| 12 | 4.3: Texte in PL und DA | Die App hat beide Sprachen nicht (nur die Länderseiten) | PL und DA nur auf den Seiten |
| 13 | 3: Quellennote widersprüchlich | Bestätigt: `about.html:95` führt DE in der Gruppe A, Daten und `/europe/` zeigen C | Klarstellen: Meldepflicht A, unsere Daten C |
| 14 | 3: Median 1,809 gegen 1,879 € | Zeitversatz: 1,809 € ist der Wert vom 27.12., 1,879 € der vom 28.12. Jetzt zeigen beide 1,879 € | Kein Fehler gefunden |
| 15 | 3: `p95` ohne Sortenangabe | Bestätigt, auch in `national-averages.json` | Feld unverändert lassen, Deckel getrennt führen |
| 16 | 10: Tests mit pytest | Projekt nutzt `unittest` | Tests übertragen |

## 3. Mitgelieferte Dateien

- `test_cap_import.py`: 21 von 21 Fällen bestanden (mit einem kleinen Ersatz für pytest, das hier nicht installiert ist).
- `mtsk-cap-sample.csv`: 220 Bytes, UTF-8 mit BOM, CRLF, wie beschrieben.
- `price-events-2027.json`: 43 Einträge, Anzahl sowie Land und Datum passen zur Tabelle in 12.2, alle `id` eindeutig.

Lücken in `cap_import.py`:

1. Autobahnwerte haben keine Grenzen: 0,01 € oder 9,99 € ergeben nur eine Warnung.
2. Die Regel "Tagesänderung über 25 ct braucht Freigabe" (5.3) fehlt.
3. `FIRST_VALID` steht fest im Code statt in der Konfiguration.

Lücken in `price-events-2027.json`:

1. ES 01.01. ist `confirmed`, die Notiz sagt aber "Kongress muss noch bestätigen".
2. RO Diesel: der Betrag +0,339 steht nur in der Notiz.
3. Das Ende der 12-Uhr-Regel ist kein eigener Eintrag `rule_end`.
4. 28 von 43 Einträgen haben nur eine Quelle.

## 4. Neue Anforderung: Vorschau 3 Wochen

Entscheidung vom 28.12.2026: In der Preisübersicht erscheint bei Änderungen in den nächsten 21 Tagen "bis etwa X €".

- X = heutiger Median + Steuerbetrag, umgerechnet zum EZB-Kurs, bei voller Weitergabe.
- Nur `confirmed`; `auto_unless_extended` mit "falls nicht verlängert"; `pending` nie öffentlich.
- `null` = "Betrag unbekannt". Bei Senkungen "ab etwa X €".
- Ohne Median (zum Beispiel NO) nur der Steuerbetrag.
- DE ab 06.01.: Start des Deckels ohne Zahl, bis der amtliche Wert da ist.
- Die Formulierung muss die Bedingung nennen, weil 12.1 Preisprognosen ausschließt.
- Verschoben von Phase 4b in Phase 1.

## 5. Nicht geprüft

- Mobilithek-Angebot, Lizenztext und Gesetzestexte wurden nicht erneut abgerufen.
- Kein Test auf einem echten Gerät und kein simulierter Preissprung.
- Beträge und Quellen der Ereignisse wurden nicht amtlich nachgeprüft.
