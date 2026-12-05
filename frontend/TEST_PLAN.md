# Frontend test plan

## Automated checks

Run from `frontend/`:

```powershell
npm run lint
npm run format:check
npm run check:strings
npm test
npm run test:e2e
npm run build
npm audit
```

Install the Playwright browser once with `npx playwright install chromium`. E2E runs start the Vite development server on `127.0.0.1:5173`.

Current Playwright coverage exercises landing-page theme behavior, route focus, language persistence, route overflow at 360px, and 360/768/1280px locale matrices for the landing page and a published portfolio fixture. Axe checks cover both pages in light and dark themes. The fixture validates frontend rendering only; it is not evidence that the production API enforces publication or visibility.

## Backend integration gates

Run these against an isolated backend and disposable test identities. Do not run destructive workflows against production. The API/backend is not present in this workspace, so the following are release gates rather than locally verified frontend-only tests.

| Workflow                                                                                            | Acceptance evidence                                                                                         |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Admin login → create user → user login → build portfolio → submit → admin approval → public page/QR | Each API transition succeeds; only approved/public fields appear; QR decodes to the canonical published URL |
| Rejection and resubmission                                                                          | Feedback is visible; rejected content stays private; a resubmitted item returns to the review queue         |
| Suspended user                                                                                      | API denies protected actions; client does not grant access based on stale UI state                          |
| Tampered user/document/project IDs                                                                  | API returns 403/404 and does not expose or mutate another account's records                                 |
| Invalid upload                                                                                      | Invalid extension, MIME, size, and scan state are rejected; no unsafe preview/download is offered           |
| Contact and directory privacy                                                                       | Honeypot, rate limit, CAPTCHA feature flag, and public-field filters are enforced server-side               |
| Analytics, audit, notifications, settings                                                           | Responses are scoped to the current identity; audit output/export contains no secrets                       |

Use backend-owned fixtures or a disposable environment. Do not add credentials or secret test data to source, `.env` files committed to the repository, or browser bundles.

## Accessibility and responsive QA

Automated axe coverage checks serious and critical WCAG A/AA violations on the public landing and published portfolio fixture. Before release:

- Complete keyboard-only navigation, including skip link, route focus, forms, menus, dialogs, and share controls.
- Run a screen-reader smoke test with NVDA and verify headings, landmarks, labels, live status updates, and error announcements.
- Check 200% zoom, reduced motion, keyboard focus visibility, and contrast in both themes.
- Print a published portfolio and verify site chrome is hidden while portfolio content remains readable.
- Repeat visual/content checks at 360, 768, and 1280 CSS pixels in English, Telugu, and Hindi.

Record browser/OS, route, locale, viewport, axe version, and any exceptions with each manual run.

## Security and production checks

- Run `npm audit` and resolve all advisories without force-upgrading unrelated packages.
- Search source and generated assets for secrets; verify no `VITE_*` value contains credentials.
- Confirm access tokens remain in memory and refresh credentials use the backend's HttpOnly cookie.
- Exercise malicious URL inputs (`javascript:`, `data:`, protocol-relative URLs, and credential-bearing HTTP(S) URLs); confirm they are not rendered as external anchors.
- Confirm no user-controlled HTML injection is used and test API-derived text as escaped text.
- Verify Vercel supplies HTTPS, the configured CSP/security headers, and fingerprinted-asset cache policy. Confirm the exact API and Sentry origins are allowed by CSP `connect-src`; the Vercel build guard fails closed for missing API origins.
- Run `.\scripts\smoke-release.ps1` against each deployed frontend/API pair. Inspect authenticated login/refresh responses in a browser to verify `HttpOnly; Secure; SameSite=Lax`; preflight checks alone cannot prove cookie behavior.
- Analyze production bundle and run Lighthouse on a real, published fixture. Record performance, accessibility, and SEO scores; the local frontend cannot prove the requested 90+ Lighthouse target without a reachable public deployment and representative data.
