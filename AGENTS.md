# AGENTS.md

Instructions for humans and coding agents (Claude, Cursor, Codex, etc.) working in this repository.

## What this project is

Open-source PDF Maker: Google Docs templates and WYSIWYG HTML templates rendered to PDF through an HTTP API.

## Project map

- `apps/api` — Express composition root. Only `src/container.ts` chooses adapters.
- `apps/web` — Vite + React + shadcn editor and account UI.
- `packages/core` — types, zod schemas, ports, services. Never import adapters here.
- `packages/template-engine` — Nunjucks, QR/barcode/chart filters, preview HTML.
- `packages/providers/*` — swappable adapters (mongo, storage, auth, email, ConvertAPI, Google Docs).
- `packages/api-client` — typed fetch client used by the web app.
- `docs/` — architecture, adapters, API, template syntax, Google Docs setup, self-hosting, Vercel deploy, Railway deploy.

## Commands

```bash
pnpm install
pnpm setup
pnpm dev
pnpm check
pnpm test
pnpm build
```

`pnpm check` runs typecheck, lint, tests, and gitleaks when available.

## Architecture rules

1. `packages/core` must not import Express, Mongoose, ConvertAPI, or any provider package.
2. Services depend on ports (`StorageProvider`, `AuthProvider`, `EmailProvider`, `PdfRenderer`, `DocsProvider`, repositories).
3. New technology belongs in a new package under `packages/providers/` that implements a port, then is registered in `apps/api/src/container.ts`.
4. Keep routes thin. Validate with zod schemas from `@pdf-maker/core`.

## How to add an adapter

1. Create `packages/providers/<name>` implementing the relevant port.
2. Add env vars to `.env.example` with placeholders only.
3. Wire the driver in `apps/api/src/container.ts`.
4. Document the swap in `docs/adapters.md`.
5. If a contract test exists for the port, run it against the new adapter.

## How to add an endpoint

1. Add or reuse a zod schema in `packages/core`.
2. Add a service method if the behavior is domain logic.
3. Add a thin route in `apps/api/src/app.ts`.
4. Expose it from `packages/api-client` if the web app needs it.
5. Update `docs/api.md` and the OpenAPI registrations.

## How to add a page

1. Add a route in `apps/web/src/App.tsx`.
2. Use shadcn components from `apps/web/src/components/ui`.
3. Call the API only through `@pdf-maker/api-client`.

## Deploy

If the user asks to deploy this project:

- Vercel: follow [docs/deploy-vercel.md](docs/deploy-vercel.md).
- Railway: follow [docs/deploy-railway.md](docs/deploy-railway.md).

Those guides list the platform settings, env vars, and first-boot checks. Do not invent secrets, domains, or a Railway template URL. Do not add one-click deploy buttons unless the user asks for them later. Do not seed the demo user on a public deploy.

## Secrets

Never commit `.env`, `*.pem`, service-account JSON, or real API keys. `.env.example` must contain placeholders only. The web app may only read `VITE_*` variables.
