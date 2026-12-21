import type { PageSettings } from "@pdf-maker/core";
import { DEFAULT_PAGE_SETTINGS } from "./pageSettings";
import { DEFAULT_FOOTER_HTML, DEFAULT_HEADER_HTML } from "./defaultTemplate";

export type GalleryCategory = { id: string; label: string };

export type GalleryTemplate = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  bodyHtml: string;
  css: string;
  sampleData: Record<string, unknown>;
  settings: PageSettings;
  headerHtml: string;
  footerHtml: string;
  imageUrl: string;
};

export const GALLERY_CATEGORIES: GalleryCategory[] = [
  { id: "invoices", label: "Invoices" },
  { id: "quotes", label: "Quotes" },
  { id: "orders", label: "Purchase orders" },
  { id: "contracts", label: "Contracts" },
  { id: "proposals", label: "Proposals" },
  { id: "shipping_labels", label: "Shipping labels" },
  { id: "receipts", label: "Receipts" },
  { id: "lease_agreement", label: "Lease agreement" },
  { id: "certificates", label: "Certificates" },
  { id: "tickets", label: "Tickets" },
  { id: "hr", label: "HR & timesheets" },
];

const portraitA4 = {
  ...DEFAULT_PAGE_SETTINGS,
  pageSize: "A4",
  orientation: "portrait",
  displayHeaderFooter: true,
};

const landscapeA4 = {
  ...DEFAULT_PAGE_SETTINGS,
  pageSize: "A4",
  orientation: "landscape",
  marginTop: 15,
  marginRight: 15,
  marginBottom: 15,
  marginLeft: 15,
  displayHeaderFooter: false,
};

const compactMargins = {
  ...DEFAULT_PAGE_SETTINGS,
  pageSize: "A6",
  orientation: "portrait",
  marginTop: 5,
  marginRight: 5,
  marginBottom: 5,
  marginLeft: 5,
  displayHeaderFooter: false,
};

export const GALLERY_IMAGE_BASE_URL =
  "https://the-pdfmaker.s3.us-east-1.amazonaws.com/assets/html-template-gallery";

export function getGalleryTemplateImageUrl(id: string) {
  const filename = `${id}.png`;
  return `${GALLERY_IMAGE_BASE_URL}/${filename}`;
}

const GALLERY_TEMPLATE_DEFINITIONS = [
  {
    id: "classic-invoice",
    categoryId: "invoices",
    name: "Classic Invoice",
    description: "Customer invoice with line items and totals.",
    bodyHtml: `<figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><td class="" style="vertical-align: top"><div>{{ invoice_number | render_qr(width=240, margin=1, style="width: 120px;") }}</div></td><td class="" style="text-align: right;vertical-align: top"><div><span style="font-size: 18px"><span style="color: rgb(59, 130, 246)"><strong>INVOICE</strong></span></span></div><div>The PDF Maker</div><div>HTML to PDF<br></div><div>Earth 836<br></div></td></tr></tbody></table></figure><p>Invoice Number : {{ invoice_number }}</p><p>Invoice Date : {{ invoice_date }}</p><p>Bill To :&nbsp;</p><p>Name : {{ customer_name }}</p><p>Company : {{ company_name }}</p><p>Email : {{ email }}</p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto" style=""><colgroup><col style="width: 25%"><col style="width: 25%"><col style="width: 25%"><col style="width: 25%"></colgroup><tbody><tr><td class="" style="background-color: rgb(156, 163, 175);text-align: center;border: 1px solid rgb(255, 255, 255)"><div>Name<br></div></td><td class="" style="background-color: rgb(156, 163, 175);text-align: center;border: 1px solid rgb(255, 255, 255)"><div>Quantity</div></td><td class="" style="background-color: rgb(156, 163, 175);text-align: center;border: 1px solid rgb(255, 255, 255)"><div>Price</div></td><td class="" style="background-color: rgb(156, 163, 175);text-align: center;border: 1px solid rgb(255, 255, 255)"><div>Total</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="4" rowspan="1"><div>{% for item in line_items %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr><tr><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255);text-align: center"><div>​{{ item.name }}&nbsp;​</div></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255);text-align: right"><div>​{{ item.qty }}​</div></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255);text-align: right"><div>$ {{ item.price }}</div></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255);text-align: right"><div>$ {{ item.qty * item.price }}</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="4" rowspan="1"><div>{% endfor %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr></tbody></table></figure><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto" style=""><colgroup><col style="width: 25%"><col style="width: 25%"><col style="width: 25%"><col style="width: 25%"></colgroup><tbody><tr><td><br></td><td><br></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255)"><div>Sub Total</div></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255);text-align: right"><div>$ {{ invoice_total }}&nbsp;</div></td></tr><tr><td><br></td><td><br></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255)"><div>Discount</div></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255);text-align: right"><div>$ {{ discount_amount }}&nbsp;</div></td></tr><tr><td><br></td><td><br></td><td class="" style="background-color: rgb(156, 163, 175);border: 1px solid rgb(255, 255, 255)"><div>Total</div></td><td class="" style="background-color: rgb(156, 163, 175);border: 1px solid rgb(255, 255, 255);text-align: right"><div>$ {{ invoice_total - discount_amount }}</div></td></tr></tbody></table></figure><p><br></p>`,
    css: "",
    sampleData: {
      company_name: "Acme Corp",
      customer_name: "John Doe",
      email: "john@example.com",
      invoice_number: "INV-2026-0042",
      invoice_date: "July 22, 2026",
      invoice_total: 1250,
      show_discount: true,
      discount_amount: 50,
      line_items: [
        { name: "Consulting", qty: 10, price: 100 },
        { name: "Support Plan", qty: 1, price: 250 },
      ],
      monthly_sales: [
        { month: "Jan", total: 1200 },
        { month: "Feb", total: 1800 },
        { month: "Mar", total: 1500 },
        { month: "Apr", total: 2100 },
      ],
    },
    settings: { ...portraitA4 },
    headerHtml: DEFAULT_HEADER_HTML,
    footerHtml: DEFAULT_FOOTER_HTML,
  },
  {
    id: "modern-invoice",
    categoryId: "invoices",
    name: "Modern Invoice",
    description: "Modern invoice layout for quick billing.",
    bodyHtml: `<figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected se-figure-over-selected se-component-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><td class="" style="vertical-align: top"><div><strong>Invoice No:</strong> {{ invoice_number }}&nbsp;<br></div><div><strong>Date:</strong> {{ invoice_date }}&nbsp;<br></div><div><strong>Due Date:</strong> {{ invoice_due_date }}&nbsp;<br></div><div><strong>Account No:</strong> {{ account_number }}&nbsp;<br></div></td><td class="" style="vertical-align: top"><div><span style="font-size: 18px"><span style="color: rgb(59, 130, 246)"><strong>Payment Info</strong></span></span></div><div><strong>Account:</strong> {{ account_number }}&nbsp;</div><div><strong>A/C Name:</strong> {{ account_name }}&nbsp;<br></div><div><strong>Bank Details:</strong> {{ bank_details }}&nbsp;<br></div></td></tr></tbody></table></figure><p><strong><br></strong></p><p><strong>Bill To:</strong><br></p><p><span style="color: #3b82f6"><strong>Company Name</strong></span><br>{{ company_name }}<br>Location : {{ company_location }}</p><p><br></p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 6.87023%"><col style="width: 34.8964%"><col style="width: 19.8473%"><col style="width: 20.1527%"><col style="width: 25%"></colgroup><tbody><tr><td class="" style="background-color: rgb(191, 219, 254);color: rgb(59, 130, 246);font-weight: bold"><div>NO</div></td><td class="" style="background-color: rgb(191, 219, 254);border: 1px solid rgb(255, 255, 255);color: rgb(59, 130, 246);font-weight: bold"><div>Name<br></div></td><td class="" style="background-color: rgb(191, 219, 254);text-align: right;border: 1px solid rgb(255, 255, 255);color: rgb(59, 130, 246);font-weight: bold"><div>Unit Price<br></div></td><td class="" style="background-color: rgb(191, 219, 254);text-align: center;border: 1px solid rgb(255, 255, 255);color: rgb(59, 130, 246);font-weight: bold"><div>Quantity<br></div></td><td class="" style="background-color: rgb(191, 219, 254);text-align: right;border: 1px solid rgb(255, 255, 255);color: rgb(59, 130, 246);font-weight: bold"><div>Total</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="5" rowspan="1"><div>{% for item in line_items %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr><tr><td class=""><div>{{ item.id }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>​{{ item.name }}&nbsp;​</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div>\${{ item.price }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: center"><div>{{ item.qty }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div>\${{ item.qty * item.price }}</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="5" rowspan="1"><div>{% endfor %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr></tbody></table></figure><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 25%"><col style="width: 25%"><col style="width: 31.952%"><col style="width: 18.048%"></colgroup><tbody><tr><td><br></td><td><br></td><td class="" style="text-align: right;color: rgb(59, 130, 246);font-weight: bold"><div><strong><span style="color: #3b82f6">Sub Total</span></strong></div></td><td class="" style="text-align: right"><div>\${{ invoice_total }}&nbsp;</div></td></tr><tr><td><br></td><td><br></td><td class="" style="text-align: right;color: rgb(59, 130, 246);font-weight: bold"><div>Tax({{ tax_percent }}%)<br></div></td><td class="" style="text-align: right"><div>$0.00</div></td></tr><tr><td><br></td><td><br></td><td class="" style="text-align: right;color: rgb(59, 130, 246);font-weight: bold"><div>Grand Total<br></div></td><td class="" style="text-align: right;color: rgb(59, 130, 246);font-weight: bold"><div>\${{ invoice_total }}</div></td></tr></tbody></table></figure><p><br></p><p style="text-align: center"><span style="color: #3b82f6"><strong>THANK YOU FOR YOUR BUSINESS</strong></span><br></p><p><span style="color: #3b82f6"><strong>​</strong></span></p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 72.41%"><col style="width: 27.59%"></colgroup><tbody><tr><td><br></td><td class=""><div><strong>Signature</strong></div><div><br></div><div>______________________</div></td></tr></tbody></table></figure><p><span style="color: #3b82f6"><strong><br></strong></span></p><p>​<br></p>`,
    css: "",
    sampleData: {
      account_number: "#1244555",
      account_name: "John Doe",
      bank_details: "Acme Corp",
      company_name: "55 Lorem Impus Street",
      company_location: "Impus 53433",
      invoice_date: "01 / 10 / 2026",
      invoice_due_date: "03 / 12 / 2026",
      invoice_total: 1250,
      invoice_number: "INV-2026-0042",
      tax_percent: 5,
      line_items: [
        {
          id: 1,
          name: "Consulting",
          qty: 10,
          price: 100,
        },
        {
          id: 2,
          name: "Support Plan",
          qty: 1,
          price: 250,
        },
      ],
    },
    settings: { ...portraitA4 },
    headerHtml: `<style>
        #header-div {
          color: #3b82f6;
          padding: 30px 30px;
          top: 0;
          display: flex;
          font-size: 18px;
          font-weight: bold;
        }
        #header-div > div {
          flex: 1;
        }
      </style>

      <div id="header-div">
        <div style="text-align: left; font-size: 20px">
          INVOICE {{ invoice_number }}
        </div>

        <div style="text-align: right">BRAND NAME</div>
      </div>`,
    footerHtml: `<style>
        #footer-div {
          background-color: #bfdbfe;
          padding: 10px 20px;
          bottom: 0;
          display: flex;
          font-size: 14px;
          margin-bottom: -10px;
        }
        #footer-div > div {
          flex: 1;
        }
      </style>
      <div id="footer-div">
        <div style="text-align: left">
          <div>+123 456 7890</div>
          <div>+123 456 7891</div>
        </div>
        <div style="">
          <div>sales@support.com</div>
          <div>www.support.com</div>
        </div>
        <div style="text-align: right">
          Address:<br />
          Lorem ImPus
        </div>
      </div> `,
  },
  {
    id: "service-agreement",
    categoryId: "contracts",
    name: "Service Agreement",
    description: "Basic service contract with parties and terms.",
    bodyHtml: `<p style="text-align: center"><span style="font-size: 24px"><strong>Service Agreement</strong></span></p><p>This agreement is entered into on <strong>{{ contract_date }}</strong> between:</p><p><strong>Provider:</strong> {{ provider_name }}<br><strong>Client:</strong> {{ client_name }}</p><p><span style="font-size: 16px"><strong>1. Scope of Work</strong></span></p><p>{{ scope_of_work }}</p><p><span style="font-size: 16px"><strong>2. Fees</strong></span></p><p>Total fee: <strong>{{ contract_fee }}</strong>. Payment terms: {{ payment_terms }}.</p><p><span style="font-size: 16px"><strong>3. Term</strong></span></p><p>Start: {{ start_date }} · End: {{ end_date }}</p>{% if include_confidentiality %}<p><span style="font-size: 16px"><strong>4. Confidentiality</strong></span></p><p>Both parties agree to keep confidential information private during and after this engagement.</p>{% endif %}<p><br></p><p><br></p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>________________________</div><div>Provider: {{ provider_name }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div>________________________</div><div>Client: {{ client_name }}</div></td></tr></tbody></table></figure>`,
    css: "",
    sampleData: {
      contract_date: "July 22, 2026",
      provider_name: "Acme Consulting LLC",
      client_name: "Northwind Traders",
      scope_of_work:
        "Provide monthly business consulting, reporting, and process recommendations.",
      contract_fee: "$5,000.00",
      payment_terms: "Net 30",
      start_date: "August 1, 2026",
      end_date: "July 31, 2027",
      include_confidentiality: true,
    },
    settings: { ...portraitA4 },
    headerHtml: DEFAULT_HEADER_HTML,
    footerHtml: DEFAULT_FOOTER_HTML,
  },
  {
    id: "shipping-label",
    categoryId: "shipping_labels",
    name: "Shipping Label",
    description: "Compact ship-to / ship-from label with barcode.",
    bodyHtml: `<p><span style="font-size: 10px"><span style="color: rgb(102, 102, 102)">FROM</span></span></p><p><span style="font-size: 12px"><strong>{{ from_name }}</strong><br>{{ from_address }}<br>{{ from_city }}, {{ from_state }} {{ from_zip }}</span></p><hr><p><span style="font-size: 10px"><span style="color: rgb(102, 102, 102)">SHIP TO</span></span></p><p><span style="font-size: 18px"><strong>{{ to_name }}</strong></span><br><span style="font-size: 12px">{{ to_address }}<br>{{ to_city }}, {{ to_state }} {{ to_zip }}</span></p><p><span style="font-size: 11px">Tracking: {{ tracking_number }} · Weight: {{ weight }}</span></p><p style="text-align: center">{{ tracking_number | render_barcode(type="code128", style="width: 220px;") }}</p>`,
    css: "",
    sampleData: {
      from_name: "Acme Warehouse",
      from_address: "100 Industrial Rd",
      from_city: "Austin",
      from_state: "TX",
      from_zip: "78701",
      to_name: "Jane Customer",
      to_address: "42 Maple Street",
      to_city: "Denver",
      to_state: "CO",
      to_zip: "80202",
      tracking_number: "1Z999AA10123456784",
      weight: "2.4 lb",
    },
    settings: { ...compactMargins },
    headerHtml: "",
    footerHtml: "",
  },
  {
    id: "retail-receipt",
    categoryId: "receipts",
    name: "Retail Receipt",
    description: "Point-of-sale style receipt with totals.",
    bodyHtml: `<p style="text-align: center"><span style="font-size: 16px"><strong>{{ store_name }}</strong></span></p><p style="text-align: center"><span style="font-size: 12px">{{ store_address }}</span></p><p style="text-align: center"><span style="font-size: 12px">Receipt #{{ receipt_number }} · {{ receipt_date }}</span></p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 60%"><col style="width: 40%"></colgroup><tbody><tr><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255)"><div><strong>Item</strong></div></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255);text-align: right"><div><strong>Amount</strong></div></td></tr><tr class="show-only-in-editor"><td class="" colspan="2" rowspan="1"><div>{% for item in line_items %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr><tr><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>{{ item.name }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div>{{ item.qty }} × {{ item.price }}</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="2" rowspan="1"><div>{% endfor %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr></tbody></table></figure><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 60%"><col style="width: 40%"></colgroup><tbody><tr><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>Subtotal</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div>{{ subtotal }}</div></td></tr><tr><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>Tax</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div>{{ tax }}</div></td></tr><tr><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255)"><div><strong>Total</strong></div></td><td class="" style="background-color: rgb(229, 231, 235);border: 1px solid rgb(255, 255, 255);text-align: right"><div><strong>{{ total }}</strong></div></td></tr></tbody></table></figure><p style="text-align: center"><span style="color: rgb(85, 85, 85)"><span style="font-size: 12px">Paid via {{ payment_method }}</span></span></p><p style="text-align: center"><span style="font-size: 12px">Thank you!</span></p>`,
    css: "",
    sampleData: {
      store_name: "Corner Market",
      store_address: "12 Main St, Springfield",
      receipt_number: "R-88421",
      receipt_date: "July 22, 2026 14:32",
      subtotal: "$36.50",
      tax: "$2.92",
      total: "$39.42",
      payment_method: "Visa ****4242",
      line_items: [
        { name: "Coffee beans", qty: 1, price: "$14.00" },
        { name: "Pastry", qty: 2, price: "$4.50" },
        { name: "Juice", qty: 1, price: "$13.50" },
      ],
    },
    settings: {
      ...DEFAULT_PAGE_SETTINGS,
      pageSize: "A5",
      orientation: "portrait",
      marginTop: 8,
      marginRight: 8,
      marginBottom: 8,
      marginLeft: 8,
      displayHeaderFooter: false,
    },
    headerHtml: "",
    footerHtml: "",
  },
  {
    id: "residential-lease",
    categoryId: "lease_agreement",
    name: "Residential Lease",
    description: "Residential lease summary with parties and rent.",
    bodyHtml: `<p style="text-align: center"><span style="font-size: 24px"><strong>Residential Lease Agreement</strong></span></p><p>This lease is made on <strong>{{ lease_date }}</strong> between Landlord <strong>{{ landlord_name }}</strong> and Tenant <strong>{{ tenant_name }}</strong>.</p><p><span style="font-size: 16px"><strong>Property</strong></span></p><p>{{ property_address }}</p><p><span style="font-size: 16px"><strong>Term</strong></span></p><p>From {{ lease_start }} to {{ lease_end }}.</p><p><span style="font-size: 16px"><strong>Rent</strong></span></p><p>Monthly rent: <strong>{{ monthly_rent }}</strong>, due on day {{ rent_due_day }} of each month. Security deposit: {{ security_deposit }}.</p><p><span style="font-size: 16px"><strong>Occupants</strong></span></p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 100%"></colgroup><tbody><tr class="show-only-in-editor"><td class="" colspan="1" rowspan="1"><div>{% for person in occupants %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr><tr><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>• {{ person.name }}</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="1" rowspan="1"><div>{% endfor %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr></tbody></table></figure>{% if pets_allowed %}<p>Pets are allowed subject to written approval.</p>{% else %}<p>No pets are allowed on the premises.</p>{% endif %}<p><br></p><p><br></p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>________________________</div><div>Landlord: {{ landlord_name }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div>________________________</div><div>Tenant: {{ tenant_name }}</div></td></tr></tbody></table></figure>`,
    css: "",
    sampleData: {
      lease_date: "July 1, 2026",
      landlord_name: "River Property LLC",
      tenant_name: "Alex Johnson",
      property_address: "88 Oak Avenue, Apt 4B, Seattle, WA 98101",
      lease_start: "August 1, 2026",
      lease_end: "July 31, 2027",
      monthly_rent: "$2,150.00",
      rent_due_day: 1,
      security_deposit: "$2,150.00",
      pets_allowed: false,
      occupants: [{ name: "Alex Johnson" }, { name: "Sam Johnson" }],
    },
    settings: { ...portraitA4 },
    headerHtml: DEFAULT_HEADER_HTML,
    footerHtml: DEFAULT_FOOTER_HTML,
  },
  {
    id: "certificate-of-achievement",
    categoryId: "certificates",
    name: "Certificate of Achievement",
    description: "Landscape A4 certificate for awards and completion.",
    bodyHtml:
      '<figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto" style="border: 6px double rgb(30, 58, 95)"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><td class="" colspan="2" rowspan="1" style="border: 1px solid rgb(255, 255, 255);text-align: center"><div><br></div><div>​<br></div><div class="se-component se-image-container __se__float-center"><figure style="width: 100px; height: 100px;" class=""><img src="{{ organization_logo }}" alt="{{ organization_logo }}" width="100" height="100" data-se-size="100px,100px" data-se-file-name="{{ organization_logo }}" data-se-file-size="0" data-se-index="0" style="width: 100px; height: 100px; transform: rotate(0deg);"></figure></div><div><br></div><div><span style="font-size: 12px"><span style="color: rgb(85, 85, 85)">{{ organization_name }}</span></span></div><div><span style="font-size: 12px"><span style="color: rgb(85, 85, 85)"><br></span></span></div><div><span style="font-size: 36px"><span style="color: rgb(30, 58, 95)"><strong>Certificate of Achievement</strong></span></span></div><div><br></div><div>​<br></div><div><span style="color: rgb(68, 68, 68)">This certifies that</span></div><div><span style="font-size: 30px"><strong>{{ recipient_name }}</strong></span></div><div>{{ award_text }}</div><div><span style="font-size: 20px;"><strong>{{ course_name }}</strong></span></div><div><br></div><div><br></div><div><br></div><div>​<br></div><div><br></div></td></tr><tr><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: center"><div>________________</div><div>{{ signer_name }}</div><div><span style="font-size: 12px"><span style="color: rgb(102, 102, 102)">{{ signer_title }}</span></span></div><div><br></div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: center"><div><strong>{{ award_date }}</strong></div><div><span style="font-size: 12px"><span style="color: rgb(102, 102, 102)">Date</span></span></div><div><br></div></td></tr></tbody></table></figure>',
    css: "",
    sampleData: {
      organization_name: "The PDF Maker Academy",
      organization_logo: "https://app.thepdfmaker.com/logo192.png",
      recipient_name: "Morgan Lee",
      award_text:
        "has successfully completed the requirements and demonstrated excellence in",
      course_name: "Document Automation Fundamentals",
      award_date: "July 22, 2026",
      signer_name: "Jordan Blake",
      signer_title: "Program Director",
    },
    settings: {
      pageSize: "A4",
      orientation: "landscape",
      customWidth: "210mm",
      customHeight: "297mm",
      marginTop: 15,
      marginRight: 15,
      marginBottom: 15,
      marginLeft: 15,
      marginUnit: "mm",
      printBackground: true,
      displayHeaderFooter: false,
      textDirection: "ltr",
    },
    headerHtml: "",
    footerHtml: "",
  },
  {
    id: "event-ticket",
    categoryId: "tickets",
    name: "Event Ticket",
    description: "Event ticket with seat info and QR code.",
    bodyHtml: `<figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto" style="border: 2px solid rgb(17, 17, 17)"><colgroup><col style="width: 70%"><col style="width: 30%"></colgroup><tbody><tr><td class="" style="border: 1px solid rgb(255, 255, 255);vertical-align: top;padding: 20px"><div><span style="font-size: 11px"><span style="color: rgb(102, 102, 102)">{{ event_type }}</span></span></div><div><span style="font-size: 24px"><strong>{{ event_name }}</strong></span></div><div>{{ venue_name }}</div><div>{{ event_date }} · {{ event_time }}</div><div><br></div><div>Section <strong>{{ section }}</strong> · Row <strong>{{ row }}</strong> · Seat <strong>{{ seat }}</strong></div><div><br></div><div>Guest: {{ guest_name }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);border-left: 2px dashed rgb(17, 17, 17);background-color: rgb(247, 247, 247);text-align: center;vertical-align: middle;padding: 12px"><div><span style="font-size: 12px"><strong>{{ ticket_code }}</strong></span></div><div>{{ ticket_code | render_qr(width=160, margin=1, style="width: 100px;") }}</div><div><strong>{{ ticket_price }}</strong></div></td></tr></tbody></table></figure>`,
    css: "",
    sampleData: {
      event_type: "Concert",
      event_name: "Summer Sounds Live",
      venue_name: "City Arena",
      event_date: "August 15, 2026",
      event_time: "8:00 PM",
      section: "A",
      row: "12",
      seat: "8",
      guest_name: "Taylor Reed",
      ticket_code: "TKT-8821-SUMMER",
      ticket_price: "$89.00",
    },
    settings: {
      ...DEFAULT_PAGE_SETTINGS,
      pageSize: "A5",
      orientation: "landscape",
      marginTop: 10,
      marginRight: 10,
      marginBottom: 10,
      marginLeft: 10,
      displayHeaderFooter: false,
    },
    headerHtml: "",
    footerHtml: "",
  },
  {
    id: "consulting-quote",
    categoryId: "quotes",
    name: "Consulting Quote",
    description: "Professional quote with line items and validity period.",
    bodyHtml: `<figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><td class="" style="vertical-align: top"><div><span style="font-size: 24px"><span style="color: rgb(59, 130, 246)"><strong>QUOTE</strong></span></span></div><div>{{ company_name }}</div><div>{{ company_address }}</div></td><td class="" style="text-align: right;vertical-align: top"><div><strong>Quote #:</strong> {{ quote_number }}</div><div><strong>Date:</strong> {{ quote_date }}</div><div><strong>Valid until:</strong> {{ valid_until }}</div></td></tr></tbody></table></figure><p><strong>Prepared for:</strong><br>{{ client_name }}<br>{{ client_company }}<br>{{ client_email }}</p><p><br></p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 45%"><col style="width: 15%"><col style="width: 20%"><col style="width: 20%"></colgroup><tbody><tr><td class="" style="background-color: rgb(191, 219, 254);color: rgb(59, 130, 246);font-weight: bold;border: 1px solid rgb(255, 255, 255)"><div>Description</div></td><td class="" style="background-color: rgb(191, 219, 254);color: rgb(59, 130, 246);font-weight: bold;text-align: center;border: 1px solid rgb(255, 255, 255)"><div>Qty</div></td><td class="" style="background-color: rgb(191, 219, 254);color: rgb(59, 130, 246);font-weight: bold;text-align: right;border: 1px solid rgb(255, 255, 255)"><div>Rate</div></td><td class="" style="background-color: rgb(191, 219, 254);color: rgb(59, 130, 246);font-weight: bold;text-align: right;border: 1px solid rgb(255, 255, 255)"><div>Amount</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="4" rowspan="1"><div>{% for item in line_items %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr><tr><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>{{ item.name }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: center"><div>{{ item.qty }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div>$ {{ item.rate }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div>$ {{ item.qty * item.rate }}</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="4" rowspan="1"><div>{% endfor %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr></tbody></table></figure><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 60%"><col style="width: 40%"></colgroup><tbody><tr><td><br></td><td class="" style="text-align: right;border: 1px solid rgb(255, 255, 255)"><div>Subtotal: $ {{ quote_total }}</div></td></tr><tr><td><br></td><td class="" style="background-color: rgb(59, 130, 246);color: rgb(255, 255, 255);text-align: right;border: 1px solid rgb(255, 255, 255)"><div><strong>Total: $ {{ quote_total }}</strong></div></td></tr></tbody></table></figure><p><strong>Terms &amp; Notes:</strong><br>{{ terms }}</p>`,
    css: "",
    sampleData: {
      company_name: "Acme Consulting",
      company_address: "100 Business Park, Austin TX 78701",
      quote_number: "QT-2026-018",
      quote_date: "July 22, 2026",
      valid_until: "August 22, 2026",
      client_name: "Sarah Chen",
      client_company: "Northwind Traders",
      client_email: "sarah@northwind.com",
      quote_total: 4800,
      terms:
        "Payment due within 30 days of acceptance. Scope changes may affect pricing.",
      line_items: [
        { name: "Discovery workshop", qty: 1, rate: 1200 },
        { name: "Implementation (hours)", qty: 24, rate: 150 },
      ],
    },
    settings: { ...portraitA4 },
    headerHtml: DEFAULT_HEADER_HTML,
    footerHtml: DEFAULT_FOOTER_HTML,
  },
  {
    id: "purchase-order",
    categoryId: "orders",
    name: "Purchase Order",
    description: "Standard PO with vendor details and line items.",
    bodyHtml: `<p style="text-align: center"><span style="font-size: 22px"><strong>PURCHASE ORDER</strong></span></p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><td class="" style="vertical-align: top"><div><strong>PO Number:</strong> {{ po_number }}</div><div><strong>Date:</strong> {{ po_date }}</div><div><strong>Requested by:</strong> {{ requested_by }}</div></td><td class="" style="vertical-align: top"><div><strong>Vendor:</strong> {{ vendor_name }}</div><div>{{ vendor_address }}</div><div>{{ vendor_email }}</div></td></tr></tbody></table></figure><p><strong>Ship To:</strong><br>{{ ship_to_name }}<br>{{ ship_to_address }}</p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 12%"><col style="width: 38%"><col style="width: 15%"><col style="width: 17%"><col style="width: 18%"></colgroup><tbody><tr><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;text-align: center;border: 1px solid rgb(255, 255, 255)"><div>SKU</div></td><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;border: 1px solid rgb(255, 255, 255)"><div>Description</div></td><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;text-align: center;border: 1px solid rgb(255, 255, 255)"><div>Qty</div></td><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;text-align: right;border: 1px solid rgb(255, 255, 255)"><div>Unit</div></td><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;text-align: right;border: 1px solid rgb(255, 255, 255)"><div>Total</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="5" rowspan="1"><div>{% for item in line_items %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr><tr><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: center"><div>{{ item.sku }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>{{ item.description }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: center"><div>{{ item.qty }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div>$ {{ item.unit_price }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div>$ {{ item.qty * item.unit_price }}</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="5" rowspan="1"><div>{% endfor %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr></tbody></table></figure><p style="text-align: right"><strong>Grand Total: $ {{ po_total }}</strong></p>`,
    css: "",
    sampleData: {
      po_number: "PO-8842",
      po_date: "July 22, 2026",
      requested_by: "Alex Johnson",
      vendor_name: "SupplyCo Inc.",
      vendor_address: "500 Vendor Lane, Dallas TX 75201",
      vendor_email: "orders@supplyco.com",
      ship_to_name: "Acme Warehouse",
      ship_to_address: "100 Industrial Rd, Austin TX 78701",
      po_total: 1575,
      line_items: [
        { sku: "WDG-001", description: "Widget A", qty: 50, unit_price: 12 },
        { sku: "WDG-002", description: "Widget B", qty: 25, unit_price: 39 },
      ],
    },
    settings: { ...portraitA4 },
    headerHtml: DEFAULT_HEADER_HTML,
    footerHtml: DEFAULT_FOOTER_HTML,
  },
  {
    id: "project-proposal",
    categoryId: "proposals",
    name: "Project Proposal",
    description: "Client proposal with scope, timeline, and pricing.",
    bodyHtml: `<p style="text-align: center"><span style="font-size: 26px"><span style="color: rgb(30, 58, 95)"><strong>Project Proposal</strong></span></span></p><p style="text-align: center"><span style="color: rgb(102, 102, 102)">{{ project_name }}</span></p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><td class="" style="border: 1px solid rgb(255, 255, 255)"><div><strong>Prepared for:</strong> {{ client_name }}</div><div>{{ client_company }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div><strong>Date:</strong> {{ proposal_date }}</div><div><strong>Reference:</strong> {{ proposal_ref }}</div></td></tr></tbody></table></figure><p><span style="font-size: 16px"><strong>Executive Summary</strong></span></p><p>{{ executive_summary }}</p><p><span style="font-size: 16px"><strong>Scope of Work</strong></span></p><p>{{ scope_of_work }}</p><p><span style="font-size: 16px"><strong>Timeline</strong></span></p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 35%"><col style="width: 65%"></colgroup><tbody><tr><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;border: 1px solid rgb(255, 255, 255)"><div>Phase</div></td><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;border: 1px solid rgb(255, 255, 255)"><div>Duration</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="2" rowspan="1"><div>{% for phase in phases %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr><tr><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>{{ phase.name }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>{{ phase.duration }}</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="2" rowspan="1"><div>{% endfor %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr></tbody></table></figure><p><span style="font-size: 16px"><strong>Investment</strong></span></p><p>Total project fee: <strong>$ {{ project_fee }}</strong>. Payment terms: {{ payment_terms }}.</p><p><br></p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>________________________</div><div>{{ provider_name }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div>________________________</div><div>{{ client_name }}</div></td></tr></tbody></table></figure>`,
    css: "",
    sampleData: {
      project_name: "Website Redesign & Automation",
      client_name: "Jordan Blake",
      client_company: "Brightline Media",
      proposal_date: "July 22, 2026",
      proposal_ref: "PROP-2026-07",
      executive_summary:
        "We propose a full redesign of your marketing site with integrated PDF document automation.",
      scope_of_work:
        "UX audit, responsive redesign, template builder integration, and staff training.",
      project_fee: 18500,
      payment_terms: "50% upfront, 50% on delivery",
      provider_name: "Acme Digital Studio",
      phases: [
        { name: "Discovery & Design", duration: "2 weeks" },
        { name: "Development", duration: "4 weeks" },
        { name: "Launch & Training", duration: "1 week" },
      ],
    },
    settings: { ...portraitA4 },
    headerHtml: DEFAULT_HEADER_HTML,
    footerHtml: DEFAULT_FOOTER_HTML,
  },
  {
    id: "packing-slip",
    categoryId: "shipping_labels",
    name: "Packing Slip",
    description: "Order packing slip with SKU line items.",
    bodyHtml: `<p style="text-align: center"><span style="font-size: 18px"><strong>PACKING SLIP</strong></span></p><p><strong>Order #:</strong> {{ order_number }} · <strong>Ship date:</strong> {{ ship_date }}</p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><td class="" style="vertical-align: top;border: 1px solid rgb(255, 255, 255)"><div><span style="font-size: 10px;color: rgb(102, 102, 102)">SHIP FROM</span></div><div><strong>{{ from_name }}</strong><br>{{ from_address }}</div></td><td class="" style="vertical-align: top;border: 1px solid rgb(255, 255, 255)"><div><span style="font-size: 10px;color: rgb(102, 102, 102)">SHIP TO</span></div><div><strong>{{ to_name }}</strong><br>{{ to_address }}<br>{{ to_city }}, {{ to_state }} {{ to_zip }}</div></td></tr></tbody></table></figure><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 20%"><col style="width: 50%"><col style="width: 15%"><col style="width: 15%"></colgroup><tbody><tr><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;border: 1px solid rgb(255, 255, 255)"><div>SKU</div></td><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;border: 1px solid rgb(255, 255, 255)"><div>Item</div></td><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;text-align: center;border: 1px solid rgb(255, 255, 255)"><div>Qty</div></td><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;text-align: center;border: 1px solid rgb(255, 255, 255)"><div>Shipped</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="4" rowspan="1"><div>{% for item in line_items %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr><tr><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>{{ item.sku }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>{{ item.name }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: center"><div>{{ item.qty }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: center"><div>{{ item.shipped }}</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="4" rowspan="1"><div>{% endfor %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr></tbody></table></figure><p><strong>Notes:</strong> {{ notes }}</p>`,
    css: "",
    sampleData: {
      order_number: "ORD-99281",
      ship_date: "July 22, 2026",
      from_name: "Acme Warehouse",
      from_address: "100 Industrial Rd, Austin TX 78701",
      to_name: "Jane Customer",
      to_address: "42 Maple Street",
      to_city: "Denver",
      to_state: "CO",
      to_zip: "80202",
      notes: "Fragile items — handle with care.",
      line_items: [
        { sku: "BOX-12", name: "Storage Box (Large)", qty: 2, shipped: 2 },
        { sku: "TAPE-01", name: "Packing Tape", qty: 3, shipped: 3 },
        { sku: "LBL-05", name: "Shipping Labels", qty: 1, shipped: 1 },
      ],
    },
    settings: { ...portraitA4, displayHeaderFooter: false },
    headerHtml: "",
    footerHtml: "",
  },
  {
    id: "weekly-timesheet",
    categoryId: "hr",
    name: "Weekly Timesheet",
    description: "Employee weekly hours log with daily entries.",
    bodyHtml: `<p style="text-align: center"><span style="font-size: 20px"><strong>Weekly Timesheet</strong></span></p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><td class="" style="border: 1px solid rgb(255, 255, 255)"><div><strong>Employee:</strong> {{ employee_name }}</div><div><strong>Department:</strong> {{ department }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div><strong>Week ending:</strong> {{ week_ending }}</div><div><strong>Manager:</strong> {{ manager_name }}</div></td></tr></tbody></table></figure><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 20%"><col style="width: 45%"><col style="width: 17%"><col style="width: 18%"></colgroup><tbody><tr><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;border: 1px solid rgb(255, 255, 255)"><div>Day</div></td><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;border: 1px solid rgb(255, 255, 255)"><div>Project / Task</div></td><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;text-align: center;border: 1px solid rgb(255, 255, 255)"><div>Hours</div></td><td class="" style="background-color: rgb(229, 231, 235);font-weight: bold;border: 1px solid rgb(255, 255, 255)"><div>Notes</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="4" rowspan="1"><div>{% for entry in time_entries %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr><tr><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>{{ entry.day }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>{{ entry.project }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: center"><div>{{ entry.hours }}</div></td><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>{{ entry.notes }}</div></td></tr><tr class="show-only-in-editor"><td class="" colspan="4" rowspan="1"><div>{% endfor %}&nbsp;(use <del>Row</del> - Hide Row button in toolbar to hide this row)</div></td></tr><tr><td class="" colspan="2" style="background-color: rgb(156, 163, 175);font-weight: bold;border: 1px solid rgb(255, 255, 255)"><div>Total Hours</div></td><td class="" style="background-color: rgb(156, 163, 175);font-weight: bold;text-align: center;border: 1px solid rgb(255, 255, 255)"><div>{{ total_hours }}</div></td><td class="" style="background-color: rgb(156, 163, 175);border: 1px solid rgb(255, 255, 255)"><div><br></div></td></tr></tbody></table></figure><p><br></p><figure class="se-flex-component se-input-component se-scroll-figure-x se-figure-selected" style="width: 100%"><table class="se-table-layout-auto"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><td class="" style="border: 1px solid rgb(255, 255, 255)"><div>Employee signature: ____________________</div></td><td class="" style="border: 1px solid rgb(255, 255, 255);text-align: right"><div>Manager approval: ____________________</div></td></tr></tbody></table></figure>`,
    css: "",
    sampleData: {
      employee_name: "Morgan Lee",
      department: "Engineering",
      week_ending: "July 26, 2026",
      manager_name: "Jordan Blake",
      total_hours: 40,
      time_entries: [
        { day: "Mon", project: "API integration", hours: 8, notes: "" },
        { day: "Tue", project: "Template builder", hours: 8, notes: "" },
        {
          day: "Wed",
          project: "Template builder",
          hours: 8,
          notes: "Code review",
        },
        { day: "Thu", project: "Bug fixes", hours: 8, notes: "" },
        { day: "Fri", project: "Documentation", hours: 8, notes: "" },
      ],
    },
    settings: { ...portraitA4 },
    headerHtml: DEFAULT_HEADER_HTML,
    footerHtml: DEFAULT_FOOTER_HTML,
  },
];

export const GALLERY_TEMPLATES: GalleryTemplate[] = GALLERY_TEMPLATE_DEFINITIONS.map(
  (template) => ({
    ...template,
    settings: template.settings as PageSettings,
    imageUrl: getGalleryTemplateImageUrl(template.id),
  }),
);

export function getGalleryTemplateById(id: string) {
  return GALLERY_TEMPLATES.find((t) => t.id === id) || null;
}

export function getGalleryTemplatesByCategory(categoryId: string) {
  return GALLERY_TEMPLATES.filter((t) => t.categoryId === categoryId);
}
