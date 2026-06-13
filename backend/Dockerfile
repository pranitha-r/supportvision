# ---------- Build stage ----------
# mediasoup compiles a native worker, so we need python3 + a C/C++ toolchain.
FROM node:20-bookworm AS build

# Mediasoup build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-pip build-essential \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# Prune dev dependencies for the runtime image
RUN npm prune --omit=dev

# ---------- Runtime stage ----------
FROM node:20-bookworm-slim AS runtime

# ffmpeg is required for server-side recording muxing
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
WORKDIR /app

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package*.json ./

# Persisted uploads & recordings live here (mount a volume in production).
# Keep in sync with UPLOAD_DIR in the environment (defaults to /app/uploads).
RUN mkdir -p /app/uploads/files /app/uploads/recordings

EXPOSE 4000
# Mediasoup RTC media port range (keep in sync with .env)
EXPOSE 40000-49999/udp

CMD ["node", "dist/server.js"]
