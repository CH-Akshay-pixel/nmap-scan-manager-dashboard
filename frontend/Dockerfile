FROM node:22-bookworm-slim AS build
COPY . /app/
RUN cd /app && npm ci --no-audit --no-fund && npm run build && chmod -R a+rX dist

FROM nginx:alpine
COPY --chmod=644 nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
