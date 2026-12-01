# Sweden push on Facebook — plan and ready posts (2026-12-01)

Rules that stay: free only (no boosts, no ads), posts only from the Page "Euro Fuel Prices", Swedish prices are source grade D, so every number is called an estimate.

## Why the Page does not reach Sweden yet
- Page has ~1 follower; every post so far is English, so Swedish readers get no Swedish text and no reach.
- Facebook's API cannot post into groups. Groups (where Swedes actually are) need a person.

## Plan (all free)
1. **Swedish track on the Page (build, ~1 h):** add a `sv` text set to `tools/fb_daily.py` (asks, ranking, border pair, local-ask) and post Swedish on Wed + Sat + a new Sun slot, 16:00 UTC. Comment bot already answers in Swedish.
2. **Group seeding by the owner (manual, 20 min/week):** one honest post per group, after reading its rules. Candidates to search for: "Bensinpriser Sverige", "Pendlare Skåne", "Öresundspendlare", "Husbil och husvagn Sverige", "Norgehandel / Gränshandel", "Sparsam bilist", regional "Du bor i ..."-groups. Never the same text twice, never more than 1 group per day.
3. **Hooks that travel:** Sweden vs Denmark / Germany / Norway border pairs (Öresund and Svinesund commuters), "billigaste orter" ranking (`/se/billigaste-orter/`), "skriv din ort så svarar vi".
4. **Measure:** `facebook-insights.yml` (Mon) shows followers and interactions per format; double down on what works after 2 weeks.

## What I will NOT do
- Paid boosts or ads (everything-free rule).
- Daily spam to many groups or fake accounts/engagement: Facebook restricts the Page (and the owner's profile) for that, which would kill the channel. "Aggressive" = high frequency of useful posts, not volume of identical ones.

## Ready Swedish posts (numbers from live data 2026-12-01; SE grade D = estimate)
Data: SE Bensin 95 median €1.61/l (780 stationer), diesel €1.90/l (1 929); DK €1.79 / €2.03; DE €1.79 / €2.04; NO €2.17 / €2.40.

**A. Ranking (Mon-type)**
> Bensin 95 i Norden idag (medianpris, svensk data är en uppskattning): Sverige ca 1,61 €/l, Danmark 1,79 €, Norge 2,17 €. Var tankar du? Skriv din ort så svarar vi med de billigaste mackarna inom 10 km.

**B. Gränspar (Wed-type)**
> Snabbfråga: bensin 95, Sverige eller Danmark – var är det billigast idag? Svara i kommentarerna, facit kommer.

**C. Skriv din ort (Sat-type)**
> Var tankar du? Skriv "Ort, Sverige" (t.ex. "Malmö, Sverige") så svarar vi med de tre billigaste bensin- och dieselmackarna inom 10 km. Gratis, utan konto, utan reklam.

**D. Pendlare**
> Pendlar du över Öresund eller Svinesund? Vi jämför dieselpriset i Sverige, Danmark och Norge varje dag på eurofuelprices.com. Vilken sträcka är värd en omväg för dig?

**E. Gruppinlägg (owner, per group, first-person, adapt each time)**
> Jag har byggt en gratis prisjämförelse för bensin och diesel i Europa (ingen inloggning, inga annonser). Skriv din ort så får du de billigaste mackarna runt dig. Svenska priser är uppskattningar än så länge, säg gärna till om något ser fel ut: https://eurofuelprices.com

## Before posting
Check A and B against the live ranking: SE cheaper than DK/DE looks unusual and rests on grade D data. If it does not hold up, post C and D first.
