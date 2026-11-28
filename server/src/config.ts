/**
 * Settings, read once from environment variables (see server/.env.example).
 */
import { randomBytes } from 'node:crypto';

function list(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export const config = {
  /** Port the API listens on inside the container. */
  port: Number(process.env.PORT ?? 8787),
  /** SQLite file. In Docker this lives on the mounted /data volume. */
  dbPath: process.env.DB_PATH ?? './data/engene-times.db',
  /** Folder for attachments (pitch samples). In Docker, on the /data volume too. */
  uploadsDir: process.env.UPLOADS_DIR ?? './data/uploads',
  /** Stop accepting attachments once they take this much space in total (MB). */
  uploadsMaxTotalMb: Number(process.env.UPLOADS_MAX_TOTAL_MB ?? 3000),
  /**
   * Sites allowed to send requests that change data (submissions, admin
   * actions). Requests whose Origin header is not in this list are refused.
   */
  allowedOrigins: list(
    process.env.ALLOWED_ORIGINS ?? 'https://engenetimes.com,https://preview.engenetimes.com',
  ),
  /** Session cookies are Secure (HTTPS only) unless this is "false" (local dev). */
  cookieSecure: process.env.COOKIE_SECURE !== 'false',
  /** How long an editor stays logged in. */
  sessionDays: Number(process.env.SESSION_DAYS ?? 14),
  /**
   * Behind Caddy the real visitor IP is in X-Forwarded-For. Only trust that
   * header when the API is reachable exclusively through the proxy.
   */
  trustProxy: process.env.TRUST_PROXY !== 'false',
  /**
   * Visitor IPs are never stored: only a salted hash, used to spot spam.
   * Set a fixed value in production so hashes stay comparable across restarts.
   */
  ipSalt: process.env.IP_HASH_SALT || randomBytes(16).toString('hex'),
};
