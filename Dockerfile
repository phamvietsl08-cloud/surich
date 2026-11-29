# Production Dockerfile for Railway / Render / Fly.io
FROM node:22-bookworm-slim AS base

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 1. Install dependencies (resolve Linux binaries cleanly)
COPY package.json ./
RUN npm install --no-audit --no-fund

# 2. Copy source & build
COPY . .
ENV DATABASE_URL="file:/app/prisma/build.db"
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx prisma generate
RUN npm run build
RUN rm -f /app/prisma/build.db

# 3. Runtime setup
RUN sed -i 's/\r$//' /app/docker-entrypoint.sh && chmod +x /app/docker-entrypoint.sh && mkdir -p /app/data/uploads

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV DATABASE_URL="file:/app/data/dev.db"
ENV UPLOAD_DIR="/app/data/uploads"

EXPOSE 3000

ENTRYPOINT ["/app/docker-entrypoint.sh"]
