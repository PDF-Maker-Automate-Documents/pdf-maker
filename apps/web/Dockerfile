FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml turbo.json ./
COPY packages ./packages
COPY apps/web ./apps/web
ARG VITE_API_URL=http://localhost:4000
ARG VITE_DOCS_URL=https://github.com/PDF-Maker-Automate-Documents/pdf-maker-opensource/tree/main/docs
ARG VITE_GITHUB_URL=https://github.com/PDF-Maker-Automate-Documents/pdf-maker-opensource
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_DOCS_URL=$VITE_DOCS_URL
ENV VITE_GITHUB_URL=$VITE_GITHUB_URL
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @pdf-maker/web... build

FROM nginx:1.27-alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
