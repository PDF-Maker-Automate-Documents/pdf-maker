# API

Interactive docs: `http://localhost:4000/docs`

Authenticate dashboard requests with the `pm_session` cookie or `Authorization: Bearer <token>`. Authenticate integrations with `x-api-key`.

`GET /v1/files/*` uses the same auth. `output: "url"` returns a local file URL; fetch that URL with the session or API key that created it.

## Auth

- `GET /v1/auth/config` — `{ allowPublicSignup, canRegister }`
- `POST /v1/auth/register` `{ email, password, name }` — returns 403 when `ALLOW_PUBLIC_SIGNUP=false`, except for the first account on an empty instance
- `POST /v1/auth/login` `{ email, password }`
- `POST /v1/auth/logout`
- `GET /v1/auth/me`

## Google

- `GET /v1/google/connect?returnUrl=` — redirect to Google OAuth. The browser must send the session cookie.
- `POST /v1/google/connect` `{ returnUrl }` — returns the Google OAuth URL for the dashboard.
- `GET /v1/google/callback` — stores the encrypted refresh token and redirects back to the dashboard.
- `GET /v1/google/status` — `{ connected, email, oauthConfigured, dwdConfigured, mode }`
- `POST /v1/google/disconnect`
- `POST /v1/google/picker-token` — returns a short-lived access token plus Picker client id and API key. The refresh token is never returned.
- `POST /v1/google/docs` `{ name }` — creates a Google Doc in the connected Drive.

## API keys

- `GET /v1/api-keys`
- `POST /v1/api-keys` `{ name }` — returns `raw` once
- `DELETE /v1/api-keys/:id`

## Templates

- `GET /v1/templates?limit=&offset=&q=`
- `POST /v1/templates`
- `GET|PATCH|DELETE /v1/templates/:id`
- `POST /v1/templates/preview` — draft HTML preview
- `POST /v1/templates/:id/preview`
- `GET /v1/templates/:id/placeholders`

`limit` defaults to 50 and cannot exceed 100. Optional `q` matches template name or id, case-insensitive. List responses include `{ total, limit, offset }`.

Create an HTML template:

```json
{ "type": "html", "name": "Invoice" }
```

Create a Google Doc template:

```json
{ "type": "gdoc", "name": "Offer letter", "gdoc": { "googleDocId": "DOC_ID", "sampleData": {} } }
```

`googleDocId` may be omitted. The dashboard can then create or pick a Doc. Generation requires a Doc ID and a Google connection for the template owner.

## PDF

```http
POST /v1/pdf
x-api-key: pm_...
content-type: application/json

{ "templateId": "...", "data": { "customer_name": "Ada" }, "output": "url" }
```

`output` may be `url`, `base64`, or `binary`.

## Runs

- `GET /v1/runs?limit=&offset=&templateId=&status=`
- `GET /v1/runs/:id`

`status` may be `pending`, `success`, or `failed`. `templateId` and `status` are optional filters. List responses include `{ total, limit, offset }`.

## Webhooks

- `GET /v1/webhook`
- `PUT /v1/webhook` `{ url }` — returns a signing `secret` once
- `DELETE /v1/webhook`

When a run succeeds or fails, the API POSTs `{ event: "run.succeeded" | "run.failed", run }` to the saved URL. The `x-pdfmaker-signature` header is `sha256=` plus an HMAC-SHA256 of the raw body.

## Other

- `POST /v1/uploads` multipart image upload
- `GET /v1/files/*` local stored files; requires a session or API key and returns 404 for files owned by another user
