import { DEFAULT_PAGE_SETTINGS } from "./types.js";
import type { HtmlTemplateContent } from "./types.js";

export const DEFAULT_SETTINGS = { ...DEFAULT_PAGE_SETTINGS };

export const DEFAULT_CSS = ``.trim();

export const DEFAULT_BODY_HTML = `<figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><td class="" style="vertical-align: top"><div>{{ invoice_number | render_qr(width=240, margin=1, style="width: 120px;") }}</div></td><td class="" style="text-align: right;vertical-align: top"><div><span style="font-size: 18px"><span style="color: rgb(59, 130, 246)"><strong>INVOICE</strong></span></span></div><div>The PDF Maker</div><div>HTML to PDF<br></div><div>Earth 836<br></div></td></tr></tbody></table></figure><p>Invoice Number : {{ invoice_number }}</p><p>Invoice Date : {{ invoice_date }}</p><p>Bill To :&nbsp;</p><p>Name : {{ customer_name }}</p><p>Company : {{ company_name }}</p><p>Email : {{ email }}</p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto" style=""><colgroup><col style="width: 25%"><col style="width: 25%"><col style="width: 25%"><col style="width: 25%"></colgroup><tbody><tr><td class="" style="background-color: rgb(156, 163, 175);text-align: center;border: 1px solid rgb(255, 255, 255)"><div>Name<br></div></td><td class="" style="background-color: rgb(156, 163, 175);text-align: center;border: 1px solid rgb(255, 255, 255)"><div>Quantity</div></td><td class="" style="background-color: rgb(156, 163, 175);text-align: center;border: 1px solid rgb(255, 255, 255)"><div>Price</div></td><td class="" style="background-color: rgb(156, 163, 175);text-align: center;border: 1px solid rgb(255, 255, 255)"><div>Total</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="4" rowspan="1"><div>{% for item in line_items %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr><tr><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255);text-align: center"><div>​{{ item.name }}&nbsp;​</div></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255);text-align: right"><div>​{{ item.qty }}​</div></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255);text-align: right"><div>$ {{ item.price }}</div></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255);text-align: right"><div>$ {{ item.qty * item.price }}</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="4" rowspan="1"><div>{% endfor %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr></tbody></table></figure><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto" style=""><colgroup><col style="width: 25%"><col style="width: 25%"><col style="width: 25%"><col style="width: 25%"></colgroup><tbody><tr><td><br></td><td><br></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255)"><div>Sub Total</div></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255);text-align: right"><div>$ {{ invoice_total }}&nbsp;</div></td></tr><tr><td><br></td><td><br></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255)"><div>Discount</div></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255);text-align: right"><div>$ {{ discount_amount }}&nbsp;</div></td></tr><tr><td><br></td><td><br></td><td class="" style="background-color: rgb(156, 163, 175);border: 1px solid rgb(255, 255, 255)"><div>Total</div></td><td class="" style="background-color: rgb(156, 163, 175);border: 1px solid rgb(255, 255, 255);text-align: right"><div>$ {{ invoice_total - discount_amount }}</div></td></tr></tbody></table></figure><p><br></p><p>Chart Example :<br></p><pre class="" style="line-height: 1.625">{{ monthly_sales | render_chart(type="bar", x="month", y="total", style="width: 420px;") }}</pre>`;

// Headers/footers render in isolation in ConvertAPI (no template CSS),
// so they must use only inline styles.
// AS PER DOCUMENTATION OF CONVERTAPI: This property will insert an HTML header into each page.
// HTML tags containing the classes pageNumber, totalPages, title, and date will be
// filled in with the metadata relevant to each individual page. Inline CSS could be
// utilized to style the HTML provided.
export const DEFAULT_HEADER_HTML = `
  <style>
    .right {
      float: right;
    }

    .left {
      float: left;
    }
  </style>
  <span class="left">
    page number
    <span class="pageNumber"></span>
  </span>
  <span class="right">
    date
    <span class="date"></span>
  </span>
`.trim();

// AS PER DOCUMENTATION OF CONVERTAPI: This property will insert an HTML footer into each page.
// HTML tags containing the classes pageNumber, totalPages, title, and date will be
// filled in with the metadata relevant to each individual page. Inline CSS could be
// utilized to style the HTML provided.
export const DEFAULT_FOOTER_HTML = `
  <style>
    .right {
      float: right;
    }

    .left {
      float: left;
    }
  </style>
  <span class="left">
    page number
    <span class="pageNumber"></span>
  </span>
  <span class="right">
    date
    <span class="date"></span>
  </span>
`.trim();

export const DEFAULT_SAMPLE_DATA: Record<string, unknown> = {
  customer_name: "John Doe",
  company_name: "Acme Corp",
  email: "billing@acme.com",
  invoice_date: "July 9, 2026",
  invoice_total: 1250,
  invoice_number: "INV-2026-0042",
  show_discount: true,
  discount_amount: 50,
  logo_url: "https://placehold.co/400",
  qr_payload: "https://thepdfmaker.com",
  barcode_value: "INV-2026-0042",
  line_items: [
    {
      name: "Consulting",
      qty: 10,
      price: 100,
    },
    {
      name: "Support Plan",
      qty: 1,
      price: 250,
    },
  ],
  monthly_sales: [
    {
      month: "Jan",
      total: 1200,
    },
    {
      month: "Feb",
      total: 1800,
    },
    {
      month: "Mar",
      total: 1500,
    },
    {
      month: "Apr",
      total: 2100,
    },
  ],
  category_totals: [
    {
      label: "Services",
      value: 900,
    },
    {
      label: "Products",
      value: 450,
    },
    {
      label: "Support",
      value: 250,
    },
  ],
};

export function createDefaultHtmlContent(): HtmlTemplateContent {
  return {
    bodyHtml: DEFAULT_BODY_HTML,
    headerHtml: DEFAULT_HEADER_HTML,
    footerHtml: DEFAULT_FOOTER_HTML,
    css: DEFAULT_CSS,
    sampleData: { ...DEFAULT_SAMPLE_DATA },
    settings: { ...DEFAULT_SETTINGS },
  };
}
