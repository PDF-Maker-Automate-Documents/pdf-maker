# Architecture

PDF Maker is a pnpm monorepo. The web app and external API consumers both talk to `apps/api`. Domain services live in `packages/core` and depend on ports. Adapters implement those ports.

```mermaid
flowchart LR
  Web[apps/web] --> Api[apps/api routes]
  Client[API consumer] -->|x-api-key| Api
  Api --> Services[core services]
  Services --> Ports[core ports]
  Ports --> StorageAdapters[storage-local / storage-s3]
  Ports --> AuthAdapters[auth-local]
  Ports --> EmailAdapters[email-console / email-smtp]
  Ports --> RendererAdapters[renderer-convertapi]
  Ports --> DocsAdapters[docs-google]
  Ports --> DbAdapters[db-mongo]
```

## Template types

- `html` — Nunjucks body/header/footer/CSS rendered by the template engine, then ConvertAPI.
- `gdoc` — copy a Google Doc as the template owner (OAuth) or as a delegated Workspace user, replace `{{key}}` and `{key}` placeholders, export PDF, delete the copy.

## PDF generation

`POST /v1/pdf` loads the template, renders a PDF buffer, stores it through `StorageProvider`, and returns a URL, base64, or binary payload. Local file URLs require the same session or API key as the rest of `/v1`.
