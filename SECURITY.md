# Security policy

EuroFuelPrices (https://eurofuelprices.com) is a free fuel price map. It has no accounts and stores no personal data.

## Reporting a vulnerability
Please report it **privately** through GitHub: <https://github.com/ThorstenGru/nordic-fuel-prices/security/advisories/new>
(Security tab > "Report a vulnerability"); or send a message to the Facebook Page <https://www.facebook.com/eurofuelprices>. Please do not open a public issue for a security problem.

Useful details: what you found, the URL or file, how to reproduce it, and what you expect could happen.
You will get an answer as soon as possible; this is a one-person project, so please allow a few days.

## Scope
- The website and its API routes (`/api/route`, `/api/fac`, `/api/poll`, `/api/stats`, and the proxied `/open-data/*` files)
- The code and workflows in this repository

Not in scope: weaknesses of third-party data sources or services (for example the sites we read prices from), and automated scanner output without a demonstrated impact.
