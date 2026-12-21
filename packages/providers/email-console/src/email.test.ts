import { runEmailContract } from "@pdf-maker/core/contracts";
import { createConsoleEmail } from "./index.js";

runEmailContract("console", () => createConsoleEmail());
