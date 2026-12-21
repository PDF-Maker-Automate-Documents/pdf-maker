# Adapters

Swap infrastructure by changing env vars and, if needed, registering a new package in `apps/api/src/container.ts`.

| Concern | Env var | Built-in drivers |
| --- | --- | --- |
| Database | `DATABASE_DRIVER` | `mongo` |
| Auth | `AUTH_DRIVER` | `local` |
| Storage | `STORAGE_DRIVER` | `local`, `s3` |
| Email | `EMAIL_DRIVER` | `console`, `smtp` |
| HTML to PDF | `PDF_RENDERER` | `convertapi` |
| Google Docs | `DOCS_DRIVER` | `google`, `none` |

The API reads `PDF_RENDERER` and `DOCS_DRIVER` at startup. In production it refuses to start when `PDF_RENDERER=convertapi` has no `CONVERTAPI_SECRET`, or when `DOCS_DRIVER=google` has neither OAuth client credentials (`GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`) nor domain-wide delegation (`GOOGLE_SERVICE_ACCOUNT_FILE` plus `GOOGLE_IMPERSONATE_USER`). Use `DOCS_DRIVER=none` for an HTML-only production instance.

## Add your own storage, auth, or email provider

1. Create a package that implements the matching interface from `@pdf-maker/core`.
2. Export a `createX()` factory.
3. Add a driver name and env vars to `.env.example`.
4. Branch on the driver in `apps/api/src/container.ts`.
5. Run `pnpm check`.

Core services never import adapter packages. That is what keeps storage, auth, and email replaceable.
