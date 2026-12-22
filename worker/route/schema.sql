-- Cookieless counters (D1, free plan). No IP, no user agent, no identifiers: only "how many times", per day / per answer.
CREATE TABLE IF NOT EXISTS events (day TEXT NOT NULL, name TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, name));
CREATE TABLE IF NOT EXISTS poll (q TEXT NOT NULL, a TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (q, a));

-- Telegram price alerts (Belgium), the only table with personal data: chat id + location rounded to 0.02 degree (~2 km). /stop deletes the row; rows expire 90 days after `since` unless renewed.
-- Apply once: cd worker/route; npx wrangler d1 execute efp-poll --remote --file schema.sql
CREATE TABLE IF NOT EXISTS subs (
  chat_id INTEGER PRIMARY KEY,
  lat REAL, lon REAL,
  fuel TEXT,                               -- 'diesel' | 'p95'; NULL until the user has chosen
  radius INTEGER NOT NULL DEFAULT 5,       -- km
  lang TEXT NOT NULL DEFAULT 'nl',
  base REAL,                               -- cheapest price (EUR/L) at the last check; NULL = send a first snapshot
  sent_day TEXT,                           -- day of the last message: at most one a day
  since TEXT NOT NULL,                     -- start or last /renew; expiry = since + 90 days
  warned INTEGER NOT NULL DEFAULT 0        -- 1 once the "expires in 10 days" note was sent
);
