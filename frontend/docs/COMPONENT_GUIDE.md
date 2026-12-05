# Component guide

## Application structure

- `src/main.jsx` initializes React, routing, query state, authentication, preferences, i18n, and global UI providers.
- `src/routes/AppRoutes.jsx` declares lazy-loaded route components and role/session guards from `src/routes/guards.jsx`.
- `src/layouts/` contains the public, authentication, and dashboard shells. Public content uses `PublicLayout`; authenticated pages render inside `DashboardLayout`.
- `src/pages/` contains route-level screens, grouped by `public`, `auth`, `admin`, and `user`.

## Reusable UI

- `src/components/ui/data.jsx` — cards, badges, tables, tabs, pagination, skeletons, and empty states.
- `src/components/ui/forms.jsx` — buttons, inputs, textareas, selects, and file dropzones.
- `src/components/ui/overlays.jsx` — dialogs, drawers, and modals.
- `src/components/ui/preferences.jsx` — theme and language controls.
- `src/context/ToastContext.jsx` — application toast viewport and notification helper.

Prefer these shared components over page-specific replacements. Interactive controls need a visible or programmatic name, keyboard focus treatment, and translated user-facing text.

## Portfolio and privacy

- `src/components/portfolio/PortfolioRenderer.jsx` renders the public-facing portfolio and is reused by preview and public routes.
- `src/pages/user/PortfolioPreviewPage.jsx` handles readiness, review status, and published-only share controls.
- `src/pages/public/ProfilePage.jsx` handles public lookup, not-found privacy behavior, SEO metadata, and safe resume access.
- `src/utils/publicPortfolio.js` is the client-side allowlist/filter for public content. The server remains the security boundary and must return only approved, published, visible data.
- `src/components/documents/` owns upload/access UI. `src/utils/documents.js` validates file metadata and signed access URLs.

Never render API or user-authored text with `dangerouslySetInnerHTML`. Render external URLs only after `isSafeHttpUrl` validation and use `rel="noopener noreferrer"` for new tabs.

## Data and validation

- `src/services/` owns HTTP requests and endpoint-specific payload handling.
- `src/hooks/` composes services into query/mutation hooks.
- `src/utils/validators/` holds Zod schemas and shared URL, visibility, and form validation.
- `src/utils/` contains API normalization, document checks, formatting, and public-data filters.
- `src/i18n/locales/{en,te,hi}/` contains translated resources. Add new user-facing keys to all supported locales and run `npm run check:strings`.

Route-level screens are lazy-loaded in `AppRoutes.jsx`; keep heavy feature code behind its route boundary. Images below the fold should use lazy loading where it does not delay the primary content.

## Styling

Global tokens, print rules, and the public landing-page styles live in `src/styles.css`. Utility-first page styling uses Tailwind classes. Use semantic HTML before ARIA, retain visible focus indicators, and respect reduced-motion preferences.
