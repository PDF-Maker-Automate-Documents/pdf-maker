# API

Interactive docs: `http://localhost:4000/docs`

Authenticate dashboard requests with the `pm_session` cookie or `Authorization: Bearer <token>`. Authenticate integrations with `x-api-key`.

## Auth

- `GET /v1/auth/config` — `{ allowPublicSignup }`
- `POST /v1/auth/register` `{ email, password, name }` — returns 403 when `ALLOW_PUBLIC_SIGNUP=false`
- `POST /v1/auth/login` `{ email, password }`
- `POST /v1/auth/logout`
- `GET /v1/auth/me`

## API keys

- `GET /v1/api-keys`
- `POST /v1/api-keys` `{ name }` — returns `raw` once
- `DELETE /v1/api-keys/:id`

## Templates

- `GET|POST /v1/templates`
- `GET|PATCH|DELETE /v1/templates/:id`
- `POST /v1/templates/preview` — draft HTML preview
- `POST /v1/templates/:id/preview`
- `GET /v1/templates/:id/placeholders`

Create an HTML template:

```json
{ "type": "html", "name": "Invoice" }
```

Create a Google Doc template:

```json
{ "type": "gdoc", "name": "Offer letter", "gdoc": { "googleDocId": "DOC_ID", "sampleData": {} } }
```

## PDF

```http
POST /v1/pdf
x-api-key: pm_...
content-type: application/json

{ "templateId": "...", "data": { "customer_name": "Ada" }, "output": "url" }
```

`output` may be `url`, `base64`, or `binary`.

## Other

- `GET /v1/runs`
- `POST /v1/uploads` multipart image upload
- `GET /v1/files/*` local stored files
