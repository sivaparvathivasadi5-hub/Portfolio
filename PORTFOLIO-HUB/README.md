# PORTFOLIO HUB

Centralized multilingual professional portfolio management system. The frontend is a Vite single page app; the API is Express and MongoDB/Mongoose.

## Application structure

The backend follows MVC with an API-oriented separation: `routes` map URLs to `controllers`, controllers handle HTTP requests, `models` define MongoDB data, and `services` hold reusable business logic. Shared configuration and request handling live in `config` and `middleware`. The React app provides the views in `frontend/src/pages` and reusable UI in `frontend/src/components`. The independent Python AI API lives in `ai-service`.

## Local setup (Windows PowerShell)

1. Install Node.js 20 or newer and start MongoDB locally, or create a development Atlas database. If PowerShell starts in the outer `Portfolio project` workspace, first run `cd .\PORTFOLIO-HUB`; the commands below must be run from this project folder, not the outer workspace.
2. In the `backend` folder, copy `.env.example` to `.env`. For a local MongoDB instance, the example values work as-is; change `MONGODB_URI` if your database uses another address. The local frontend and public portfolio URL are set to `http://localhost:5173`. Never commit `.env`.
3. In the `frontend` folder, copy `.env.example` to `.env` only if you need to override the local API URL.
4. Install dependencies and start the backend and frontend in separate PowerShell terminals:

```powershell
cd .\backend
npm ci
npm run dev
```

```powershell
cd .\frontend
npm ci
npm run dev
```

Frontend development URL: `http://localhost:5173`. Backend URL: `http://localhost:5000`; health check: `http://localhost:5000/api/v1/health`. To create the initial Admin account, set `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` in `backend/.env`, then run `npm run seed:admin` from the backend folder once before starting the API.

## Environment variable names

Backend names (values belong in the hosting provider's secret settings):

`NODE_ENV`, `PORT` (Render supplies this), `CLIENT_ORIGIN`, `PUBLIC_BASE_URL`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.

The server uses a signed eight-hour access/session token and does **not** implement refresh tokens, so `JWT_REFRESH_SECRET` is not used or required. `JWT_SECRET` is accepted as a legacy alias for `JWT_ACCESS_SECRET`.

Frontend build-time name: `VITE_API_BASE_URL`, including the `/api/v1` suffix. `VITE_API_URL` remains a legacy alias.

## Deploy MongoDB Atlas

1. Create a production cluster and a dedicated database, e.g. `portfolio_hub`.
2. Create a database user with only `readWrite` access to that database. Use a long random password and encode reserved characters in the URI.
3. Configure Network Access to allow only the Render service's static outbound IPs/private network. If the selected Render plan has no static egress, use a supported private networking option or carefully manage Atlas IP allowlisting; do not leave broad access enabled as a permanent shortcut.
4. Enable Atlas automated backups/snapshots and confirm the retention policy. Take a backup before schema or release changes.
5. Set `MONGODB_URI` in Render. Keep the value secret.

## Deploy backend to Render

This repository includes `render.yaml` as a Blueprint starting point. Create a Blueprint from the repository, review the service settings, and provide the secret values in Render. Equivalent manual settings:

- Root directory: `backend`
- Build command: `npm ci`
- Start command: `npm start`
- Health check path: `/api/v1/health`
- Set `NODE_ENV=production`; Render supplies `PORT`.
- `CLIENT_ORIGIN` must be the exact HTTPS frontend origin, without a path (for example, `https://portfolio.example.com`).
- `PUBLIC_BASE_URL` is the public **frontend** origin used to form `/portfolio/:username` URLs.
- Set `MONGODB_URI`, `JWT_ACCESS_SECRET` (at least 32 random characters), all three Cloudinary settings, and the three `ADMIN_*` variables for the initial seed.
- Generate a dedicated Cloudinary production key. Uploads use the `portfolio-hub` folder; keep the secret out of source control.

After the service is deployed and MongoDB access is confirmed, run `npm run seed:admin` once from the Render Shell. The script is idempotent and refuses to create a second Admin. Verify the Admin can sign in, then remove `ADMIN_PASSWORD` from the running service environment and retain it only in an approved secret manager. Never put it in logs or a ticket.

The frontend and API use credentialed cookies. Production sets session and CSRF cookies as `Secure; SameSite=None`; CSRF double-submit tokens and exact Origin validation protect mutations. Vercel's and Render's default domains are different sites, and browsers with third-party cookies disabled may still block those cookies. For reliable production sessions, use custom frontend and API subdomains under the same registrable domain (for example, `portfolio.example.com` and `api.example.com`), and set the origins accordingly. Both must use HTTPS.

## Deploy frontend to Vercel

1. Import the repository into Vercel and set the project Root Directory to `frontend`.
2. Framework preset: Vite. Build command: `npm run build`; output directory: `dist`.
3. Set `VITE_API_BASE_URL` to the deployed API URL plus `/api/v1` (for example, `https://api.example.com/api/v1`). Vite variables are public build-time configuration; never put secrets in them.
4. Set the backend `CLIENT_ORIGIN` to the deployed frontend origin and `PUBLIC_BASE_URL` to that same frontend origin. Redeploy the backend after changing either value.
5. `frontend/vercel.json` rewrites SPA routes to `index.html`, so direct refreshes on `/portfolio/:username` resolve through React Router.

## Production smoke checks

Use a test account and non-sensitive sample data. Confirm, in order:

1. `GET /api/v1/health` reports `status: ok` and `database: connected`.
2. Frontend requests reach the API with credentials; Admin login works.
3. Admin creates a User; that User logs in and can only access their own records.
4. Create/edit portfolio sections, upload a small supported image/PDF, submit for review, and verify Admin approve/reject with feedback.
5. Confirm only an approved, published portfolio loads at the public URL. Verify private fields are absent.
6. Verify the share QR opens that public URL and export a PDF; inspect it for private data.
7. Switch English, Telugu, and Hindi; test direct route refreshes and at least one desktop and one mobile viewport.
8. Check Render logs, Atlas records, and Cloudinary assets without copying secrets into logs or screenshots.

The local backend suite is `cd backend; npm test`; frontend production compilation is `cd frontend; npm run build`. Manual real-device, Lighthouse, and live-provider verification must be recorded separately; a successful local build does not prove deployment.

## API overview

Base path: `/api/v1`.

- Health: `GET /health`
- Auth: `GET /auth/csrf`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- Admin: `/admin/dashboard`, `/admin/users` (list/create/detail/update/status/delete/reset-password), `/admin/portfolios` (list/detail/review/publish), `/admin/audit-logs`
- Current account: `/me/dashboard`, `/me/profile`, `/me/social-links`, `/me/language`, `/me/settings/password`, `/me/settings/public-visibility`, `/me/portfolio` (status/submit/share)
- Owner records: `/me/projects`, `/me/skills`, `/me/certificates`, `/me/education`, `/me/experiences`
- Uploads: `/me/uploads/profile-image`, `/me/uploads/resume`; project images and certificate files use their resource routes.
- Notifications: `/notifications`
- Public: `GET /public/portfolios`, `GET /public/portfolios/:username`, `GET /public/:username/resume`

Protected write requests require the session cookie, CSRF cookie/header, and the configured frontend Origin. Admin endpoints require the Admin role. User resource ownership is derived from the session.

## Backups, releases, and rollback

Before a release that changes models or data, create/verify an Atlas backup and retain the previous known-good Render deployment and Vercel deployment. Roll back by redeploying the previous backend and frontend versions; avoid destructive database migrations. Restore Atlas from a verified snapshot only when necessary, and coordinate application rollback with the restore point to prevent writes against an incompatible schema. Keep secrets in provider settings and rotate them independently if exposed.

## Current deployment state

No Atlas, Render, or Vercel production URLs or credentials were available during project preparation. The deployment manifests and instructions are prepared, but production deployment and end-to-end acceptance checks have not been performed. Do not treat this repository as deployed until the smoke checks above pass against the live URLs.
