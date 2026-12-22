<div align="center">
  <h1 align="center">PDF Maker</h1>
  <h3>Open-source PDF generation from HTML and Google Docs templates.</h3>
</div>

<div align="center">
  <a href="https://thepdfmaker.com">thepdfmaker.com</a>
</div>

<br/>

<div align="center">
  <a href="https://github.com/PDF-Maker-Automate-Documents/pdf-maker/stargazers"><img alt="GitHub Repo stars" src="https://img.shields.io/github/stars/PDF-Maker-Automate-Documents/pdf-maker"></a>
  <a href="https://github.com/PDF-Maker-Automate-Documents/pdf-maker/blob/main/LICENSE"><img alt="License" src="https://img.shields.io/badge/license-MIT-blue"></a>
</div>

<br/>

PDF Maker turns HTML or Google Docs templates into PDFs through a REST API. Design a template once, fill it with JSON, and generate invoices, contracts, and reports on your own infrastructure.

This repo is a TypeScript monorepo:

- `apps/api` — Express API
- `apps/web` — Vite + React + shadcn editor
- swappable storage, auth, email, database, and renderer adapters

## Features

- **HTML / WYSIWYG templates:** Design in a visual editor with Nunjucks placeholders, loops, conditionals, headers, and footers.
- **Google Docs templates:** Connect Google, then create or pick a Doc in that Drive. PDF Maker copies the Doc as the connected user, fills `{{placeholders}}`, and exports a PDF.
- **REST API:** Create templates, preview HTML, and generate PDFs with an API key. Output can be a URL, base64, or binary.
- **QR codes, barcodes, and charts:** Built-in Nunjucks filters render those elements into the PDF.
- **Self-hosted, open-source:** Run the stack yourself and swap storage, email, or other adapters as needed.

## Open source vs hosted

| | This repo | Hosted PDF Maker |
| --- | --- | --- |
| Where it runs | Your machine or servers | [thepdfmaker.com](https://thepdfmaker.com) |
| License | MIT | Commercial SaaS |
| Templates | HTML / WYSIWYG and Google Docs | Same, plus no-code automations |
| Integrations | HTTP API | Airtable, Notion, Google Sheets, Zapier, Make, and more |
| You manage | MongoDB, secrets, ConvertAPI, Google OAuth or Workspace delegation, backups | Account, templates, and API keys |

Use this repository when you want to self-host. Use the hosted product when you want managed infrastructure and the no-code integrations.

## Deploy

- [Deploy on Vercel](docs/deploy-vercel.md) — one Vercel project for the dashboard and API. Needs MongoDB Atlas and S3.
- [Deploy on Railway](docs/deploy-railway.md) — MongoDB, API, and web as three Railway services.

Those guides are the source of truth for platform settings, env vars, and first-boot checks.

## First run

Requirements: Node.js 20+, pnpm 10, and Docker if you want a local MongoDB.

```bash
pnpm install
pnpm setup
```

`pnpm setup` copies `.env.example` to `.env`. Edit `.env` before starting the API.

### Always required

`JWT_SECRET` must be at least 16 characters. The API refuses to start without it. Generate a real value and do not leave the `.env.example` placeholder in place:

```bash
openssl rand -hex 32
```

### Required for the PDF type you want

| Goal | What to set |
| --- | --- |
| HTML templates to PDF | `CONVERTAPI_SECRET` from [ConvertAPI](https://www.convertapi.com/). Preview works without it. `POST /v1/pdf` for HTML templates does not. |
| Google Docs templates to PDF | A Google OAuth client, or Workspace domain-wide delegation. See [Google Docs setup](docs/google-docs.md). |

Google Docs setup:

1. Enable the Google Docs, Drive, and Picker APIs. Create a Web OAuth client with redirect URI `http://localhost:4000/v1/google/callback`.
2. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_API_KEY`.
3. In the dashboard, open **Settings** and connect Google.

Workspace domain-wide delegation is optional. Full OAuth, Picker, testing-mode, and delegation steps are in [Google Docs setup](docs/google-docs.md).

### Optional

- **S3 storage:** set `STORAGE_DRIVER=s3` plus `S3_BUCKET`, `S3_REGION`, and the other `S3_*` values. Local disk is the default (`STORAGE_DRIVER=local`, `DATA_DIR=./data`).
- **SMTP email:** set `EMAIL_DRIVER=smtp` plus `SMTP_HOST`, `SMTP_FROM`, and credentials if your server needs them. The default `EMAIL_DRIVER=console` prints mail to the API log.

### Start locally

```bash
# local MongoDB only
docker compose up -d mongo
pnpm --filter @pdf-maker/api seed
pnpm dev
```

- Web: http://localhost:5173
- API docs: http://localhost:4000/docs
- Demo login after seed: `demo@example.com` / `password123`

The demo login is for local use only. `docker compose up` does not seed the demo user. Run the seed command yourself if you want that account.

Do not put demo credentials or open registration on a public server. Set `ALLOW_PUBLIC_SIGNUP=false` and `ALLOW_DEMO_USER=false`. An empty closed instance still allows the first register so you can create the owner account. See [Self-hosting](docs/self-hosting.md) for production.

## API example

```bash
curl -X POST http://localhost:4000/v1/pdf \
  -H "x-api-key: YOUR_KEY" \
  -H "content-type: application/json" \
  -d '{"templateId":"...","data":{"customer_name":"Ada"},"output":"url"}'
```

If `output` is `url`, fetch the returned local file URL with the same `x-api-key`.

Template placeholders are documented in [Template syntax](docs/template-syntax.md).

## Docs

- [Architecture](docs/architecture.md)
- [Adapters](docs/adapters.md)
- [API](docs/api.md)
- [Template syntax](docs/template-syntax.md)
- [Google Docs setup](docs/google-docs.md)
- [Self-hosting](docs/self-hosting.md)
- [Deploy on Vercel](docs/deploy-vercel.md)
- [Deploy on Railway](docs/deploy-railway.md)
- [Agent guide](AGENTS.md)

## License

MIT
