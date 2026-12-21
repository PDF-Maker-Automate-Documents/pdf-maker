# Template syntax

Templates are filled from a JSON object. The dashboard **JSON Data** tab is sample data for preview. `POST /v1/pdf` uses the `data` field in the request body. Use the same keys in both places.

## HTML / WYSIWYG templates

Body, header, and footer use [Nunjucks](https://mozilla.github.io/nunjucks/). Placeholders are inserted as-is, so pass text and URLs rather than untrusted HTML.

The render context is the payload itself. Nested fields can also be read as `data.customer.name`.

### Variables and nested objects

```jinja
<p>Dear {{ customer.name }}</p>
<p>{{ customer.address.city }}</p>
```

```json
{
  "customer": {
    "name": "Ada Lovelace",
    "address": { "city": "London" }
  }
}
```

Missing values render as empty strings.

### Conditionals

```jinja
{% if paid %}
  <p class="paid">Paid</p>
{% else %}
  <p>Amount due: {{ invoice_total | currency("USD") }}</p>
{% endif %}

{% if notes %}
  <p>{{ notes }}</p>
{% endif %}
```

### Loops

```jinja
<table>
  <thead>
    <tr><th>Item</th><th>Qty</th><th>Amount</th></tr>
  </thead>
  <tbody>
    {% for item in line_items %}
      <tr>
        <td>{{ item.name }}</td>
        <td>{{ item.qty }}</td>
        <td>{{ item.amount | currency("USD") }}</td>
      </tr>
    {% endfor %}
  </tbody>
</table>
```

### Image placeholders

Put the image URL in the payload and bind it in HTML:

```jinja
<img src="{{ company.logo_url }}" alt="{{ company.name }}" style="height: 48px;" />
```

```json
{
  "company": {
    "name": "Analytical Engines",
    "logo_url": "https://example.com/logo.png"
  }
}
```

Static images can also be uploaded in the visual editor. That stores the file through `POST /v1/uploads` and inserts the returned URL into the template. Uploaded files are not placeholders; they stay the same on every PDF.

### Filters

```jinja
{{ payment_url | render_qr(width=240, margin=1, style="width: 120px;") }}
{{ invoice_number | render_barcode(type="code128") }}
{{ monthly_sales | render_chart(type="bar", x="month", y="total") }}
{{ invoice_date | format_date }}
{{ invoice_total | currency("USD") }}
```

| Filter | Input | Options |
| --- | --- | --- |
| `format_date` | Date string or `Date` | Default `YYYY-MM-DD`. Pass `"locale"` for `en-US` locale format. |
| `currency` | Number | ISO currency code. Default `USD`. |
| `render_qr` | Scalar string | `width` 64–512 (default 200), `margin` 0–10 (default 1), `style`, `alt` |
| `render_barcode` | Scalar string | `type`: `code128`, `code39`, `ean13`, `ean8`, `upca`. Also `scale`, `height`, `includeText`, `style`, `alt` |
| `render_chart` | Array of numbers, array of objects, or `{ labels, values }` | `type`: `bar`, `line`, `pie`, `doughnut`. Also `x`, `y`, `width`, `height`, `title`, `colors`, `style`, `alt` |

QR and barcode values must be scalars. Chart rows use `x` and `y` as the label and value keys (defaults `label` and `value`).

### Headers and footers

ConvertAPI renders headers and footers separately from the body, so use inline styles there. Classes `pageNumber`, `totalPages`, `title`, and `date` are filled per page.

```html
<div style="font-size: 10px; text-align: center; width: 100%;">
  Invoice {{ invoice_number }} · Page <span class="pageNumber"></span> of <span class="totalPages"></span>
</div>
```

Turn headers and footers on in template settings (`displayHeaderFooter`).

### Invoice example

Body:

```html
<div style="font-family: Roboto, Helvetica, sans-serif; color: #111827;">
  <div style="display: flex; justify-content: space-between; align-items: center;">
    <img src="{{ company.logo_url }}" alt="{{ company.name }}" style="height: 48px;" />
    <div style="text-align: right;">
      <h1 style="margin: 0; font-size: 24px;">Invoice {{ invoice_number }}</h1>
      <p style="margin: 4px 0 0;">{{ invoice_date | format_date }}</p>
    </div>
  </div>

  <p style="margin-top: 24px;">
    Bill to<br />
    <strong>{{ customer.name }}</strong><br />
    {{ customer.email }}<br />
    {{ customer.address.line1 }}<br />
    {{ customer.address.city }}, {{ customer.address.country }}
  </p>

  <table style="width: 100%; border-collapse: collapse; margin-top: 24px;">
    <thead>
      <tr>
        <th style="text-align: left; border-bottom: 1px solid #e5e7eb; padding: 8px 0;">Item</th>
        <th style="text-align: right; border-bottom: 1px solid #e5e7eb; padding: 8px 0;">Qty</th>
        <th style="text-align: right; border-bottom: 1px solid #e5e7eb; padding: 8px 0;">Amount</th>
      </tr>
    </thead>
    <tbody>
      {% for item in line_items %}
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #f3f4f6;">{{ item.name }}</td>
          <td style="padding: 8px 0; border-bottom: 1px solid #f3f4f6; text-align: right;">{{ item.qty }}</td>
          <td style="padding: 8px 0; border-bottom: 1px solid #f3f4f6; text-align: right;">{{ item.amount | currency(currency) }}</td>
        </tr>
      {% endfor %}
    </tbody>
  </table>

  <p style="text-align: right; margin-top: 16px; font-size: 18px;">
    <strong>Total {{ invoice_total | currency(currency) }}</strong>
  </p>

  {% if paid %}
    <p style="color: #047857; font-weight: 700;">Paid</p>
  {% else %}
    <p>Pay online:</p>
    {{ payment_url | render_qr(width=160, style="width: 120px;") }}
  {% endif %}

  {% if notes %}
    <p style="margin-top: 24px; color: #4b5563;">{{ notes }}</p>
  {% endif %}
</div>
```

Sample payload:

```json
{
  "invoice_number": "INV-1042",
  "invoice_date": "2026-03-21",
  "currency": "USD",
  "paid": false,
  "invoice_total": 1280,
  "payment_url": "https://pay.example.com/INV-1042",
  "notes": "Due within 14 days.",
  "company": {
    "name": "Analytical Engines",
    "logo_url": "https://example.com/logo.png"
  },
  "customer": {
    "name": "Ada Lovelace",
    "email": "ada@example.com",
    "address": {
      "line1": "12 St James Square",
      "city": "London",
      "country": "UK"
    }
  },
  "line_items": [
    { "name": "Template design", "qty": 1, "amount": 800 },
    { "name": "PDF generation", "qty": 2, "amount": 240 }
  ]
}
```

Generate with:

```bash
curl -X POST http://localhost:4000/v1/pdf \
  -H "x-api-key: YOUR_KEY" \
  -H "content-type: application/json" \
  -d '{"templateId":"TEMPLATE_ID","data":{...},"output":"url"}'
```

## Google Docs templates

Put placeholders in the doc as `{{customer_name}}` or `{customer_name}`. Nested JSON is flattened with dots, so `{ "customer": { "name": "Ada" } }` fills `{{customer.name}}`.

Only scalar values are replaced. Arrays and images are not supported on this Google Docs path. Use an HTML template when you need line-item loops, conditionals, or image placeholders.

Connect Google in Settings, or configure domain-wide delegation. See [Google Docs setup](google-docs.md). The API copies the doc as that user, replaces placeholders, exports PDF, then deletes the copy. The temporary copy uses that user's Drive quota.

Example payload:

```json
{
  "customer": { "name": "Ada Lovelace" },
  "invoice_number": "INV-1042",
  "invoice_total": "1280"
}
```

That fills `{{customer.name}}`, `{{invoice_number}}`, and `{{invoice_total}}`.
