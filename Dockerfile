# syntax=docker/dockerfile:1

# Base images pinned by digest: the same commit always builds on the same bytes. Dependabot (docker
# ecosystem) opens a PR when a new image is published under the tag.

# ===== build =====
FROM node:24-alpine@sha256:0b019592717d952c939500c73f855a8441f7b6d0b9ad4b4cdcaf086c7de477c4 AS build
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
# slim: without the image, XSLT and script modules and the libraries they bring, none of which this
# server uses. Less code in the image is less to patch (2026-12-28, fixable HIGH and CRITICAL: 16
# instead of 33).
FROM nginxinc/nginx-unprivileged:1.31-alpine-slim@sha256:a8cb0f33d51fa107c96fd2bd3a71aaf564ec131e9d2bdf8700944f0ed8b170d7
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
# one build per locale: Italian (default) at /, English at /en/
COPY --from=build /app/dist/uni-journey-frontend-app/browser/it /usr/share/nginx/html
COPY --from=build /app/dist/uni-journey-frontend-app/browser/en /usr/share/nginx/html/en
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
