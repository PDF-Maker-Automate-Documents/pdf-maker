import { loadConfig } from "./config.js";
import { createContainer } from "./container.js";
import { createApp } from "./app.js";

const config = loadConfig();
const container = await createContainer(config);
const app = createApp(container);

app.listen(config.PORT, () => {
  console.log(`PDF Maker API listening on ${config.PUBLIC_BASE_URL}`);
});
