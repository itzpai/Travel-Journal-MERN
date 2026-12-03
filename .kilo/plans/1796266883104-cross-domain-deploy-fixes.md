# Cross-Domain Deployment Fixes (Render + Vercel)

Make the Express/TS backend work correctly when the frontend (Vercel) and API (Render) run on different domains: cookie attributes, CORS allowlist, health check, plus the auth-flow bugs found during planning (user-approved scope) and the frontend API URL fix.

## Context

- Backend: `server/` (Express + TS, `npm run build` → `dist/server.js`). Deploys to Render as Node Web Service.
- Frontend: `client/` (Vite + React + axios). Dev uses Vite proxy `/api` → `localhost:5000` (vite.config.ts:11), so dev is same-origin. In production (Vercel → Render) requests are cross-site.
- Client sends cookies: axios instance sets `withCredentials: true` (client/src/lib/axios.ts:5).

## Confirmed decisions

1. Fix cookie attributes via a shared, `NODE_ENV`-driven options helper (production: `secure: true, sameSite: "none"`; dev: `secure: false, sameSite: "lax"` — dev is same-origin through the Vite proxy, so `lax` is correct).
2. Fix CORS with an explicit origin allowlist + `credentials: true` (env var `CORS_ORIGIN`, comma-separated).
3. Add `GET /health` route.
4. **Multer item is moot**: no route/controller uses multer; `TravelEntry.imageUrl` is an external URL string (TravelEntry.ts:50). Nothing writes to Render's disk. Optional cleanup: remove the unused dependency.
5. **User-approved scope additions**:
   - Fix refresh-token persistence bug (login sets cookie but never saves `user.refreshToken`, so `/auth/refresh-token` always 403s — authController.ts:92-101 vs authController.ts:143).
   - Fix expiry mismatch: refresh token `expiresIn: "15m"` (jwt.ts:12) vs 7-day cookie (authController.ts:100) → change to `"7d"`.
   - Frontend: axios baseURL from `VITE_API_BASE_URL` instead of hardcoded localhost (client/src/lib/axios.ts:4) and relative `/api` (client/src/utils/api.ts:5).

---

## Tasks

### 1. New file `server/src/utils/cookies.ts`

```ts
import type { CookieOptions } from "express";

export const REFRESH_COOKIE_NAME = "refreshToken";

const isProd = process.env.NODE_ENV === "production";

export const refreshCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

// No maxAge: express clearCookie sets a past `expires`, and a supplied
// maxAge would take precedence and re-create the cookie. Must mirror
// httpOnly/secure/sameSite so the browser actually deletes it.
export const clearRefreshCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
};
```

Note: browsers reject `SameSite=None` without `Secure`, so both are gated on `NODE_ENV=production` together.

### 2. `server/src/controllers/authController.ts`

- **login** (lines 92-101): persist the token, then set the cookie with the helper:
  ```ts
  user.refreshToken = refreshToken;
  await user.save();

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions);
  ```
  Remove the stale comments `//set new cookie only in production mode` (the cookie is set in all modes).
- **refreshToken** (lines 157-162): replace the inline options with `res.cookie(REFRESH_COOKIE_NAME, newRefreshToken, refreshCookieOptions)`.
- **All `res.clearCookie("refreshToken")` calls** (lines 177, 209, 217): replace with
  `res.clearCookie(REFRESH_COOKIE_NAME, clearRefreshCookieOptions)`.
- Import both helpers + `REFRESH_COOKIE_NAME` from `../utils/cookies`.

### 3. `server/src/utils/jwt.ts`

- Line 12: `expiresIn: "15m"` → `"7d"` for `generateRefreshToken` (matches cookie maxAge). Access token stays `"15m"`.

### 4. `server/src/server.ts` — CORS allowlist + credentials

Replace `app.use(cors())` (line 16) with:

```ts
const allowedOrigins = (process.env.CORS_ORIGIN ?? "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);
```

`credentials: true` is required because the client sends `withCredentials: true`; a wildcard `*` origin is incompatible with credentialed requests, hence the explicit list.

### 5. `server/src/server.ts` — health route

Add before the 404 catch-all (line 25):

```ts
app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", uptime: process.uptime() });
});
```

Render health check path: `/health`.

### 6. Frontend API base URL

- **`client/src/lib/axios.ts`** (line 4):
  ```ts
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api",
  ```
- **`client/src/utils/api.ts`** (line 5):
  ```ts
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "/api",
  ```
  (Dev fallback keeps the Vite-proxy behavior.)
- **New file `client/src/vite-env.d.ts`** (missing; needed for `import.meta.env` typing under `tsc`):
  ```ts
  /// <reference types="vite/client" />

  interface ImportMetaEnv {
    readonly VITE_API_BASE_URL?: string;
  }
  ```
- **New file `client/.env.example`**: `VITE_API_BASE_URL=http://localhost:3000/api` (document-only; `client/.env` already has this value).

Note: Vite env vars are build-time — changing `VITE_API_BASE_URL` requires a rebuild/redeploy.

### 7. `server/.env.example` — document new var

Append `CORS_ORIGIN=http://localhost:3000`.

### 8. (Optional) Remove unused multer

`multer` and `@types/multer` are unreferenced anywhere in `server/src`. Remove both from `server/package.json` (multer 1.x also has published advisories). Skip if you prefer zero dependency churn.

---

## Deployment configuration (Render / Vercel, after merge)

| Where | Var | Value |
|---|---|---|
| Render | `NODE_ENV` | `production` (drives cookie `secure`/`sameSite`) |
| Render | `CORS_ORIGIN` | `https://<your-frontend-domain>` (comma-separated for multiple) |
| Render | existing | `MONGODB_LOCAL_URI`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `EMAIL_USER`, `EMAIL_PASS`; do NOT set `PORT` (auto-injected) |
| Render | Health Check Path | `/health` |
| Vercel | `VITE_API_BASE_URL` | `https://<render-service>.onrender.com/api` |

## Known issues — explicitly out of scope

- `register` returns no token/cookie, but `AuthContext.register` reads `payload.token` (AuthContext.tsx:29) → sets `Bearer undefined`. Users effectively must log in after registering.
- `client/src/utils/api.ts` never attaches the Authorization header (separate axios instance from `lib/axios.ts`), so its `createEntry/updateEntry` calls 401 for protected routes.
- Vercel preview deployments get extra `*.vercel.app` origins; add them to `CORS_ORIGIN` manually if needed (no regex matching).
- Dockerfile/docker-compose untouched (dev proxy flow unchanged).

## Validation

1. `server`: `npm run type-check` && `npm run build`
2. `client`: `npm run build` (runs `tsc && vite build` — validates vite-env.d.ts)
3. Dev smoke test: `npm run dev` in both; log in via UI, then reload the page — the session must persist (validates the refresh-token persistence fix; previously always 403).
   - `curl -i -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" -d '{"email":"...","password":"..."}'` → `Set-Cookie: refreshToken=...; HttpOnly; SameSite=Lax`
   - `curl -i http://localhost:5000/health` → 200
4. Post-deploy (Vercel site, browser DevTools): login → cookie shows `SameSite=None; Secure` on the Render domain; page reload keeps the session; Network tab preflight `OPTIONS` returns `Access-Control-Allow-Credentials: true` and the Vercel origin; `https://<render>/health` → 200.

## Rollout notes

- Existing users' DB refresh tokens are 15m-issued; they'll simply re-login once after deploy. No data migration needed.
- CORS restriction only affects browser origins with credentials; curl/Postman are unaffected.
