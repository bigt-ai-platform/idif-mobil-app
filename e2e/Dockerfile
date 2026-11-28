FROM node:22-bookworm-slim AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ENV CI=1
ENV EXPO_NO_TELEMETRY=1
ENV EXPO_PUBLIC_BACKEND_MODE=mock
RUN npx expo export --platform web --output-dir /app/web-build

FROM nginx:alpine
COPY --from=builder /app/web-build /usr/share/nginx/html
COPY e2e/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
