import type { ReactNode } from "react";
import { useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "@/lib/toast";

function CodeSnippet({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <div className="relative mt-2 overflow-hidden rounded-md border border-gray-200 bg-gray-50">
      <button
        type="button"
        onClick={handleCopy}
        className="absolute right-1.5 top-1.5 rounded bg-white px-1.5 py-1 text-gray-500 shadow-sm hover:text-blue-600"
        title="Copy"
      >
        <Copy className="h-3.5 w-3.5" />
      </button>
      <pre className="overflow-x-auto p-3 pr-9 text-[11px] leading-relaxed text-gray-700">
        <code>{code}</code>
      </pre>
      {copied && (
        <span className="absolute bottom-1.5 right-1.5 text-[10px] text-green-600">
          Copied
        </span>
      )}
    </div>
  );
}

function HelpShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col overflow-y-auto bg-white px-3 py-4">
      <h2 className="text-sm font-semibold text-gray-800">{title}</h2>
      <div className="mt-3 space-y-4 text-xs text-gray-600">{children}</div>
    </div>
  );
}

export function TextFieldsHelp() {
  return (
    <HelpShell title="Text fields">
      <p>
        Add keys in the <strong>JSON Data</strong> tab, then type or paste them
        into the Body editor with double curly braces. Prefer simple keys like{" "}
        <code className="rounded bg-gray-100 px-1">customer_name</code>.
      </p>
      <div>
        <p className="font-semibold text-gray-700">JSON sample</p>
        <CodeSnippet
          code={`{
  "customer_name": "John Doe",
  "invoice_number": "INV-0042",
  "company_name": "Acme Corp"
}`}
        />
      </div>
      <div>
        <p className="font-semibold text-gray-700">In the template</p>
        <CodeSnippet
          code={`Dear {{ customer_name }},
Invoice {{ invoice_number }} from {{ company_name }}.`}
        />
      </div>
      <div>
        <p className="font-semibold text-gray-700">Keys with spaces</p>
        <CodeSnippet
          code={`{{ data['Customer Name'] }}
{{ data['Invoice number'] }}`}
        />
      </div>
      <p className="text-[10px] text-gray-400">
        Type <code className="rounded bg-gray-100 px-1">{"{{"}</code> in Body
        mode to autocomplete keys from your sample JSON.
      </p>
    </HelpShell>
  );
}

export function LineItemsHelp() {
  return (
    <HelpShell title="Line items">
      <p>
        Put an <strong>array of objects</strong> in JSON Data, then loop over it
        with <code className="rounded bg-gray-100 px-1">{"{% for %}"}</code>.
        Build your table or list in the WYSIWYG editor, then paste the loop tags
        around the repeating row or paragraph.
      </p>
      <div>
        <p className="font-semibold text-gray-700">JSON sample</p>
        <CodeSnippet
          code={`{
  "line_items": [
    { "name": "Consulting", "qty": 10, "price": "$100.00" },
    { "name": "Support Plan", "qty": 1, "price": "$250.00" }
  ]
}`}
        />
      </div>
      <div>
        <p className="font-semibold text-gray-700">
          Loop tags (paste into editor)
        </p>
        <CodeSnippet
          code={`{% for item in line_items %}
{{ item.name }}  {{ item.qty }}  {{ item.price }}
{% endfor %}`}
        />
      </div>
      <div>
        <p className="font-semibold text-gray-700">Typical table workflow</p>
        <ol className="list-decimal space-y-1 pl-4">
          <li>Insert a table and add a header row (Item, Qty, Price).</li>
          <li>
            In the next row, put{" "}
            <code className="rounded bg-gray-100 px-1">
              {"{{ item.name }}"}
            </code>
            ,{" "}
            <code className="rounded bg-gray-100 px-1">{"{{ item.qty }}"}</code>
            ,{" "}
            <code className="rounded bg-gray-100 px-1">
              {"{{ item.price }}"}
            </code>
            .
          </li>
          <li>
            Put{" "}
            <code className="rounded bg-gray-100 px-1">
              {"{% for item in line_items %}"}
            </code>{" "}
            above that row and{" "}
            <code className="rounded bg-gray-100 px-1">{"{% endfor %}"}</code>{" "}
            below it.
          </li>
        </ol>
      </div>
      <div className="rounded-md border border-amber-100 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
        <p className="font-semibold text-amber-950">
          Hide loop tags in the PDF
        </p>
        <p className="mt-1">
          The <code className="rounded bg-white px-1">{"{% for %}"}</code> /{" "}
          <code className="rounded bg-white px-1">{"{% endfor %}"}</code> lines
          should not appear in the final PDF. Select them in the editor, then
          use the toolbar buttons: <strong>Hide Row</strong>,{" "}
          <strong>Hide Paragraph</strong>, or <strong>Hide Pre</strong>. Those
          tags stay visible while editing but are removed from preview and
          generated PDFs.
        </p>
      </div>
      <p className="text-[10px] text-gray-400">
        The array key can be any name (e.g.{" "}
        <code className="rounded bg-gray-100 px-1">products</code>,{" "}
        <code className="rounded bg-gray-100 px-1">occupants</code>). Use the
        same name in{" "}
        <code className="rounded bg-gray-100 px-1">
          {"{% for item in your_key %}"}
        </code>
        .
      </p>
    </HelpShell>
  );
}

export function IfConditionHelp({ apiMode = false }: { apiMode?: boolean } = {}) {
  return (
    <HelpShell title="If condition">
      <p>
        Show content only when a field has a truthy value. Paste these tags into
        the Body editor around the text you want to show conditionally.
      </p>

      <div>
        <p className="font-semibold text-gray-700">Basic if</p>
        <CodeSnippet
          code={
            apiMode
              ? `{% if show_discount %}
Discount applied: {{ discount_amount }}
{% endif %}`
              : `{% if data['Tax %'] %}
Tax applied: {{ data['Tax %'] }}
{% endif %}`
          }
        />
      </div>

      <div>
        <p className="font-semibold text-gray-700">If / Else</p>
        <CodeSnippet
          code={
            apiMode
              ? `{% if show_discount %}
Discount: {{ discount_amount }}
{% else %}
No discount applied.
{% endif %}`
              : `{% if data['Tax %'] %}
Tax: {{ data['Tax %'] }}
{% else %}
No tax.
{% endif %}`
          }
        />
      </div>

      <div>
        <p className="font-semibold text-gray-700">If / Elif / Else</p>
        <CodeSnippet
          code={
            apiMode
              ? `{% if status == "paid" %}
Paid
{% elif status == "pending" %}
Pending
{% else %}
Unpaid
{% endif %}`
              : `{% if data['Status'] == "Paid" %}
Paid
{% elif data['Status'] == "Pending" %}
Pending
{% else %}
Unpaid
{% endif %}`
          }
        />
      </div>

      <div>
        <p className="font-semibold text-gray-700">Using and</p>
        <CodeSnippet
          code={
            apiMode
              ? `{% if show_discount and customer_name %}
{{ customer_name }} receives {{ discount_amount }}
{% endif %}`
              : `{% if data['Tax %'] and data['Country'] == "India" %}
Indian tax: {{ data['Tax %'] }}
{% endif %}`
          }
        />
      </div>

      <p className="text-[10px] text-gray-400">
        You can combine conditions using <code>and</code>, <code>or</code>,{" "}
        <code>not</code>, and use <code>elif</code> or <code>else</code> for
        additional branches.
      </p>
    </HelpShell>
  );
}

export function BarcodeQrHelp() {
  return (
    <HelpShell title="Barcode & QR code">
      <p>
        Turn any scalar field into a QR code or barcode with a Nunjucks filter.
        Each filter outputs an{" "}
        <code className="rounded bg-gray-100 px-1">&lt;img&gt;</code> tag.
      </p>

      <div>
        <p className="font-semibold text-gray-700">QR code</p>
        <CodeSnippet
          code={`{{ data['Invoice number'] | render_qr(width=240, margin=1, style="width: 120px;") }}`}
        />
        <p className="mt-1.5 text-[10px] text-gray-400">
          Options: <code>width</code> (64–512, default 200), <code>margin</code>{" "}
          (0–10, default 1), <code>style</code>, <code>alt</code>.
        </p>
      </div>

      <div>
        <p className="font-semibold text-gray-700">Barcode</p>
        <CodeSnippet
          code={`{{ data['Invoice number'] | render_barcode(type="code128", style="width: 80px;") }}`}
        />
        <p className="mt-1.5 text-[10px] text-gray-400">
          Types: <code>code128</code> (default), <code>code39</code>,{" "}
          <code>ean13</code>, <code>ean8</code>, <code>upca</code>.
        </p>
        <p className="mt-1 text-[10px] text-gray-400">
          Options: <code>includeText</code>, <code>scale</code> (1–5),{" "}
          <code>height</code> (5–40), <code>style</code>, <code>alt</code>.
        </p>
      </div>

      <div>
        <p className="font-semibold text-gray-700">Inside a loop</p>
        <CodeSnippet code={`{{ item.sku | render_barcode(type="code128") }}`} />
      </div>
    </HelpShell>
  );
}

export function ChartsHelp() {
  return (
    <HelpShell title="Charts">
      <p>
        Any array (or{" "}
        <code className="rounded bg-gray-100 px-1">{"{ labels, values }"}</code>{" "}
        object) can become an SVG chart via{" "}
        <code className="rounded bg-gray-100 px-1">render_chart</code>. Charts
        belong in the Body (not header/footer).
      </p>

      <div>
        <p className="font-semibold text-gray-700">Examples</p>
        <CodeSnippet
          code={`{{ monthly_sales | render_chart(type="bar", x="month", y="total", style="width: 420px;") }}
{{ category_totals | render_chart(type="pie", x="label", y="value", title="By category") }}
{{ monthly_sales | render_chart(type="line", x="month", y="total", color="#3B82F6") }}
{{ category_totals | render_chart(type="doughnut", x="label", y="value") }}`}
        />
      </div>

      <div>
        <p className="font-semibold text-gray-700">Accepted data shapes</p>
        <CodeSnippet
          code={`"monthly_sales": [
  { "month": "Jan", "total": 1200 },
  { "month": "Feb", "total": 1800 }
]

"pie_data": { "labels": ["A", "B"], "values": [10, 20] }

"plain_numbers": [10, 20, 30]`}
        />
      </div>

      <p className="text-[10px] text-gray-400">
        Options: <code>type</code> (bar, line, pie, doughnut), <code>x</code> /{" "}
        <code>y</code>, <code>width</code>, <code>height</code>,{" "}
        <code>title</code>, <code>color</code> / <code>colors</code>,{" "}
        <code>style</code>, <code>alt</code>.
      </p>
    </HelpShell>
  );
}
