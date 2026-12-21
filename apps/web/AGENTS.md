# apps/web

Vite + React + shadcn UI. Talks to the API through `@pdf-maker/api-client`. Only `VITE_*` env vars are allowed (`VITE_API_URL`, plus optional `VITE_DOCS_URL` / `VITE_GITHUB_URL` for the top bar links).

UI mirrors the hosted PDF Maker dashboard: brand blue `#407bff` (`--primary`), Poppins, icon-rail sidebar + top bar, gray-header tables. Editors render full screen outside the shell.

Pages:
- `/` templates
- `/templates/:id/html` WYSIWYG editor
- `/templates/:id/gdoc` Google Doc template
- `/templates/new`, `/api-keys`, `/runs`
