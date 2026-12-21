# apps/web

Vite + React + shadcn UI. Talks to the API through `@pdf-maker/api-client`. Only `VITE_*` env vars are allowed (`VITE_API_URL`, plus `VITE_DOCS_URL` / `VITE_GITHUB_URL` for the top bar links). Unset docs and GitHub URLs fall back to the public open-source repo.

UI mirrors the hosted PDF Maker dashboard: brand blue `#407bff` (`--primary`), Poppins, icon-rail sidebar + top bar, gray-header tables. Editors render full screen outside the shell.

Pages:
- `/` templates
- `/templates/:id/html` WYSIWYG editor (Body/CSS/Header/Footer, gallery on create)
- `/templates/new` create flow with Blank start vs Template gallery for HTML templates
- `/templates/:id/gdoc` Google Doc editor (Drive iframe, picker, fields, preview)
- `/templates/new`, `/api-keys`, `/runs`, `/settings`
