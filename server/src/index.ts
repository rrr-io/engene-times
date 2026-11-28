/**
 * ENGENE TIMES API — entry point. Run with `node src/index.ts` (Node ≥ 22.18
 * runs TypeScript directly, no build step).
 */
import { serve } from '@hono/node-server';
import { createApp } from './app.ts';
import { config } from './config.ts';
import { openDb } from './db.ts';

const db = openDb(config.dbPath);
const app = createApp(db, config);

const server = serve({ fetch: app.fetch, port: config.port }, ({ port }) => {
  console.log(`ENGENE TIMES API listening on :${port} (db: ${config.dbPath})`);
});

// Close cleanly when Docker stops the container.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close();
    db.close();
    process.exit(0);
  });
}
