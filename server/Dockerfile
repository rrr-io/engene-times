# ENGENE TIMES API. Node runs the TypeScript sources directly (type stripping),
# and the database uses the built-in node:sqlite, so there is no build step and
# nothing native to compile (works the same on the Ampere/arm64 server).
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production \
    NODE_OPTIONS=--disable-warning=ExperimentalWarning \
    DB_PATH=/data/engene-times.db \
    UPLOADS_DIR=/data/uploads \
    PORT=8787

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src

# Run as the unprivileged "node" user (uid 1000); /data must be writable by it.
USER node
EXPOSE 8787
HEALTHCHECK --interval=60s --timeout=5s \
  CMD wget -qO- http://127.0.0.1:8787/api/health || exit 1
CMD ["node", "src/index.ts"]
