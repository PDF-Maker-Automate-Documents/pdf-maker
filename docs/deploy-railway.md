# Deploy on Railway

Use this guide when a user asks to deploy PDF Maker to Railway. The upstream repo does not ship a Railway template or a deploy button. Create the project in the Railway dashboard, or with the user's Railway account, and follow the steps below.

This path runs three services from `PDF-Maker-Automate-Documents/pdf-maker`: MongoDB, the API, and the web dashboard.

## What you need

- A Railway account that can deploy from GitHub
- Access to `https://github.com/PDF-Maker-Automate-Documents/pdf-maker` or the user's fork
- `CONVERTAPI_SECRET` from [ConvertAPI](https://www.convertapi.com/)
- A `JWT_SECRET` of at least 16 characters. Generate one with `openssl rand -hex 32`

Google Docs is optional on the first deploy. Leave it off until OAuth is ready.

## Current app limits

- `apps/api/Dockerfile` and `apps/web/Dockerfile` both need the repo root as the Docker build context. They copy `packages/` and the root lockfile.
- The API reads `PORT` and defaults to `4000`. Railway injects `PORT`. Keep the API listening on that value. The Dockerfile `EXPOSE 4000` is the fallback if Railway maps that port.
- The web image serves nginx on port `80`.
- The web Dockerfile declares `ARG VITE_API_URL`. Railway Dockerfile builds only see a variable at build time when that `ARG` exists. `VITE_API_URL` must be set on the web service before the image builds.
- If `VITE_API_URL` is unset, the image defaults to `http://localhost:4000`.
- `WEB_ORIGIN` defaults to `http://localhost:5173`. `PUBLIC_BASE_URL` defaults to `http://localhost:4000`.
- Production refuses to start without `CONVERTAPI_SECRET`. If `DOCS_DRIVER=google` (the default), production also needs Google OAuth credentials or Workspace domain-wide delegation.
- Default storage is local disk. On Railway that is durable only when a volume is mounted at `DATA_DIR`.
- The dashboard and API get different public domains. CORS uses `WEB_ORIGIN`. Dashboard login stores a Bearer token in `localStorage` and sends `Authorization: Bearer`. Session cookies are `SameSite=Lax`, so do not rely on the cookie across the two Railway domains.
- There is no committed `railway.toml`. New Railway services should use dashboard settings, not Config as Code.

## Create the project

1. Open [https://railway.com/new](https://railway.com/new).
2. Create an empty project.
3. Add MongoDB from the Railway database templates. Wait until it is running.
4. Add a volume on the MongoDB service mounted at `/data/db` if the template did not already attach one.
5. Add a service from the GitHub repo for the API.
6. Add a second service from the same GitHub repo for the web app.
7. Name the services so the API variables can reference MongoDB. The examples below assume the database service is named `MongoDB`.

Do not deploy the repo root as one Node service. The root `package.json` has no production start command for the full stack.

## API service

Settings:

- Source: the GitHub repo
- Root Directory: `/` so the Docker build can see `packages/`
- Dockerfile path: `apps/api/Dockerfile`
- Health check path: `/health`
- Public networking: generate a domain

Attach a volume to the API service and mount it at `/data`.

API variables:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | `${{MongoDB.MONGO_URL}}/pdfmaker` |
| `JWT_SECRET` | long random value, not the `.env.example` placeholder |
| `CONVERTAPI_SECRET` | ConvertAPI secret |
| `STORAGE_DRIVER` | `local` |
| `DATA_DIR` | `/data` |
| `DOCS_DRIVER` | `none` |
| `ALLOW_PUBLIC_SIGNUP` | `false` |
| `ALLOW_DEMO_USER` | `false` |
| `EMAIL_DRIVER` | `console` |
| `WEB_ORIGIN` | `https://<web-domain>` |
| `PUBLIC_BASE_URL` | `https://<api-domain>` |

If `${{MongoDB.MONGO_URL}}` already includes a database path or query string, append `/pdfmaker` in the place MongoDB expects, and keep `authSource=admin` when the Railway MongoDB user is the root user.

Railway sets `PORT`. Do not override it unless the public domain is mapped to a fixed port.

The API image starts with `NODE_ENV=production`. Production still needs `CONVERTAPI_SECRET` and, unless `DOCS_DRIVER=none`, Google credentials.

## Web service

Settings:

- Source: the same GitHub repo
- Root Directory: `/`
- Dockerfile path: `apps/web/Dockerfile`
- Public networking: generate a domain
- Public port: `80`

Web variables:

| Variable | Value |
| --- | --- |
| `VITE_API_URL` | `https://<api-domain>` |

Optional:

| Variable | Value |
| --- | --- |
| `VITE_DOCS_URL` | docs URL for the top bar |
| `VITE_GITHUB_URL` | GitHub URL for the top bar |

`VITE_API_URL` is a Docker build argument. After the API domain exists, set `VITE_API_URL` and rebuild the web service. Changing it only at runtime does not update the already built dashboard.

## Wire the public URLs

Railway assigns domains after the services exist. Then:

1. Copy the web domain, for example `pdf-maker-web.up.railway.app`.
2. Copy the API domain, for example `pdf-maker-api.up.railway.app`.
3. Set API `WEB_ORIGIN=https://<web-domain>`.
4. Set API `PUBLIC_BASE_URL=https://<api-domain>`.
5. Set web `VITE_API_URL=https://<api-domain>`.
6. Redeploy the API if it booted with localhost origins.
7. Rebuild the web service so the new `VITE_API_URL` is baked in.

Use `https` and no trailing slash. `WEB_ORIGIN` must match the browser origin of the dashboard exactly.

## Verify

1. Open `https://<api-domain>/health`. Expect `{"ok":true}`.
2. Open `https://<api-domain>/docs` and confirm the API docs load.
3. Open `https://<web-domain>`. Register the first owner account. An empty database still allows that first register when `ALLOW_PUBLIC_SIGNUP=false`.
4. Sign in, create an HTML template, and generate a PDF. Preview works without ConvertAPI. `POST /v1/pdf` does not.
5. Create an API key and call the API:

```bash
curl -X POST https://<api-domain>/v1/pdf \
  -H "x-api-key: YOUR_KEY" \
  -H "content-type: application/json" \
  -d '{"templateId":"...","data":{"customer_name":"Ada"},"output":"url"}'
```

If `output` is `url`, fetch the returned file URL with the same `x-api-key`.

6. Confirm a second register is rejected.
7. Redeploy the API and confirm templates and PDFs are still there. If files disappeared, the `/data` volume is missing or `DATA_DIR` is not `/data`.

Do not seed `demo@example.com` / `password123`. That account is for local use only.

## Persist data

Keep both volumes:

- MongoDB volume at `/data/db`
- API volume at `/data`

If you switch the API to S3, set `STORAGE_DRIVER=s3` plus the `S3_*` values from [Self-hosting](self-hosting.md), and persist the bucket instead of the API volume.

## Google Docs later

HTML hosting can stay on `DOCS_DRIVER=none`. To enable Google Docs:

1. Follow [Google Docs setup](google-docs.md).
2. Set `DOCS_DRIVER=google`.
3. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_API_KEY`.
4. Add authorized redirect URI `https://<api-domain>/v1/google/callback`.
5. Add authorized JavaScript origin `https://<web-domain>`.
6. Redeploy the API, then connect Google from dashboard **Settings**.

The dashboard starts OAuth with `POST /v1/google/connect` and the Bearer token. Prefer user OAuth. Domain-wide delegation needs the service-account JSON mounted into the API container, with `GOOGLE_SERVICE_ACCOUNT_FILE` pointing at that in-container path.

## Common failures

| Symptom | What to check |
| --- | --- |
| Docker build cannot find `packages/` | Root Directory is not `/`, or the Dockerfile path is wrong |
| API exits on boot | `JWT_SECRET`, `MONGODB_URI`, `CONVERTAPI_SECRET`, Google vars when `DOCS_DRIVER=google` |
| API cannot reach MongoDB | `MONGODB_URI` reference, database name, and `authSource=admin` |
| Dashboard calls localhost | web image was built without the real `VITE_API_URL` |
| Browser CORS error | `WEB_ORIGIN` does not exactly match `https://<web-domain>` |
| Login appears to succeed, later calls fail | dashboard origin is talking to the wrong API URL, or the Bearer token was not stored |
| PDF files disappear after redeploy | API volume is missing |
| Web domain shows nginx 502 | public port is not `80` |
| API domain has no response | service is not listening on Railway `PORT`, or the domain maps to the wrong port |

## Optional later: Railway template

A published Railway template can power a one-click Deploy on Railway button. This repo does not have that template yet.

If a maintainer later publishes one:

1. Deploy this three-service project until the verify steps pass.
2. Convert that project into a Railway template.
3. Publish the template and copy the template code.
4. Only then add the official button that points at `https://railway.com/new/template/<code>`.

Do not invent a template code. Until a real published URL exists, deploy with the dashboard steps in this guide.

## Agent checklist

- Follow this file when the user asks to deploy to Railway.
- Create MongoDB, API, and web as separate services.
- Use the existing Dockerfiles with repo-root context.
- Do not invent secrets, domains, or a Railway template URL.
- Do not commit `.env`, keys, or service-account JSON.
- Do not seed the demo user.
- Keep `ALLOW_PUBLIC_SIGNUP=false` and `ALLOW_DEMO_USER=false` on a public deploy.
- Set `DOCS_DRIVER=none` unless the user already has Google credentials.
- Mount the API volume at `/data` and set `DATA_DIR=/data`.
- After domains exist, set `WEB_ORIGIN`, `PUBLIC_BASE_URL`, and `VITE_API_URL`, then rebuild web.
- Verify `/health`, first register, and one PDF generation.
- Do not add a README deploy button unless a real published template URL exists and the user asks for it.
