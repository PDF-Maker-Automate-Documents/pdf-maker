import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const envPath = resolve(root, ".env");
const examplePath = resolve(root, ".env.example");

if (!existsSync(envPath)) {
  copyFileSync(examplePath, envPath);
  console.log("Created .env from .env.example");
} else {
  console.log(".env already exists");
}

const webEnv = resolve(root, "apps/web/.env");
const webExample = resolve(root, "apps/web/.env.example");
if (!existsSync(webEnv)) {
  copyFileSync(webExample, webEnv);
  console.log("Created apps/web/.env from apps/web/.env.example");
}

mkdirSync(resolve(root, "data"), { recursive: true });
console.log("Ready. Next: pnpm install && pnpm --filter @pdf-maker/api seed && pnpm dev");
