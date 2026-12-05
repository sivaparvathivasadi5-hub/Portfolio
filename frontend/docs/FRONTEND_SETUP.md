# Frontend setup

## Requirements

- Node.js 20.19 or newer
- npm
- Access to the Portfolio Hub API for authenticated and API-backed flows

## Install and run

From this directory:

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Set `VITE_API_BASE_URL` in `.env.local` when the API is not at the default `http://localhost:3000/api/v1`. Never put credentials, signing keys, or other secrets in `VITE_*` variables; Vite embeds those values into the client bundle.

Optional features:

| Variable                       | Default | Purpose                                                        |
| ------------------------------ | ------- | -------------------------------------------------------------- |
| `VITE_ENABLE_REGISTRATION`     | `false` | Show standard-user registration when the API supports it       |
| `VITE_ENABLE_DIRECTORY`        | `false` | Enable the public directory route and navigation               |
| `VITE_ENABLE_CONTACT_CAPTCHA`  | `false` | Require an injected provider through `window.portfolioCaptcha` |
| `VITE_ENABLE_ERROR_MONITORING` | `false` | Enable opt-in, PII-scrubbed Sentry reporting                   |
| `VITE_SENTRY_DSN`              | unset   | Public Sentry DSN; required only when monitoring is enabled    |
| `VITE_USE_MOCK`                | unset   | Reserved; no mock API adapter is supplied                      |

## Validation commands

```powershell
npm run lint
npm run format:check
npm run check:strings
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm audit
```

`npm run format` applies formatting. Playwright starts Vite on `127.0.0.1:5173`; tests that exercise authenticated workflows need a separately running, isolated backend and test identities. Never use production accounts or production data for those tests.

On Windows with Microsoft Edge installed, Playwright can use it without downloading Chromium:

```powershell
$env:PLAYWRIGHT_CHANNEL = 'msedge'
npm run test:e2e
Remove-Item Env:PLAYWRIGHT_CHANNEL
```

See the root [README](../README.md) for API assumptions and product behavior.

## Environment profiles and Vercel

The checked-in `.env.development.example`, `.env.staging.example`, and `.env.production.example` files are templates, not deployable configurations. The staging and production API origins intentionally use reserved `.invalid` hosts; set the actual HTTPS API base in Vercel Preview/Production environment variables. Do not commit environment-specific `.env` files.

Configure the Vercel project root as `frontend/`. Its `vercel.json` supplies SPA rewrites, CSP/security headers, and immutable caching for fingerprinted assets. Before deploying, add the exact API origin to CSP `connect-src`. `npm run build:vercel` requires a Vercel Preview/Production build, a real HTTPS API URL, and an API origin allowed by CSP; it also requires a DSN when error monitoring is enabled.

Error reporting is disabled by default. When enabled, the Sentry adapter disables default PII and strips request, user, breadcrumbs, context, extras, tags, transaction paths, and exception messages before events are sent. The Sentry DSN is a public client identifier, not a place for a secret. The frontend cannot verify backend CORS or refresh-cookie settings; use the [release checklist](../RELEASE_CHECKLIST.md) against deployed origins.
