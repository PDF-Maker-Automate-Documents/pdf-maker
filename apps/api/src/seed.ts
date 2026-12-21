import { loadConfig } from "./config.js";
import { createContainer } from "./container.js";

const config = loadConfig();
const container = await createContainer(config);

const email = "demo@example.com";
const password = "password123";

if (!config.ALLOW_DEMO_USER) {
  const removed = await container.services.auth.deleteDemoUser();
  console.log(removed ? `Removed demo user ${email}` : "Demo user is disabled");
  process.exit(0);
}

try {
  await container.services.auth.register({ email, password, name: "Demo User" });
  console.log(`Created demo user ${email} / ${password}`);
} catch (error) {
  console.log("Demo user already exists or could not be created:", (error as Error).message);
}

const login = await container.services.auth.login({ email, password });
const userId = login.user.id;

const existing = await container.services.templates.list(userId, { limit: 1, offset: 0 });
if (existing.total === 0) {
  await container.services.templates.create(userId, {
    type: "html",
    name: "Sample invoice",
    html: {
      bodyHtml: "<h1>Invoice {{ invoice_number }}</h1><p>{{ customer_name }}</p>",
      headerHtml: "",
      footerHtml: "",
      css: "body { font-family: Roboto, sans-serif; }",
      sampleData: { invoice_number: "INV-001", customer_name: "Ada Lovelace" },
      settings: {
        pageSize: "A4",
        orientation: "portrait",
        customWidth: "210mm",
        customHeight: "297mm",
        marginTop: 10,
        marginRight: 10,
        marginBottom: 10,
        marginLeft: 10,
        marginUnit: "mm",
        printBackground: true,
        displayHeaderFooter: false,
        textDirection: "ltr",
      },
    },
  });
  console.log("Created sample HTML template");
}

process.exit(0);
