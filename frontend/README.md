# Portfolio Hub Frontend

This directory contains the frontend for Portfolio Hub. Frontend work stays inside this directory; the separate `Backend` and `Ai-Services` areas are outside its scope.

## Workflow

Implementation will follow the phase prompts provided by the project owner. Only the requested phase will be implemented at a time. Before each phase, the implementation plan and files to be changed will be listed, and existing working code will be inspected before edits.

## Fixed frontend stack

- React with Vite and Tailwind CSS
- React Router
- i18next and react-i18next (`en`, `te`, `hi`)
- Axios or a fetch-based API client
- React Hook Form and Zod
- Context or Zustand for authentication and preferences
- TanStack Query for server state
- Vitest, React Testing Library, and Playwright

## Product journey

Admin provisions accounts → user builds, previews, and submits a portfolio → admin reviews and approves or rejects it with feedback → approved content is published at a public slug URL → user shares it with a QR code.

The frontend treats route guards as a user experience aid only. Backend authorization remains authoritative. Public pages must display only approved, published, explicitly public fields.

## Security and experience requirements

- Never collect or store passwords beyond the login request.
- Keep access tokens in memory and rely on an HttpOnly cookie for refresh sessions.
- Do not put secrets in `VITE_*` environment variables.
- Validate external URLs as HTTP or HTTPS and use safe link attributes.
- Never render user-authored content with `dangerouslySetInnerHTML`.
- Translate every user-facing string into English, Telugu, and Hindi. User-authored content is not auto-translated.
- Provide accessible, keyboard-operable, responsive interfaces with light and dark themes, reduced-motion support, and Unicode-capable Telugu and Devanagari fonts.
- Include loading, empty, error, retry, and pagination states for lists; forms need validation, server-error handling, submitting states, and unsaved-change warnings.
- Use a clearly labeled mock adapter only when `VITE_USE_MOCK=true`; never present mock data or outcomes as real.

## Phase I: foundation

Phase I provides a runnable React shell, design tokens, responsive public/auth/dashboard layouts, an accessible UI component set, lazy route groups, global error and offline handling, toast notifications, and API plumbing. The public landing page remains illustrative. Login, account provisioning, portfolio editing, moderation, and publishing are route placeholders for later phases.

## Setup

Requires Node.js 20.19+ and npm.

```sh
npm install
Copy-Item .env.example .env.local # PowerShell; configure the API URL if needed
npm run dev
```

Environment variables:

- `VITE_API_BASE_URL` sets the REST API base. It defaults to `http://localhost:3000/api/v1`.
- `VITE_USE_MOCK` is reserved for a future explicit mock adapter. This phase does not supply mock responses.
- `VITE_ENABLE_DIRECTORY` defaults to `false`; set it to `true` only when the public directory API is available.
- `VITE_ENABLE_CONTACT_CAPTCHA` defaults to `false`; when enabled, an adapter must be provided at `window.portfolioCaptcha`.
- `VITE_ENABLE_ERROR_MONITORING` defaults to `false`; when enabled, `VITE_SENTRY_DSN` is required. Events are scrubbed of user, request, breadcrumb, context, tag, and exception-message data.

The API client sends an in-memory bearer access token when present and includes credentials for the HttpOnly refresh cookie. On a 401 it shares one refresh request across concurrent failures, retries each request once, and invokes the configured session-expired handler if refresh fails. The refresh endpoint contract assumed by this client is `POST /auth/refresh` returning `{ "accessToken": "..." }`. API errors normalize to `{ status, code, message, fieldErrors }`. Pass an `AbortSignal` as Axios request config `signal` to cancel a request.

The development-only API badge calls `GET /health` at the API origin root. The API base defaults to `/api/v1` on port 3000, while health uses `/health` on that same origin. `VITE_ENABLE_REGISTRATION` defaults to `false`; set it to `true` only when the backend supports public standard-user registration. The registration form never offers a role selector and sends `role: "user"`.

## Localization and preferences

Translation resources are split into `common`, `auth`, `admin`, `user`, `public`, `errors`, and `validation` namespaces under `src/i18n/locales/{en,te,hi}`. The Vite locale backend loads a namespace when a screen requests it and falls back to English. The language switcher updates the page without a reload; guest choices persist in `localStorage` as `portfolio-language`.

After authentication, pass the loaded user profile to `applyProfilePreferences(profile)` from `usePreferences()`. A supported `profile.preferences.language` (or `profile.language`) takes precedence and is saved locally. Language changes for an authenticated profile call `PATCH /users/me/preferences` with `{ "language": "te" }` or the selected language. Call `clearAuthenticatedUser()` on logout; it deliberately keeps the last selected language.

Use `formatDate`, `formatNumber`, and `formatCurrency` from `src/utils/formatters.js` for locale-sensitive output. Zod’s global error map uses the `validation` namespace. The app updates `<html lang>` on language changes and moves focus to the main region when the route changes. Axe runs WCAG checks in development and reports violations in the browser console.

The development-only `/__components` page includes a pseudo-localization switch. Expanded English strings and overflow checks help reveal hardcoded copy and narrow-layout issues. `npm run check:strings` scans JSX text and common literal accessibility attributes; locale tests verify namespace/key parity.

## Phase 3: authentication and protected routes

Login, forgot-password, reset-password, invited-user forced password change, account status, and optional standard-user registration screens call the API through `src/services/auth.js`. The auth context stores the short-lived access token in memory, restores sessions by calling `POST /auth/refresh` followed by `GET /auth/me`, and calls `POST /auth/logout` when signing out. Refresh uses the HttpOnly cookie; passwords are not persisted. Concurrent 401 responses share the API client's single refresh request and retry the original request once. If refresh fails, the client clears the in-memory token and ends the local session. Logout is synchronized between tabs with `BroadcastChannel` and a storage-event fallback; the inactivity timeout is 15 minutes.

The implemented auth API contract is `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`, and `GET /auth/me`. Two endpoints were not specified in the backend contract and are explicit frontend assumptions: invited-user password change uses protected `POST /auth/change-password` with `{ "newPassword": "..." }`; optional registration uses `POST /auth/register` with `{ "name", "email", "password", "role": "user" }`. Confirm these payloads and response shapes with the backend before enabling those flows. Forgot-password remains neutral about account existence, and displays an explicit no-email-sent message when the API returns `emailDeliveryAvailable: false`.

## Phase 4: admin management and portfolio review

Admin dashboard counts and recent activity come from `GET /admin/dashboard`. User search, status/role filters, sort, and pagination are sent to `GET /admin/users` as `search`, `status`, `role`, `sort`, `page`, and `pageSize`; account creation, editing, and status changes use the supplied POST/PATCH endpoints. The create form always submits `role: "user"`; account status changes require a reason. User and review mutations update cached lists optimistically and restore the previous query data when the API rejects a change.

The review queue uses `GET /admin/reviews` and decisions use `PATCH /admin/reviews/:id` with `{ "status": "approved" | "rejected", "feedback": "..." }`; rejection requires feedback. The supplied contract has no separate review detail GET route, so detail pages fetch `GET /admin/reviews?id=:id&page=1&pageSize=1` and can also use review data passed from the queue during navigation. Confirm that the backend supports this ID filter. Dashboard response fields are expected as `totalUsers`, `activeUsers`, `suspendedUsers`, `pendingReviews`, `publishedPortfolios`, and optional `recentActivity`. User/review lists accept either arrays or `{ "items": [], "total": 0, "page": 1, "pageSize": 8 }`. These response shapes and query names are frontend assumptions because the backend contract specifies paths but not schemas.

## Phase 5: portfolio workspace

The user dashboard reads `GET /users/me` and the `/skills`, `/projects`, `/social-links`, `/education`, and `/experience` collection endpoints. Profile changes use `PATCH /users/me`; collection create/read/update/delete operations use the corresponding REST collection and `/:id` routes. List calls send `page` and `pageSize` and accept either arrays or `{ "items": [], "total": 0, "page": 1, "pageSize": 20 }`. Update/delete calls use the user-facing item ID and encode it as a path segment; the backend remains responsible for enforcing ownership and returning 403/404 for tampered IDs. Cache updates roll back when the API rejects a mutation.

The provided contract does not specify a slug availability route. The profile editor calls the assumed `GET /users/me/slug-availability?slug=...` and expects `{ "available": true|false }` (or `{ "isAvailable": true|false }`). If that endpoint is unavailable, the UI says so and leaves final validation to `PATCH /users/me`; slug conflicts are displayed from the server response. Skill reorder saves each item's `order` through `PATCH /skills/:id`. Confirm these query names, item fields, visibility fields (`isPublic` or `visibility: "public"`), and update payloads against the backend before release.

Descriptions are entered as plain text with line breaks; markup is stripped before save and displayed as text, never injected as HTML. LinkedIn URLs are entered manually and the frontend does not fetch or scrape LinkedIn. Avatar, project cover, and resume upload remain placeholders; file upload is not part of Phase 5.

## Phase 6: GitHub integration and deployments

The GitHub integration page calls `GET /integrations/github/profile?username=...` and `GET /integrations/github/repos?username=...`. Repository search and language filters are applied to the returned real API data. If the profile response marks the account `authorized: true` (or `isAuthorized: true`), refresh uses `POST /integrations/github/sync` with `{ "username": "..." }`; otherwise refresh only refetches the public profile and repository endpoints. Repository attachment is saved on the selected project with `PATCH /projects/:id` and a `githubRepo` object. These query names, authorization flags, and attachment payload are frontend assumptions because the contract does not define their schemas.

Deployment records use the assumed nested routes `GET/POST /projects/:projectId/deployments`, `PATCH/DELETE /projects/:projectId/deployments/:deploymentId`, and optional `POST /projects/:projectId/deployments/:deploymentId/check`. Check results are read from the refreshed deployment record; the frontend does not report a deployment as healthy without a successful backend response. The project editor and admin review preview render validated HTTP(S) project, repository, and deployment links when those records are returned by the API. The public `/u/:slug` route remains a placeholder pending its public portfolio API/preview phase.

## Phase 7: secure documents

Uploads use `POST /documents/upload-intent` with `{ "filename", "mimeType", "size", "type", "visibility", "versionOf?" }`. The client sends the file directly to the returned HTTPS signed upload URL with the returned signed headers, reports progress, supports abort, and calls `POST /documents/complete-upload` with `{ "uploadId" }`. The completion/list response must include the resulting document ID and scan status. Scan polling reads `GET /documents?id=...`; list pagination/filter names are `page`, `pageSize`, and `type`. The supplied contract does not specify these payloads/filters or the response shapes, so confirm them with the backend.

Document visibility edits use assumed `PATCH /documents/:id` with `{ "visibility", "isPublic" }`, which was not included in the supplied contract. Version history uses embedded `versions` where available or assumes `GET /documents?versionGroupId=...`. The five-second undo period cancels the pending delete request before it reaches `DELETE /documents/:id`; restoration after a completed request is not offered because no restore endpoint was specified. The backend must implement the documented delete as soft deletion if records are to remain recoverable.

Signed access links are requested through `POST /documents/:id/access-url` only when the user opens a preview/download, held in component memory, and cleared on close/expiry. Images use an in-memory object URL or the temporary signed URL. PDFs and other documents open through the signed URL in a new tab; no storage key is linked directly. Client-side rules allow PDF/DOC/DOCX and common PNG/JPG/WebP files, with a 10 MB document limit and 5 MB image limit; the server remains authoritative. Avatar/cover cropping is done in the browser canvas. Certificate CRUD uses `/certificates`; an optional certificate file is uploaded first and its document ID is included in the certificate payload. No malware scan, storage permission, or backend soft-delete behavior has been verified from this frontend workspace.

## Phase 8: preview, submission, public portfolios, sharing, and SEO

`/app/preview` fetches the signed-in profile and portfolio collections from the existing user APIs. It uses the same `PortfolioRenderer` as `/u/:slug`, filters every profile section/item by explicit public visibility, and includes featured projects only. A five-part readiness checklist requires at least four complete sections as a frontend usability rule; backend validation remains authoritative. Rejected portfolios can be resubmitted. The UI includes a review timeline, reviewer feedback, and a QR/share card only when the status is published and the portfolio is public.

The supplied contract does not define user submit or unpublish endpoints. The frontend assumes `POST /users/me/portfolio/submit` and `POST /users/me/portfolio/unpublish`, both with an empty JSON body. Confirm these routes and response shapes with the backend. Public data is requested from `GET /public/:slug`; if projects are not included, the client calls `GET /public/:slug/projects`. Public 401/403/404 and all non-published states use the same generic not-found screen. The frontend further filters returned fields/items by `isPublic: true` or `visibility: "public"`; the backend must still enforce publication and visibility.

The public page generates title, description, Open Graph/Twitter metadata, canonical URL, and Person JSON-LD in the browser. This is client-side metadata: link unfurlers and crawlers that do not execute JavaScript may not see it. SSR or prerendering is needed for reliable social previews. Resume links request a short-lived URL on click through `POST /documents/:id/access-url`; the record must be explicitly public and scan-clean. QR PNGs are generated in the browser with the `qrcode` package from the current published URL.

Print styles retain the portfolio content and hide only the site chrome and preview controls.

## Phase 9: public contact and directory

The public contact form is shown only when the published profile explicitly has `contactFormPublic: true`; the owner controls this setting in profile details, so `PATCH /users/me` must persist it. The assumed submission endpoint is `POST /public/:slug/contact` with `{ name, email, message, website, captchaToken? }`. The `website` honeypot is sent empty, and the UI observes a local per-slug cooldown plus server 429 responses. `contactDeliveryAvailable: false` on the public profile or `deliveryAvailable: false` / `emailDeliveryAvailable: false` from the send endpoint displays the delivery-unavailable state. These fields and routes are not part of the backend contract available in this workspace; the backend must validate inputs, enforce rate limits, verify honeypot/CAPTCHA, and avoid exposing the recipient address.

`VITE_ENABLE_CONTACT_CAPTCHA=true` requires an injected provider adapter at `window.portfolioCaptcha.mount(element, { onToken, onError })`; the adapter may return `destroy()` and `reset()` methods. When enabled without a provider, sending is disabled rather than bypassing verification. The preview renders the same form disabled.

`VITE_ENABLE_DIRECTORY=true` enables the `/explore` route and navigation link. The frontend assumes `GET /public/directory?search=&skill=&page=&pageSize=` and only renders entries that are explicitly public, approved, and published; cards whitelist name, headline, safe avatar URL, and explicitly public skills. Backend filtering and pagination must apply the same privacy checks. No inbox/notification endpoints were present in the earlier backend contract; Phase 10 documents the notification API assumptions below.

## Phase 10: analytics, audit history, notifications, and settings

The user analytics screen calls `GET /users/me/analytics?range=7d|30d|90d`. Expected API fields are `totals.views`, `totals.linkClicks`, `viewsOverTime: [{ date, count }]`, `linkClicksOverTime: [{ date, count }]`, and `referrers: [{ source, count }]`. The UI displays only returned metrics, provides a visible table alternative to each bar chart, and does not request or display visitor-level identifiers.

Admin analytics calls `GET /admin/analytics?range=7d|30d|90d` and expects `usersOverTime: [{ date, count }]`, `reviewTurnaround: { averageHours, medianHours }`, and `portfolioStatuses: [{ status, count }]`. The route is nested under the admin role guard; the backend must independently enforce admin authorization and scope all aggregate data.

The Admin-only audit viewer assumes `GET /admin/audit-logs` with `actor`, `action`, `resource`, `startDate`, `endDate`, `page`, and `pageSize` filters, returning a paged `{ items, total, page, pageSize }` result. The UI renders only actor name, action, resource type/ID, and timestamp; arbitrary metadata and credential fields are excluded. Credential-like values and identifiers for token/secret resources are redacted. CSV export includes only the currently loaded page, applies spreadsheet-formula escaping, and never includes raw API records.

The notification center assumes a server-scoped `GET /notifications?page=&pageSize=` response with `{ items, total, unreadCount }`, notification `id`, `title`, `message`, `createdAt`, and `read` fields, `PATCH /notifications/:id` with `{ read: true }`, and `PATCH /notifications/read-all`. The server must return only the authenticated account's notifications and enforce ownership for updates.

Language preferences use the existing `PATCH /users/me/preferences`; theme changes now persist there as `{ theme: "light" | "dark" }`. Settings link to the existing profile editor (`PATCH /users/me`) and assume `POST /users/me/data-export-request` with `{ format: "json" }` and `POST /users/me/account-deletion-request` with `{ confirmation: "DELETE" }`. Deletion is a request only; it is not presented as immediate account deletion. These Phase 10 endpoint paths, payloads, and response fields are frontend assumptions and have not been verified against a backend.

## Routes

- `/` — public landing page
- `/login` — sign in (active accounts route to their role dashboard)
- `/forgot-password`, `/reset-password` — password recovery
- `/force-change-password` — invited accounts requiring a password change
- `/account-status` — suspended/inactive account state
- `/register` — standard-user registration only when `VITE_ENABLE_REGISTRATION=true`
- `/admin/*` — admin dashboard shell
- `/admin/users` — server-filtered user management
- `/admin/reviews` — submitted portfolio review queue
- `/admin/reviews/:id` — read-only portfolio preview and moderation decision
- `/admin/analytics` — API-derived user growth, review turnaround, and portfolio statuses
- `/admin/audit-log` — Admin-only paged audit history and current-page CSV export
- `/admin/notifications` — account notifications
- `/admin/settings` — preferences, privacy notice, and account data requests
- `/app/*` — portfolio user dashboard shell
- `/app/analytics` — API-derived portfolio views, clicks, and referrers
- `/app/notifications` — account notifications
- `/app/settings` — profile preferences, privacy notice, and account data requests
- `/app/profile` — profile editor and slug availability check
- `/app/skills`, `/app/projects`, `/app/social-links` — portfolio content managers
- `/app/projects/new`, `/app/projects/:id/edit` — project editor
- `/app/education`, `/app/experience` — timeline managers
- `/app/integrations/github` — public repository picker and authorized sync
- `/app/documents` — document library, resume manager, upload/scan/preview
- `/app/certificates` — certificate metadata and optional supporting files
- `/app/preview` — public-equivalent portfolio preview, review submission/status, and published sharing tools
- `/u/:slug` — approved, published, public portfolio page
- `/explore` — optional public portfolio directory when `VITE_ENABLE_DIRECTORY=true`
- `/403` and unmatched routes — access-denied and not-found states
- `/__components` — development-only component showcase

Route guards are not authorization. Backend RBAC and portfolio visibility rules remain authoritative.

## Quality commands

```sh
npm run lint
npm run format:check
npm run check:strings
npm test
npm run test:e2e
npm run build
npm audit
```

`npm run format` applies Prettier. Unit tests cover locale parity and preference persistence, translated Zod messages, locale formatters, API refresh/retry, auth restoration, route guards, cross-tab logout, admin filters/dialogs, review decisions, portfolio validation, dashboard data rendering, contact spam/delivery states, directory privacy filtering, audit redaction/CSV safety, and Phase 10 API scoping. No backend login, admin management, contact delivery, directory, analytics, audit, notification, data export, or account-deletion request has been verified against a running backend. No invitation email delivery, file upload, or portfolio publication is claimed by this phase.

Install the Playwright browser once before running browser tests:

```sh
npx playwright install chromium
```

## Phase 11: hardening and verification

The test suite includes unit/component coverage for validators, API services, hooks, guards, privacy filtering, and status transitions. Playwright covers public-shell behavior, route focus, locale persistence, the 360/768/1280px locale matrix for landing and published portfolio pages, and serious/critical axe checks in both themes. The fixture-backed public-page test does not replace backend integration tests.

The real admin-to-publish, rejection/resubmission, suspended-account, ownership/IDOR, and upload workflows require an isolated backend test environment and test accounts. The backend is not part of this frontend workspace, so those flows must be run against the backend contract before release. See [TEST_PLAN.md](./TEST_PLAN.md) for executable checks and manual acceptance gates.

External anchors use the shared HTTP(S) URL validator, including rejection of credential-bearing URLs. Access tokens stay in memory; no user content is inserted as HTML. `npm audit` should be clean before release. Vercel deployment headers and SPA rewrites are defined in `vercel.json`; configure the exact API origin in CSP `connect-src` before deploying. `npm run build:vercel` checks required deployment environment values and CSP compatibility. Backend CORS/cookie settings and deployed behavior still require verification; see [RELEASE_CHECKLIST.md](./RELEASE_CHECKLIST.md).

The additional implementation references are [frontend setup](./docs/FRONTEND_SETUP.md), [route map](./docs/ROUTE_MAP.md), and [component guide](./docs/COMPONENT_GUIDE.md).

## Phase 12: release configuration

Vercel Preview and Production builds require a real HTTPS `VITE_API_BASE_URL`; add its exact origin to `connect-src` in `vercel.json`. Environment templates are provided as `.env.*.example` files and contain no real deployment values. GitHub Actions runs install, audit, lint, formatting, localization, unit tests, production build, and Playwright E2E checks for frontend changes.

The production release remains blocked until staging/production frontend and API URLs are configured and the backend's exact-origin credentialed CORS plus `HttpOnly; Secure; SameSite=Lax` refresh cookie are verified. No deployed URL, health check, or Lighthouse score is claimed; record actual evidence in [RELEASE_CHECKLIST.md](./RELEASE_CHECKLIST.md).
