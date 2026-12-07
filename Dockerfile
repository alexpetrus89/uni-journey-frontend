# syntax=docker/dockerfile:1

# ===== build =====
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npx ng build --configuration production

# ===== runtime: static files, unprivileged nginx on 8080 =====
FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
# one build per locale: Italian (default) at /, English at /en/
COPY --from=build /app/dist/uni-journey-frontend-app/browser/it /usr/share/nginx/html
COPY --from=build /app/dist/uni-journey-frontend-app/browser/en /usr/share/nginx/html/en
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
