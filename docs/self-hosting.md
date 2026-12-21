# Self-hosting

## Local

```bash
cp .env.example .env
# set JWT_SECRET, CONVERTAPI_SECRET, and optionally GOOGLE_SERVICE_ACCOUNT_FILE
docker compose up -d mongo
pnpm install
pnpm setup
pnpm --filter @pdf-maker/api seed
pnpm dev
```

- Web: http://localhost:5173
- API: http://localhost:4000
- Docs: http://localhost:4000/docs

Demo user after seed: `demo@example.com` / `password123`

## Docker

```bash
cp .env.example .env
docker compose up --build
```

## Google Docs

1. Create a Google Cloud service account with Docs and Drive APIs enabled.
2. Save the JSON outside git and set `GOOGLE_SERVICE_ACCOUNT_FILE`.
3. Share each source doc with the service account email.

## ConvertAPI

HTML templates need `CONVERTAPI_SECRET`. Preview does not call ConvertAPI; PDF generation does.

## Secrets

Never commit `.env`, PEM files, or service-account JSON. CI runs gitleaks.
