# @pdf-maker/core

Domain types, zod schemas, provider ports, and services.

Rules:
- Never import adapters, Express, or Mongo here.
- Services depend only on ports.
- Contract tests live in `test/contracts` and are exported from `@pdf-maker/core/contracts`.
