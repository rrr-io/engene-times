/**
 * Editor accounts and login sessions.
 *
 * - Passwords are hashed with scrypt (built into Node) and a random salt.
 * - A login creates a random session token sent as an HttpOnly cookie; the
 *   database keeps only its SHA-256 hash, so a leaked database cannot be used
 *   to log in.
 */
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { type Db, now } from './db.ts';

const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const MIN_PASSWORD = 12;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 32, SCRYPT);
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = scryptSync(password, Buffer.from(salt, 'base64'), expected.length, SCRYPT);
  return timingSafeEqual(actual, expected);
}

// Used when the username does not exist, so a wrong username takes as long as
// a wrong password and does not reveal which accounts exist.
const DUMMY_HASH = hashPassword(randomBytes(16).toString('hex'));

export interface Editor {
  id: number;
  username: string;
}

export function checkLogin(db: Db, username: string, password: string): Editor | null {
  const row = db
    .prepare('SELECT id, username, password_hash FROM editors WHERE username = ?')
    .get(username) as (Editor & { password_hash: string }) | undefined;
  const ok = verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
  return row && ok ? { id: row.id, username: row.username } : null;
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

export function createSession(db: Db, editorId: number, days: number): string {
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + days * 86_400_000).toISOString();
  db.prepare(
    'INSERT INTO sessions (token_hash, editor_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
  ).run(sha256(token), editorId, now(), expires);
  // Drop expired sessions now and then.
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now());
  return token;
}

export function sessionEditor(db: Db, token: string | undefined): Editor | null {
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT e.id, e.username FROM sessions s JOIN editors e ON e.id = s.editor_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .get(sha256(token), now()) as Editor | undefined;
  return row ?? null;
}

export function deleteSession(db: Db, token: string | undefined): void {
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
}

export function upsertEditor(db: Db, username: string, password: string): void {
  db.prepare(
    `INSERT INTO editors (username, password_hash, created_at) VALUES (?, ?, ?)
     ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash`,
  ).run(username, hashPassword(password), now());
  // A new password logs the editor out everywhere.
  db.prepare(
    'DELETE FROM sessions WHERE editor_id = (SELECT id FROM editors WHERE username = ?)',
  ).run(username);
}
