# Template syntax

## HTML / WYSIWYG templates

Use Nunjucks in the body, header, and footer.

```jinja
<p>Dear {{ customer_name }}</p>
{% for item in line_items %}
  <tr><td>{{ item.name }}</td><td>{{ item.qty }}</td></tr>
{% endfor %}
```

### Filters

```jinja
{{ payment_url | render_qr(width=240, margin=1, style="width: 120px;") }}
{{ invoice_number | render_barcode(type="code128") }}
{{ monthly_sales | render_chart(type="bar", x="month", y="total") }}
{{ invoice_date | format_date }}
{{ invoice_total | currency("USD") }}
```

Headers and footers are rendered in isolation by ConvertAPI, so use inline styles there. Classes `pageNumber`, `totalPages`, `title`, and `date` are filled per page.

## Google Docs templates

Put placeholders in the doc as `{{customer_name}}` or `{customer_name}`. Nested JSON is flattened with dots, so `{ "customer": { "name": "Ada" } }` fills `{{customer.name}}`.

Share the source doc with the Google service account email. The API copies the doc, replaces placeholders, exports PDF, then deletes the copy.
