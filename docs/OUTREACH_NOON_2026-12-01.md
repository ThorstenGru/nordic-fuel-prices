# Outreach with the 12:00 hook (drafts, 2026-12-01) - OWNER sends, nothing has been sent

Tone: professional and polite. Facts only from docs/NOON_RULE_2026-11-06.md; cent figures only with source and date.
The feature is in web/index.html (station sheet, DE/AT) and goes live with the next deploy: **deploy first, then send.**

## 1. Facebook group post (OWNER posts; read each group's rules first, one post per group)
Groups to try (own account): DE/AT commuter, car and campervan groups; SE/DK "gränshandel" and Öresund commuter groups.

German:
> Seit April dürfen Tankstellen in Deutschland und Österreich ihre Preise nur noch einmal am Tag um 12:00 Uhr erhöhen, Senkungen sind jederzeit erlaubt. Laut ADAC (Mai 2026) lag der Sprung um 12 Uhr im Schnitt bei etwa 14,6 ct/l (E10). Ich habe eine kostenlose Karte ohne Konto und ohne Werbung gebaut, die bei jeder Tankstelle zeigt, wie lange es bis zur nächsten möglichen Erhöhung dauert: https://eurofuelprices.com
> Rückmeldungen zu falschen oder fehlenden Preisen sind sehr willkommen.

Swedish:
> I Tyskland och Österrike får bensinpriserna bara höjas en gång per dag, klockan 12.00 (sänkningar när som helst). Enligt ADAC (maj 2026) var hoppet vid 12 i snitt cirka 14,6 cent per liter för E10. Jag har byggt en gratis karta utan konto och reklam som visar hur lång tid det är kvar till nästa möjliga höjning: https://eurofuelprices.com

## 2. Journalists / motoring desks (OWNER sends from his own address)
> Subject: Tanken vor 12 Uhr: Karte zeigt den Countdown bis zur nächsten möglichen Preiserhöhung
>
> Guten Tag <Name>,
>
> seit dem 1. April 2026 dürfen Tankstellen in Deutschland ihre Preise nur einmal täglich um 12:00 Uhr erhöhen (KPAnG, BGBl. 2026 I Nr. 82); in Österreich gilt die Regel seit Jahren. EuroFuelPrices (kostenlos, ohne Konto, ohne Werbung) zeigt bei jeder Station in DE/AT, wie lange es bis zum nächsten möglichen Anstieg dauert, dazu die Preise von über 120.000 Stationen in 40+ Ländern mit Angabe der Datenquelle.
>
> Die Europa-Übersicht mit offenen Daten (JSON/CSV) finden Sie unter https://eurofuelprices.com/europe/ . Gern erkläre ich die Methode.
>
> Freundliche Grüße
> Thorsten Grund

## 3. Page post
The automatic Page already has the tip: `noon-rule` in `tools/fb_daily.py` FEATURES (Wed/Thu/Sun tip slot, rotates with the others, no link, ends with a question). No manual post needed; to post it now run the workflow with `force=feature` (OWNER decision).

## Cautions
- Say "usually cheaper", never a guarantee; the rule can change (abolition debated, evaluation ~April 2027).
- ADAC figure: attribute (ADAC, May 2026, over 14,000 stations); it is not our own measurement.
- Facebook honest limit: the Page has 1 follower, so group posts by the owner are what carries reach.
