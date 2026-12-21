# apps/api

Express composition root. Wire adapters only in `src/container.ts`. Routes stay thin and call core services.

Never log secrets. Config comes from zod-validated env in `src/config.ts`.
