# Deploy on Vercel

Use this guide when a user asks to deploy PDF Maker to Vercel. The upstream repo does not ship Vercel project files or a deploy button. Apply the settings below on the user's Vercel project or fork.

This path puts the dashboard and API on one Vercel project and one origin. MongoDB Atlas and S3 are required. Local disk storage does not persist on Vercel.

## What you need

- A Vercel account that can import `https://github.com/PDF-Maker-Automate-Documents/pdf-maker` or the user's fork
- MongoDB Atlas, or another MongoDB URI reachable from Vercel
- An S3 bucket, or an S3-compatible bucket, plus access keys
- `CONVERTAPI_SECRET` from [ConvertAPI](https://www.convertapi.com/)
- A `JWT_SECRET` of at least 16 characters. Generate one with `openssl rand -hex 32`

Google Docs is optional on the first deploy. Leave it off until OAuth is ready.

## Current app limits

Read these before changing dashboard settings:

- The repo is a pnpm monorepo. `apps/web` is the Vite dashboard. `apps/api` is the Express API. There is no committed `vercel.json`.
- The API entry is `apps/api/src/index.ts`. It loads config, connects MongoDB, and calls `app.listen()`. It does not export the Express app, and Vercel will not auto-detect that file from the repo root.
- Workspace packages live in `packages/` and export from `dist/`. The API and web builds must compile those packages first: `pnpm --filter @pdf-maker/api... build` and `pnpm --filter @pdf-maker/web... build`.
- If `VITE_API_URL` is unset, the dashboard calls `http://localhost:4000`. A Vercel build must set `VITE_API_URL` to the public deployment origin.
- `WEB_ORIGIN` defaults to `http://localhost:5173`. `PUBLIC_BASE_URL` defaults to `http://localhost:4000`. Both must be set to the public deployment origin.
- Production refuses to start without `CONVERTAPI_SECRET`. If `DOCS_DRIVER=google` (the default), production also needs Google OAuth credentials or Workspace domain-wide delegation.
- Default `STORAGE_DRIVER=local` writes to `DATA_DIR`. That filesystem is ephemeral on Vercel.
- Session cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production. Same-origin hosting keeps those cookies on one site. The dashboard also stores the login token in `localStorage` and sends `Authorization: Bearer`.
- Image uploads accept up to 8 MB. Vercel request bodies are smaller than that on the default function limit, so large uploads can fail.
- HTML PDF generation calls ConvertAPI and can take longer than a short function timeout.
- `GET /v1/files/*` requires the same session or API key as the rest of `/v1`.

## Environment variables

Set these on the Vercel project for Production, and for Preview if you use preview URLs. Do not commit them.

| Variable | First-deploy value |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Atlas URI, including the database name, for example `mongodb+srv://.../pdfmaker` |
| `JWT_SECRET` | long random value, not the `.env.example` placeholder |
| `CONVERTAPI_SECRET` | ConvertAPI secret |
| `STORAGE_DRIVER` | `s3` |
| `S3_BUCKET` | bucket name |
| `S3_REGION` | bucket region |
| `S3_ACCESS_KEY_ID` | access key |
| `S3_SECRET_ACCESS_KEY` | secret key |
| `S3_ENDPOINT` | only for S3-compatible stores |
| `S3_PUBLIC_BASE_URL` | optional public object base URL |
| `DOCS_DRIVER` | `none` |
| `ALLOW_PUBLIC_SIGNUP` | `false` |
| `ALLOW_DEMO_USER` | `false` |
| `EMAIL_DRIVER` | `console` |
| `WEB_ORIGIN` | `https://<deployment-host>` |
| `PUBLIC_BASE_URL` | `https://<deployment-host>` |
| `VITE_API_URL` | `https://<deployment-host>` |

`VITE_API_URL` is baked into the dashboard at build time. After you know the production URL, set all three origin variables to that same origin, with `https` and no trailing slash, then redeploy.

On a preview deployment, use that preview origin instead of the production origin. A preview built with the production `VITE_API_URL` will call production.

Atlas must accept connections from Vercel. For a first deploy, allow the Atlas network rule that Vercel needs, often `0.0.0.0/0` unless you have a tighter allowlist.

## Project settings

Import the GitHub repo at [https://vercel.com/new](https://vercel.com/new). Use the repo root, not `apps/web` or `apps/api` alone. Workspace packages sit outside those app folders.

Suggested project settings:

- Framework Preset: Other, unless you add a root `vercel.json` that defines the services
- Node.js: 22
- Install command: `pnpm install --frozen-lockfile`
- Root directory: repo root

The API must be reachable at `/v1`, `/docs`, `/health`, and `/openapi.json`. The dashboard must own every other path, including client routes such as `/login` and `/templates/:id/html`.

Because those files are not in the upstream repo, add the missing Vercel config on the user's deploy copy or in the Vercel dashboard for that project. Two workable layouts:

1. One project with Vercel Services: a Vite service rooted in a way that can still install the pnpm workspace, and an Express service that can import the built workspace packages. Public rewrites send `/v1/*`, `/docs`, `/docs/*`, `/health`, and `/openapi.json` to the API, then send `/*` to the dashboard. The Vite service needs an SPA fallback to `/index.html`.
2. One Express project at the repo root that serves the built dashboard and the API from the same origin.

Do not set the Vercel Root Directory to `apps/api` or `apps/web`. That drops the rest of the workspace.

If the API still only starts through `listen()` in `apps/api/src/index.ts`, confirm that the Vercel project actually invokes that built server, or add a root entry on the user's fork that boots the same app. Keep `listen()` for local, Docker, and Railway.

Raise the API function `maxDuration` so ConvertAPI can finish. Start with 60 seconds, and use the plan maximum if jobs still time out.

## First deploy

1. Create the Atlas database and S3 bucket.
2. Import the repo into Vercel.
3. Add the environment variables above. Leave `WEB_ORIGIN`, `PUBLIC_BASE_URL`, and `VITE_API_URL` empty only until the first URL exists.
4. Apply the project settings and routing so the dashboard and API share one origin.
5. Deploy.
6. Copy the production origin, for example `https://pdf-maker.example.vercel.app`.
7. Set `WEB_ORIGIN`, `PUBLIC_BASE_URL`, and `VITE_API_URL` to that origin.
8. Redeploy so the dashboard rebuilds with the real API URL.

## Verify

1. Open `https://<deployment-host>/health`. Expect `{"ok":true}`.
2. Open `https://<deployment-host>/docs` and confirm the API docs load.
3. Open the dashboard origin. Register the first owner account. An empty database still allows that first register when `ALLOW_PUBLIC_SIGNUP=false`.
4. Sign in, create an HTML template, and generate a PDF. Preview works without ConvertAPI. `POST /v1/pdf` does not.
5. Create an API key and call the API:

```bash
curl -X POST https://<deployment-host>/v1/pdf \
  -H "x-api-key: YOUR_KEY" \
  -H "content-type: application/json" \
  -d '{"templateId":"...","data":{"customer_name":"Ada"},"output":"url"}'
```

If `output` is `url`, fetch the returned file URL with the same `x-api-key`.

6. Confirm a second register is rejected.
7. Confirm the generated PDF is still available after a new deployment. If it is gone, storage is still local.

Do not seed `demo@example.com` / `password123`. That account is for local use only.

## Google Docs later

HTML hosting can stay on `DOCS_DRIVER=none`. To enable Google Docs:

1. Follow [Google Docs setup](google-docs.md).
2. Set `DOCS_DRIVER=google`.
3. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_API_KEY`.
4. Add authorized redirect URI `https://<deployment-host>/v1/google/callback`.
5. Add authorized JavaScript origin `https://<deployment-host>`.
6. Redeploy, then connect Google from dashboard **Settings**.

The dashboard starts OAuth with `POST /v1/google/connect` and the Bearer token. Prefer user OAuth on Vercel. Domain-wide delegation needs a service-account JSON file on disk, which is a poor fit for Vercel functions.

## Common failures

| Symptom | What to check |
| --- | --- |
| API exits on boot | `JWT_SECRET` length, `MONGODB_URI`, `CONVERTAPI_SECRET`, and Google vars when `DOCS_DRIVER=google` |
| Dashboard calls localhost | `VITE_API_URL` was unset at build time. Set it and redeploy |
| Browser CORS error | `WEB_ORIGIN` does not exactly match the dashboard origin |
| Login works, later requests fail | cookies or Bearer token missing; confirm HTTPS because production cookies are `Secure` |
| PDF URL 404 after redeploy | `STORAGE_DRIVER` is still `local` |
| Upload fails | file larger than the Vercel body limit |
| `/health` returns the dashboard HTML | API rewrites are missing or ordered after the SPA fallback |
| Client route 404 | Vite SPA fallback to `/index.html` is missing |
| Mongo timeout | Atlas network access does not allow Vercel |

## Agent checklist

- Follow this file when the user asks to deploy to Vercel.
- Do not invent secrets, bucket names, or Atlas URIs.
- Do not commit `.env`, keys, or service-account JSON.
- Do not seed the demo user.
- Keep `ALLOW_PUBLIC_SIGNUP=false` and `ALLOW_DEMO_USER=false` on a public deploy.
- Set `DOCS_DRIVER=none` unless the user already has Google credentials.
- Use `STORAGE_DRIVER=s3`. Do not use local disk on Vercel.
- Put the dashboard and API on one origin, and set `VITE_API_URL`, `WEB_ORIGIN`, and `PUBLIC_BASE_URL` to that origin.
- After a successful deploy, verify `/health`, first register, and one PDF generation.
- Do not add a README deploy button unless the user asks for one later.
