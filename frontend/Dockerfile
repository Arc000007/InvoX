# ═══════════════════════════════════════════════
#  InvoX Frontend — Dockerfile (Multi-stage)
# ═══════════════════════════════════════════════

# Stage 1: Install dependencies
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# Stage 2: Build the application
FROM node:22-bookworm-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# API URL is baked at build time in Next.js
ARG NEXT_PUBLIC_API_URL=/api
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_DEMO=1 DEMO_BACKEND=http://backend:8000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN npm run build

# Stage 3: Production runner
FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production

ENV NEXT_TELEMETRY_DISABLED=1
# Copy necessary files from builder
COPY --from=builder /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

USER node

EXPOSE 3000

ENV HOSTNAME="0.0.0.0"

# Cloud Run sets $PORT; Next.js standalone reads it automatically
CMD ["node", "server.js"]
