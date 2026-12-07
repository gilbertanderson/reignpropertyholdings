# reignpropertyholdings
reignpropertyholdings.com

Static marketing site for Reign Property Holdings LLC, deployed to Cloudflare
Pages (`public/`) with Cloudflare Pages Functions (`functions/`).

## Site conventions

**Every property card carries at least two tags.** A single pill reads as an
oversight rather than a decision, and an uneven count leaves the cards
different heights in the grid. Enforced by `test/tags.test.mjs`, which runs on
every pull request via `.github/workflows/checks.yml`.

Tags must be supported by the property's own detail page — its features list or
spec strip. Don't tag a home with something the page doesn't claim.

Run the checks locally with `npm test` (no install needed; both suites are
dependency-free).

## TurboTenant integration

Rental applications, screening, and the resident portal run on TurboTenant. The
site links to internal routes that redirect to TurboTenant. A listing's public
TurboTenant URL can live in `functions/_shared/turbotenant.js`, and every
listing can also be pointed or re-pointed with an environment variable — no
deploy needed.

All three checked-in listings are shown on the properties and apply pages.
**1334 Tricou St** (open September) and **508 Avenue E** send Apply straight to
TurboTenant. **1332 Tricou St** is marked `available: false` — its listing URL is
recorded, but Apply goes to the contact form until that flips to `true`.

Reign Property Holdings owns 1332 and 1334 Tricou St. **508 Avenue E, Marrero**
is owned *and* managed by StrikeWorks — a separate company — and is labeled as
such everywhere it appears. Day-to-day management of the Tricou St homes is also
handled by StrikeWorks; the site's copy reflects that RPH owns, StrikeWorks
manages.

| Route | Goes to |
| --- | --- |
| `/apply` | Account-wide TurboTenant application |
| `/apply/1332-tricou-st` | Application for 1332 Tricou St |
| `/apply/1334-tricou-st` | Application for 1334 Tricou St |
| `/portal` | TurboTenant resident portal (pay rent, maintenance requests) |
| `/apply.html` | On-site page explaining the application process |

### Environment variables

Set these in the Cloudflare Pages project (Settings → Environment variables).
For local development, copy `.dev.vars.example` to `.dev.vars` and fill in
values — `wrangler pages dev public` loads it automatically.

| Variable | Required | Purpose |
| --- | --- | --- |
| `SENDGRID_API_KEY` | yes | Sends contact-form submissions |
| `CLOUDFLARE_WEB_ANALYTICS_TOKEN` | no | Cloudflare Web Analytics beacon token; injected into HTML by `functions/_middleware.js` |
| `TURBOTENANT_APPLY_URL` | no | Fallback application link used when a listing has no link of its own |
| `TURBOTENANT_APPLY_URL_1332_TRICOU_ST` | no | Application link for 1332 Tricou St — also overrides its `available: false` |
| `TURBOTENANT_APPLY_URL_1334_TRICOU_ST` | no | Overrides the checked-in link for 1334 Tricou St |
| `TURBOTENANT_APPLY_URL_508_AVENUE_E` | no | Overrides the checked-in link for 508 Avenue E |
| `TURBOTENANT_PORTAL_URL` | no | Resident portal link (defaults to `https://rental.turbotenant.com/`) |
| `TURBOTENANT_EMBED_OWNER_ID` | no | Shows TurboTenant's official property-list embed on the apply page. Copy from Account → Settings → Advanced; don't guess |
| `TURBOTENANT_SHOWING_URL` | no | Adds a "Book a showing" button on the apply page (Showing Scheduling link) |
| `TURBOTENANT_PRESCREEN_URL` | no | Adds a "Check if you pre-qualify" button on the apply page (pre-screener link) |
| `STAYS_ICAL_1332_VRBO` | no | VRBO iCal export for 1332 Tricou St furnished stays |
| `STAYS_ICAL_1332_AIRBNB` | no | Airbnb iCal export for 1332 Tricou St furnished stays |
| `STAYS_ICAL_1334_VRBO` | no | VRBO iCal export for 1334 Tricou St furnished stays |
| `STAYS_ICAL_1334_AIRBNB` | no | Airbnb iCal export for 1334 Tricou St furnished stays |

Resolution order per listing: its environment variable, then its checked-in
`url`, then the account-wide `TURBOTENANT_APPLY_URL`. A listing marked
`available: false` considers only its own environment variable, so an
unavailable home never falls through to a generic application.

Only `https://` URLs on `turbotenant.com` / `turbotenant.io` hosts are accepted,
so a mistyped variable can't turn `/apply` into an open redirect. When a
listing's link is missing or rejected, `/apply/<slug>` falls back to the contact
form (prefilled with that property) instead of a dead link — the "Apply" buttons
stay safe to ship before the TurboTenant listings are live.

### Adding a property

1. Add the listing to `LISTINGS` in `functions/_shared/turbotenant.js` (slug,
   display name, detail page path, its TurboTenant `url` if there is one, and
   `available`).
2. Or set its `TURBOTENANT_APPLY_URL_<SLUG>` variable in Cloudflare Pages.
3. Link to `/apply/<slug>` from the property page, card, and `apply.html`.

## Cloudflare setup

Production traffic is served by **Cloudflare Pages** (`reignpropertyholdings`
project). The domain CNAMEs to `reignpropertyholdings.pages.dev`; Workers
Builds deploys two unused Worker services and does not affect the live site.

### Close the configuration gap

Code is ready; production behavior depends on Pages environment variables.
Use this checklist:

1. **Copy the template locally**
   ```bash
   cp .dev.vars.example .dev.vars
   ```
2. **Fill in values** (see table below). iCal URLs come from VRBO/Airbnb host
   calendar exports. The Web Analytics token comes from the Cloudflare
   dashboard: **Analytics & Logs → Web Analytics → Add site →**
   `reignpropertyholdings.com` → copy the beacon token into
   `CLOUDFLARE_WEB_ANALYTICS_TOKEN`.
3. **Authenticate wrangler** (one-time on your machine)
   ```bash
   npx wrangler login
   ```
4. **Push secrets to Pages**
   ```bash
   npm run cf:secrets:push
   ```
   Or set the same keys manually under **Workers & Pages → reignpropertyholdings
   → Settings → Environment variables → Production**.
5. **Verify on the live site**
   ```bash
   curl -s https://reignpropertyholdings.com/api/status | jq .
   curl -s "https://reignpropertyholdings.com/api/availability?slug=1332-tricou-st" | jq .
   ```
   `/api/status` returns booleans only (never secret values). Availability
   should report `available: true` with `sources` once both iCal feeds for a
   slug are set.

### Cursor + Cloudflare MCP

`.cursor/mcp.json` lists Cloudflare MCP servers (dashboard, docs, builds,
observability). Authenticate them in **Cursor → Settings → MCP** so agents can
read build logs and project state. This environment does not have that auth;
local Cursor with MCP is the path to dashboard-only answers (Workers Builds
logs, env var confirmation).

### Deploy path

GitHub Actions deploys to Pages on every push to `main` (`.github/workflows/
deploy.yml`). Workers Builds runs in parallel but nothing routes to those
Workers. Disconnecting the Workers git integration in the Cloudflare dashboard
is optional and retires a misleading check — see `HANDOFF.md` section 3a.
