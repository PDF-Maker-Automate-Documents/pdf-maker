# PDF Maker Open Source

Generate PDFs from Google Docs templates or WYSIWYG HTML templates through a clean API.

This repo is a TypeScript monorepo:

- `apps/api` — Express API
- `apps/web` — Vite + React + shadcn editor
- swappable storage, auth, email, database, and renderer adapters

## Quick start

```bash
pnpm install
pnpm setup
# edit .env: JWT_SECRET, CONVERTAPI_SECRET, optional Google service account path
# For local MongoDB only:
docker compose up -d mongo
pnpm --filter @pdf-maker/api seed
pnpm dev
```

- Web: http://localhost:5173
- API docs: http://localhost:4000/docs
- Demo login: `demo@example.com` / `password123`

## API example

```bash
curl -X POST http://localhost:4000/v1/pdf \
  -H "x-api-key: YOUR_KEY" \
  -H "content-type: application/json" \
  -d '{"templateId":"...","data":{"customer_name":"Ada"},"output":"url"}'
```

## Docs

- [Architecture](docs/architecture.md)
- [Adapters](docs/adapters.md)
- [API](docs/api.md)
- [Template syntax](docs/template-syntax.md)
- [Self-hosting](docs/self-hosting.md)
- [Agent guide](AGENTS.md)

## License

MIT
