# Release checklist

## Current release state

**Not deployed or verified on staging/production.** No deployment URLs or reachable backend were supplied. This checklist is a release gate, not evidence of a completed release. The staging and production environment templates intentionally contain reserved `.invalid` API hosts.

## Before deployment

- [ ] Configure the Vercel project root as `frontend/`; connect the repository and enable Preview deployments.
- [ ] Set `VITE_API_BASE_URL` to the exact HTTPS API base URL in Vercel Preview and Production environments.
- [ ] Add that API origin to `connect-src` in `frontend/vercel.json`; `npm run build:vercel` rejects an API origin not allowed by the policy.
- [ ] Set `VITE_ENABLE_ERROR_MONITORING=true` and `VITE_SENTRY_DSN` in the intended Vercel environment. Keep the DSN environment-specific and confirm no authentication credentials or personal data are placed in it.
- [ ] Configure the backend's exact frontend-origin allowlist. For credentialed requests, it must return the exact `Access-Control-Allow-Origin` value (not `*`), `Access-Control-Allow-Credentials: true`, and `Vary: Origin`.
- [ ] Ensure HTTPS production refresh cookies are `HttpOnly; Secure; SameSite=Lax` and scoped to the required API path/domain. Confirm staging frontend and API are same-site as agreed; cross-site deployments may require a different cookie strategy and browser verification.
- [ ] Run `npm ci`, `npm run lint`, `npm run format:check`, `npm run check:strings`, `npm test`, `npm run build`, `npm audit --audit-level=high`, and Playwright E2E in CI.
- [ ] Complete the manual keyboard, screen-reader, 200% zoom, reduced-motion, print, and 360/768/1280px locale checks in [TEST_PLAN.md](./TEST_PLAN.md).

## Staging smoke test

Run the PowerShell check from `frontend/`:

```powershell
.\scripts\smoke-release.ps1 -FrontendUrl 'https://staging.example.com' -ApiBaseUrl 'https://staging-api.example.com/api/v1'
```

- [ ] Confirm the home page and a deep link return successfully, CSP and security headers are present, and fingerprinted assets have immutable caching.
- [ ] Confirm API `/health` is reachable and the credentialed refresh preflight from the exact frontend origin succeeds.
- [ ] Use a disposable account to log in, refresh, submit a portfolio, approve/reject it as Admin, and verify published/rejected privacy behavior, QR destination, and contact/directory flags.
- [ ] Inspect the actual login/refresh response in browser developer tools: cookie has `HttpOnly`, `Secure`, `SameSite=Lax`; browser stores and sends it only as intended. A preflight check cannot prove cookie attributes.
- [ ] Trigger a controlled non-sensitive frontend error; confirm Sentry receives a sanitized event with no user, request, breadcrumb, profile, URL, or exception-message data.
- [ ] Run Lighthouse against a representative published portfolio and record Performance, Accessibility, and SEO scores. Do not treat local build results as a Lighthouse result.

## Production and rollback

- [ ] Repeat all staging smoke checks against the production URLs and a production-safe test account.
- [ ] Verify health and CORS/cookie behavior from the deployed origins immediately after release; record URL, timestamp, browser, and result.
- [ ] Confirm the public portfolio, social metadata, QR URL, CSP console, and Sentry environment are correct. Verify no staging origin or test data appears in production.
- [ ] Record the release commit and version. Use the repository's existing versioning/release process; do not infer a production release from a successful build.
- [ ] If critical smoke checks fail, use Vercel's deployment history to promote the previous known-good deployment, then repeat health, CORS, and public-page checks. Preserve the failed deployment and logs for diagnosis.
- [ ] Re-run the smoke checks after rollback and record the actual deployed URL and result.

## Verification record

| Environment | Frontend URL | API URL      | Date/time (UTC) | Result / evidence                            |
| ----------- | ------------ | ------------ | --------------- | -------------------------------------------- |
| Staging     | Not deployed | Not deployed | Not run         | Blocked: deployment URLs/backend unavailable |
| Production  | Not deployed | Not deployed | Not run         | Blocked: deployment URLs/backend unavailable |
