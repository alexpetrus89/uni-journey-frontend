# syntax=docker/dockerfile:1

# Base images pinned by digest: the same commit always builds on the same bytes. Dependabot (docker
# ecosystem) opens a PR when a new image is published under the tag.

# ===== build =====
FROM node:25-alpine@sha256:bdf2cca6fe3dabd014ea60163eca3f0f7015fbd5c7ee1b0e9ccb4ced6eb02ef4 AS build
WORKDIR /app
COPY package.json package-lock.json ./
# npm's download cache survives between builds (BuildKit cache mount): only changed packages are fetched.
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
RUN npx ng build --configuration production
# Pre-compressed copies next to the files (gzip_static in docker/nginx.conf): compressed once here,
# at the highest level, instead of at every request.
RUN find dist -type f \( -name '*.js' -o -name '*.css' -o -name '*.html' -o -name '*.svg' -o -name '*.json' \) \
    -exec gzip -9 -k {} +

# ===== runtime: static files, unprivileged nginx on 8080 =====
FROM nginxinc/nginx-unprivileged:1.29-alpine@sha256:0c79d56aee561a1d81c63f00eee5fb5fe29279560cdc55e91425133104c7fbe6
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
# one build per locale: Italian (default) at /, English at /en/
COPY --from=build /app/dist/uni-journey-frontend-app/browser/it /usr/share/nginx/html
COPY --from=build /app/dist/uni-journey-frontend-app/browser/en /usr/share/nginx/html/en
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
