# ═══════════════════════════════════════════════
#  InvoX Frontend — Dockerfile (Multi-stage)
# ═══════════════════════════════════════════════

# Stage 1: Install dependencies
FROM node:22-trixie-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# The SDK declares Node as a peer. Use the runtime in this image.
RUN npm ci --omit=peer --no-audit --no-fund

# Stage 2: Build the application
FROM node:22-trixie-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# API URL is baked at build time in Next.js
ARG NEXT_PUBLIC_API_URL=/api
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_DEMO=1 DEMO_BACKEND=http://backend:8000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN npm run build

# Stage 3: Production runner
FROM node:22-trixie-slim AS runner
WORKDIR /app

ENV NODE_ENV=production

ENV NEXT_TELEMETRY_DISABLED=1
# Copy necessary files from builder
COPY --from=builder /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

# Export a fresh filesystem layer, independent of cached runtime layers.
FROM scratch
COPY --from=runner / /
WORKDIR /app
ENV PATH=/usr/local/bin:/usr/bin:/bin NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
USER node

EXPOSE 3000

ENV HOSTNAME="0.0.0.0"

# Cloud Run sets $PORT; Next.js standalone reads it automatically
CMD ["node", "server.js"]
