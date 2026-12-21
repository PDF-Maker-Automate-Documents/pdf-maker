import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runStorageContract } from "@pdf-maker/core/contracts";
import { createLocalStorage } from "./index.js";

runStorageContract("local", async () => {
  const rootDir = await mkdtemp(join(tmpdir(), "pdfmaker-storage-"));
  return createLocalStorage({ rootDir, publicBaseUrl: "http://localhost:4000" });
});
