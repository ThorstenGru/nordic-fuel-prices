# Belgian price alert: plan (2026-12-21)

Status 2026-12-21 (later): **owner chose the personal bot directly (phase 2). Code, tests, workflows and privacy text are written and tested but NOT deployed** (needs the owner steps in docs/OPERATIONS.md section 5b: BotFather bot, secrets, `wrangler deploy`, one-time setup workflow). Built: `worker/route/tg.mjs`, `tools/tg_alerts.py`, `.github/workflows/tg-alerts.yml` + `tg-setup.yml`, `subs` table in `worker/route/schema.sql`, tests `src/tests/test_tg_alerts.py` + `tools/test_tg_worker.mjs`. Differences from the text below: location rounded to 0.02 deg (about 2 km, not 0.05); no Cloudflare API token in GitHub (job uses `/api/tg/subs` and `/api/tg/done` with a shared secret); fixed 3 ct drop and 1 message a day; Belgium only (box check); languages nl/fr/en. **Data guard found while testing:** live BE diesel runs from 1.54 to 2.67 around a median of 2.02, so the raw minimum is often an outlier; the job ignores prices below 85 % of the national median (still only a heuristic, BE is grade C). Original status: plan only. Trigger: first user feedback 2026-12-10 in the Facebook group STOP DE HOGE BRANDSTOFPRIJZEN (BE, Flemish). Four of four commenters want "prijsalarm België" plus "goedkoopste tankstation in de buurt"; none wants the country comparison. The in-app poll agrees: "Price alerts" is the most chosen "build next" answer (3 of 6 votes).

## What already exists (checked 2026-12-21)
- Cheapest nearby: Near Me, cheapest in view, favourites. BE has about 3,200 stations (live `be.json`), source ANWB, **grade C, 0 % of prices have a timestamp**.
- Roadmap decision 2026-11-11 (docs/ROADMAP.md): alerts phase 1 = Telegram channel per country, no personal data, no server; phase 2 = personal/web push. Not built.
- Infrastructure that can carry it for free: GitHub Actions (all jobs), Cloudflare Worker `efp-route` with D1 `efp-poll` (routes `/api/*`), `tools/fb_daily.py` + `docs/facebook/medians.csv` (country medians per day, already computed).
- BE median history (26 points, 18 Nov to 20 Dec): diesel 2.33 to 2.03, petrol 95 1.82 to 1.69. Daily change is 0 on most days and up to 6 to 10 ct on others, so a 3 ct rule would fire roughly once or twice a week.

## Honesty constraints (apply to every message)
- No timestamps in the BE feed: say "reported", never "now" or "live". Wording: "volgens onze bron (ANWB), indicatief".
- Owner rule: grade D never alerts. Grade C (BE) needs an owner decision, see D2.
- Skip a run when the scrape status is not `ok`/fresh, when fewer than 300 priced stations, and exclude prices flagged `plausible:false`. (BE diesel min today is 1.359, an obvious outlier; the plausibility flag must filter it before any "cheapest" claim.)
- Free only, everything on GitHub Actions, no personal data in phase 1.

## Phase 1: Telegram channel "EuroFuelPrices België" (about 1 day, no personal data)
Idea: one public channel; users who tap "Subscribe" are the "alert". Message when the national median of diesel or petrol 95 moves by 3 ct or more since the last message (max 1 message per fuel per day).
Example (nl): `Diesel in België: mediaan 2,03 (-4 ct sinds 17 dec). Prijzen indicatief, bron ANWB, niet per pomp getijdstempeld.`
Build:
1. `tools/alerts.py`: `decide(prev, now, threshold)` (pure, unit-tested in `src/tests/`), reads the published `be.json`, computes medians the same way as `fb_daily` (reuse, same MIN_N), keeps `docs/alerts/state.json`.
2. `.github/workflows/alerts.yml`: cron every 2 h after the scrape, commit state with `[skip ci]`, send with the Bot API (curl). Secrets: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_BE`.
3. App: for BE visitors one line in the Prices sheet "Prijsalarm: volg ons kanaal" (nl/fr/en strings in `web/app.js`), no new dependency. `privacy.html`: one sentence that the link leaves the site (we store nothing).
4. Reply in the BE Facebook group once live (as the Page, Dutch, one sentence + link).
Tests: unit tests for threshold, no repeat, stale/low-N skip, outlier ignored; a dry-run mode (`--dry-run`) that prints instead of sending.
Owner-only steps (I cannot do these): create the bot with @BotFather, create the channel, add the bot as admin, then `gh secret set` the two secrets (never paste tokens in chat).

## Phase 2: personal alerts, "goedkoopste in de buurt" (2 to 4 days, personal data)
Telegram bot: user sends location, fuel and threshold ("tell me when a station within 5 km is below X" or "median drops 3 ct").
- Worker route `/api/tg` (webhook) in `worker/route`, new D1 table `subs(chat_id, lat2, lon2, fuel, threshold, created)`; location rounded to 0.05 deg (about 5 km), no name, no username stored. Commands `/stop` and `/delete` delete the row at once; 90 days without interaction auto-deletes.
- Alert job in GitHub Actions asks the Worker for due subscriptions via an endpoint protected by a shared secret (so no Cloudflare API token in GitHub), computes cheapest within radius from the published JSON, sends via the Bot API.
- Needs: privacy page update (what, why, retention, how to delete), Worker deploy (the Worker is not deployed per audit 2026-12-01; verify), rate limits per chat.
- Only start after phase 1 shows people subscribe (target: 50 subscribers in 3 weeks, else park).

## Parallel option (independent, about 1 day): on-device price watch
Save area and fuel; on the next visit a banner "6 ct cheaper than last time". Zero server, zero personal data, but not a real alert.

## Decisions for the owner
- D1 Channel first (recommended) or straight to the personal bot.
- D2 Grade C allowed for alerts with the "indicatief, bron ANWB" wording? (roadmap said A/B only).
- D3 Languages: Dutch first; a French channel later only if Walloon users appear.
- D4 Channel name and handle (must not contain the employer, personal e-mail or the private profile).

## Risks
- ANWB single point of failure and no timestamps: an alert may announce a change that happened days ago. Mitigation: wording, 3 ct threshold, daily cap.
- Telegram is an extra platform; reach in BE is smaller than WhatsApp/Facebook. Cheap to try, cheap to drop.
- Phase 2 makes us a data controller: keep minimal, delete on request, no profiling.
