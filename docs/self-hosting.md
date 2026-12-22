# Self-hosting

Platform deploys: [Vercel](deploy-vercel.md) and [Railway](deploy-railway.md).

## Local

```bash
cp .env.example .env
# set JWT_SECRET; add CONVERTAPI_SECRET and/or Google OAuth credentials for the PDF types you need
pnpm install
pnpm setup
docker compose up -d mongo
pnpm --filter @pdf-maker/api seed
pnpm dev
```

- Web: http://localhost:5173
- API: http://localhost:4000
- Docs: http://localhost:4000/docs

`JWT_SECRET` is required. Generate one with `openssl rand -hex 32`. HTML PDF generation needs `CONVERTAPI_SECRET`. Google Docs PDF generation needs Google OAuth (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) or Workspace domain-wide delegation. See [Google Docs setup](google-docs.md). S3 and SMTP are optional.

Demo user after seed: `demo@example.com` / `password123`. That account is for local use only.

## Docker

```bash
cp .env.example .env
docker compose up --build
```

Compose starts Mongo, the API, and the web app. It does **not** seed the demo user. After the stack is up, register at http://localhost:5173 or run the seed command against the same MongoDB if you want the local demo account.

The web image is built with `VITE_API_URL=http://localhost:4000`. A public deploy must rebuild the web image with the real API URL.

## Google Docs

Follow [Google Docs setup](google-docs.md) for OAuth, Picker, test users, and optional Workspace domain-wide delegation.

In production, the OAuth redirect URI is `${PUBLIC_BASE_URL}/v1/google/callback` unless `GOOGLE_REDIRECT_URI` is set. Add `${WEB_ORIGIN}` as an authorized JavaScript origin. Optionally set `GOOGLE_TOKEN_SECRET`; otherwise the API encrypts refresh tokens with `JWT_SECRET`.

Domain-wide delegation JSON must be readable by the API process. Inside Docker, that means mounting it into the API container. For HTML-only hosting, set `DOCS_DRIVER=none`.

## ConvertAPI

HTML templates need `CONVERTAPI_SECRET`. Preview does not call ConvertAPI; PDF generation does.

## Secrets

Never commit `.env`, PEM files, or service-account JSON. CI runs gitleaks.

## Production

The local recipe is not enough for a public server. For hosted platforms, follow [Deploy on Vercel](deploy-vercel.md) or [Deploy on Railway](deploy-railway.md).

### Secrets and URLs

- Replace `JWT_SECRET` with a long random value. Do not reuse the `.env.example` placeholder.
- Set `NODE_ENV=production`.
- Set `WEB_ORIGIN` to the dashboard origin, for example `https://pdf.example.com`.
- Set `PUBLIC_BASE_URL` to the public API URL, for example `https://api.example.com`. PDF and upload URLs are built from this value.
- Rebuild the web image with `VITE_API_URL` set to that same public API URL.

### HTTPS and reverse proxy

Put the web app and API behind HTTPS. Session cookies are marked `Secure` when `NODE_ENV=production`, so login will fail on plain HTTP.

Terminate TLS at a reverse proxy (nginx, Caddy, or a cloud load balancer) and forward:

- dashboard host → web container port `5173`
- API host → API container port `4000`

Keep `WEB_ORIGIN` equal to the browser origin of the dashboard so CORS and cookies line up.

### Persist data

Keep these across restarts and image rebuilds:

- MongoDB volume `mongo-data`
- API files in `DATA_DIR` (Compose mounts `api-data` at `/data`)

If you switch to S3, persist the bucket instead of local `DATA_DIR`.

### Mount the Google service-account file

Domain-wide delegation needs the service-account JSON inside the API container. Compose does not mount it by default. Add a bind mount on the `api` service and point the env vars at the in-container path:

```yaml
api:
  volumes:
    - api-data:/data
    - ./secrets/google-service-account.json:/run/secrets/google-service-account.json:ro
  environment:
    GOOGLE_SERVICE_ACCOUNT_FILE: /run/secrets/google-service-account.json
    GOOGLE_IMPERSONATE_USER: templates@example.com
```

Keep `./secrets/` out of git. User OAuth does not need this mount.

### Backups

Back up MongoDB and stored PDFs/images on a schedule. A simple local pattern:

```bash
docker compose exec mongo mongodump --archive=/tmp/pdfmaker.archive
docker compose cp mongo:/tmp/pdfmaker.archive ./backups/pdfmaker.archive
docker run --rm -v pdf-maker-opensource_api-data:/data -v "$PWD/backups:/backups" alpine tar czf /backups/api-data.tgz -C /data .
```

Adjust volume names to match `docker volume ls`. Restore Mongo with `mongorestore` and unpack the data archive into the API volume.

### Turn off public signup

Registration is open by default so a first local run can create an account.

On a public server:

1. Set `ALLOW_PUBLIC_SIGNUP=false`. If the database is empty, the first register still succeeds so you can bootstrap the owner account.
2. After that first account exists, `POST /v1/auth/register` returns 403 and the dashboard hides the Register link.
3. Set `ALLOW_DEMO_USER=false`. Production defaults this to false when the variable is unset.
4. Do not seed `demo@example.com` / `password123`. If that account already exists, run `pnpm --filter @pdf-maker/api seed` with `ALLOW_DEMO_USER=false` to remove it.
5. In production the API also refuses to start without `CONVERTAPI_SECRET`. Set Google OAuth credentials or domain-wide delegation, or set `DOCS_DRIVER=none` for HTML-only hosting.

Existing users can still sign in after signup is closed.
