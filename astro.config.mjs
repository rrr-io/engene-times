// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';

/**
 * ENGENE TIMES — Astro configuration.
 *
 * Two environment variables let the same code build for production and for
 * branch previews (see docs/DEPLOY.md):
 *
 *   SITE_URL   Absolute origin the site is served from, e.g.
 *              https://engenetimes.com. Used for canonical URLs.
 *   BASE_PATH  Path prefix the site lives under. "/" in production,
 *              "/<branch-slug>/" for previews, so every asset and link
 *              resolves inside the preview folder.
 */
const site = process.env.SITE_URL || 'http://localhost:4321';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  // Pure static output: the server only needs to serve files (Caddy file_server).
  output: 'static',
  trailingSlash: 'ignore',
  build: {
    // /collection/index.html instead of /collection.html, so clean URLs work
    // with a plain file server.
    format: 'directory',
  },
  integrations: [mdx(), react()],
  vite: {
    // `npm run dev`: forward /api to a local API (cd server && npm run dev).
    server: { proxy: { '/api': 'http://localhost:8787' } },
  },
});
