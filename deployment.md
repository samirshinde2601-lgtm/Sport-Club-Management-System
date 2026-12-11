# SPORTIFY Deployment and Operations Guide

This guide covers SPORTIFY's local seed mode, remote API mode, production builds, and Vercel deployment. SPORTIFY is a Vite + React single page app. It contains no database schema or backend server; a future API can be hosted separately.

## 1. Prerequisites

- Node.js 20.19 or newer (the project currently uses Node 26.15).
- npm (the project currently uses npm 11.21).
- A GitHub account and Vercel account for deployment.
- No backend is needed for seed mode.
- A deployed REST API is needed only when `VITE_ENABLE_SEED_DATA=false`.

Check versions with `node --version` and `npm --version`.

## 2. Install and run locally

From the project directory:

```bash
npm install
copy .env.example .env
npm run dev
```

Open the local address Vite prints (usually `http://localhost:5173`). PowerShell users can also use `Copy-Item .env.example .env`. Add local configuration to `.env` before testing account features.

## 3. Environment variables

| Variable | Purpose | Local example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Base URL for your separately hosted backend | `https://api.example.com/api` |
| `VITE_API_TIMEOUT_MS` | Timeout for the centralized club API client | `10000` |
| `VITE_ENABLE_SEED_DATA` | `true` uses local seed data and disables API calls; `false` enables remote API mode | `true` |

Vite embeds `VITE_*` values in public browser assets. Never put database passwords, signing secrets, private API tokens, or other server credentials in these variables. Keep backend secrets on the backend host.

## 4. Configure the future backend

Seed mode requires no backend setup. For API mode, deploy your own REST API, add its base URL as `VITE_API_BASE_URL`, and allow the Vercel site origin in the backend's CORS configuration. Implement the endpoint contract in section 5, including auth and profile routes if you want the account pages enabled. Database credentials and authorization checks stay server-side.

## 5. Dashboard API and sample data

The app's `src/services/apiClient.js` centralizes JSON requests, bearer authorization, multipart `FormData`, timeout and cancellation, HTTP errors, and user-readable network/CORS failures. `src/config/api.js` centralizes API settings and endpoint paths. `src/services/dashboardService.js` and `src/services/userService.js` are examples of service modules.

When `VITE_ENABLE_SEED_DATA=true`, the dashboard uses the sample values in `src/data/seedData.js` and labels them **SAMPLE DATA**. When false, the app requests `GET {VITE_API_BASE_URL}/dashboard/overview`. The API should return a JSON object with these fields:

```ts
type DashboardOverview = {
  totalPlayers: number;
  activeMemberships: number;
  sportsActivities: number;
  trainingSessions: number;
  playersChange?: string;
  membershipsChange?: string;
  newSessions?: number;
  sportsCount: number;
};
```

The dashboard intentionally shows an error/retry state if API mode is selected but the backend is unavailable and an empty state if no statistic values are returned. It does not silently switch to seed numbers. Configure the live API base URL and CORS allowlist on your API server. Auth and profile endpoints are centrally declared and need corresponding backend implementations before API-mode account features can be used.

Reserved backend routes are `GET /dashboard/overview`, `POST /auth/signup`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /users/me`, and `PATCH /users/me`. Auth responses use `{ "session": { "access_token": "…", "user": {} }, "profile": {} }` (signup may return a message instead if email confirmation is pending). Private routes receive `Authorization: Bearer <access_token>`. No server implementation is included; configure these routes on your own backend before turning seed mode off.

## 6. Contact form behavior

The contact form currently validates required fields and email/phone format in the browser. It does not persist or send enquiry data because this project has no enquiry endpoint or backend integration. The UI explains this after validation. Connect a server-side endpoint before collecting and storing enquiries; do not put database credentials in frontend code.

## 7. Seed data policy

Set `VITE_ENABLE_SEED_DATA=true` to use the local seed dataset. The app makes no API calls in this mode. Set it to `false` to use the deployed backend. This switch works in Vercel too. Since Vite values are baked into the build, redeploy after changing environment values. API mode never falls back to seed figures after an error.

## 8. Build and preview

```bash
npm run build
npm run preview
```

Vite writes production output to `dist/`. `npm run preview` serves that build locally so you can inspect it before deployment. The `build` script uses `vite build`; `npm run dev` starts the development server.

## 9. Automated checks

Run `npm run build` before each release. This project currently has no `test` or lint script. No automated browser/mobile test suite is included; manually test the routes, form, responsive breakpoints, authentication, and live API from a browser using the checklist below. `npm audit` checks the locked dependency tree when registry access is available.

## 10. Route behavior and custom 404

The app uses hash routes for auth (`#login`, `#signup`, `#forgot-password`, `#reset-password`, `#dashboard`) and section anchors for the landing page. Unknown hash fragments and unknown pathname routes show a SPORTIFY 404 screen. `vercel.json` rewrites page paths to the SPA entry so the React route handler can render the custom 404. Confirm static assets and direct refreshes on the deployed site after every routing/config change.

## 11. Push the project to GitHub

1. Create an empty GitHub repository.
2. In a terminal at the project root, run `git status` and confirm `.env`, `node_modules`, `dist`, and `.vercel` are ignored.
3. Stage and commit the intended source files: `git add .`, then `git commit -m "Prepare SPORTIFY for deployment"`.
4. Add the repository remote and push the active branch using the commands GitHub shows for the new repository (`git remote add origin ...`, `git push -u origin main`).
5. Keep `.env` local. Never commit secrets or real member data.

If the repository already has a remote or a different default branch, inspect `git remote -v` and `git branch --show-current` before adding or pushing.

## 12. Deploy with Vercel

1. Import the GitHub repository in Vercel and select the correct project root.
2. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`. Install command: `npm install` (or `npm ci` for a clean lockfile install).
3. Add `VITE_ENABLE_SEED_DATA=true` in Vercel Project Settings → Environment Variables for the no-backend seed deployment. To enable live mode, set it to `false` and set `VITE_API_BASE_URL` to the deployed backend's HTTPS URL.
4. Deploy a preview first. In seed mode, test the dashboard, navigation, and mobile layout; test sign-in/profile routes only if API mode and the corresponding backend endpoints are enabled.
5. Promote the verified commit to production. A change to environment variables requires a new deployment.

Do not add backend secrets or private API tokens to frontend environment variables or the source tree.

## 13. Add a custom domain

In Vercel Project Settings → Domains, add the domain and follow Vercel's current DNS instructions at the domain registrar. Wait for DNS/TLS verification, then add the HTTPS frontend origin to your backend's CORS allowlist if using API mode.

## 14. CORS and API security

In API mode, the backend must allow the exact production origin and required methods/headers (`Authorization`, `Content-Type`, and preflight `OPTIONS`). Do not use wildcard origins with credentials. Validate authorization and ownership server-side on every private endpoint. The browser API client is not a security boundary. Seed mode uses same-origin local data and needs no CORS/API setup.

## 15. Authentication and session security

Use HTTPS in production, short practical access-token lifetimes, and working refresh/revocation behavior in the backend. Browser storage is exposed to scripts running on the origin, so prevent XSS, keep dependencies updated, and avoid sensitive profile data. Seed mode disables authentication and is for local/demo use only.

## 16. Performance and assets

The site currently loads some photography from Unsplash and one Kabaddi image from Wikimedia over the network. This means image availability and licensing/terms depend on those providers. For a high-reliability launch, review image source terms, download/optimize appropriately licensed assets, and test loading on slow mobile connections. Use lazy loading for below-the-fold images and inspect the built bundle in Vercel preview.

## 17. Responsive manual QA checklist

Test a wide desktop, a tablet around the 720–1000px breakpoints, and a narrow mobile viewport (320–390px). Check navigation menu open/close, hero height, sports cards, equal-height membership cards, the player banner, contact form, footer columns, dialogs, and horizontal overflow. Test keyboard focus and reduced-motion preferences where applicable.

## 18. Release checklist

- `npm run build` succeeds from a clean checkout.
- `npm audit` output is reviewed; high/critical findings are investigated.
- `.env` and credentials are not committed.
- The seed-data toggle is explicitly set for the intended deployment mode.
- API URL, CORS, authentication and response shape are verified.
- Contact-form persistence expectation is clear to users.
- Preview is checked on desktop and mobile before production promotion.
- 404, direct refresh, login, password reset and logout are tested on the deployed domain.

## 19. Troubleshooting

- **`npm run build` fails:** confirm Node is 20.19+; run `npm install`; read the first Vite/JSX error and fix that source location.
- **Seed data is not showing:** set `VITE_ENABLE_SEED_DATA=true` in `.env` or Vercel and restart/redeploy.
- **Dashboard API error:** confirm seed mode is `false`, the API URL is correct and reachable over HTTPS, and the backend allows the Vercel origin through CORS.
- **Sign-in or profile request fails:** check that API mode is enabled and the corresponding backend auth/profile endpoints are implemented.
- **404 on a valid page refresh:** verify `vercel.json` is deployed and the Vercel output directory is `dist`.
- **Images are missing:** check provider availability and browser network/privacy blocking; consider hosting reviewed local assets.

## 20. Rollback and maintenance

Vercel Deployments lets you promote a previous successful deployment. For a code rollback, revert the problematic commit and push the revert so Git history stays clear. Review dependency advisories regularly, update with a lockfile, run a production build and preview, and redeploy. Rotate any credential that was ever committed; deleting it from a later commit is not enough.

## 21. Current integration limits

This repository has no backend, payment processor, enquiry submission endpoint, or automated browser tests. In seed mode, the dashboard uses the local sample dataset with no network request. In API mode, you supply the separately deployed backend. Account pages are wired to centrally configured future endpoints and are disabled in seed mode. No external service deployment has been performed by this guide.

## 22. Project structure and detected stack

- `src/main.jsx`: landing page, section navigation, hash routes, auth orchestration.
- `src/AuthView.jsx`, `src/auth.css`: sign in, registration, reset, and member dashboard UI.
- `src/style.css`: responsive SPORTIFY design system and homepage styling.
- `src/config/api.js`: client-safe API settings and endpoint paths.
- `src/services/`: reusable API transport plus dashboard/profile services.
- `src/data/seedData.js`: isolated dashboard demo data.
- `src/components/`: club dashboard overview and runtime error boundary.
- `src/services/authService.js`: future backend authentication/profile endpoint wrappers.
- `index.html`: Vite document entry; `package.json` and `package-lock.json`: npm setup.

Detected stack: React 19.3.1, Vite 8.4.2, `@vitejs/plugin-react` 6.3.1, JavaScript/JSX, CSS, npm lockfile v3, Node.js 20.19+. No UI framework, server-side rendering layer, backend, or automated test framework is present. The API client is frontend-only and photography is externally hosted. The dependency tree was checked with `npm ls --depth=0`; all four declared packages resolve to their locked versions. The registry-backed `npm audit` check for the previous audit completed with **0 vulnerabilities**. No API/backend dependency is required for seed mode.

## 23. Future code updates and automatic deployments

Create a feature branch for larger changes, run `npm run build`, inspect the changes, then commit and push. A push to a non-production branch connected to Vercel creates a Preview Deployment. Verify that preview before merging. A push to the configured production branch triggers Vercel's production build/deploy automatically. Typical update commands:

```bash
git add .
git commit -m "Update SPORTIFY"
git push origin main
```

Use the repository's actual production branch name if it is not `main`. Verify the Vercel deployment status and smoke-test the live URL after the build completes.

## 24. Backend integration path

For a static Vercel deployment with sample dashboard content, set `VITE_ENABLE_SEED_DATA=true`; no API server or database is needed. To switch to live mode later, deploy your backend separately, set `VITE_ENABLE_SEED_DATA=false`, set `VITE_API_BASE_URL` to its HTTPS base URL, configure backend CORS for the Vercel domain, and redeploy. Implement the documented dashboard/auth/profile endpoints and authorization on the server. Redeploy after changing frontend environment variables.

## 25. Project audit and production maintenance checklist

The current production build is a static Vite bundle (no SSR or server functions required). Vercel's Vite preset uses `npm run build` and `dist`; Node 20.19+ is compatible with the locked Vite 8 toolchain. The SPA rewrite is included for custom client-side 404 rendering. `npm audit` should be rerun after lockfile changes and regularly thereafter. Before each production release: build, review dependency advisories, verify the seed toggle and public frontend variables, check preview routes on desktop/mobile, test dashboard loading/retry behavior, confirm no secrets or member data are staged, and retain a known-good Vercel deployment for rollback.
