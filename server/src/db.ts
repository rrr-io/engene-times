/**
 * SQLite database (Node's built-in node:sqlite, no native modules to build).
 *
 * Tables
 *   editors      people who can log in to the admin panel
 *   sessions     logged-in browsers (only a hash of each token is stored)
 *   submissions  everything readers send: letters, pitches, future forms.
 *                One generic table; `kind` says which form it came from and
 *                `payload` holds the form fields as JSON.
 *   attachments  files sent with a submission (the files live in UPLOADS_DIR)
 *   stats        anonymous reading counters, one row per day / event / target
 *                (e.g. 2026-12-04 · unlock · sticker-familiar · 37). No reader
 *                ids, no IPs: see the events route in app.ts.
 *
 * Migrations run in order on start-up; PRAGMA user_version remembers which
 * ones are already applied. Never edit a migration that has shipped: add a
 * new one at the end.
 */
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const MIGRATIONS = [
  `CREATE TABLE editors (
     id            INTEGER PRIMARY KEY,
     username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
     password_hash TEXT NOT NULL,
     created_at    TEXT NOT NULL
   );
   CREATE TABLE sessions (
     token_hash TEXT PRIMARY KEY,
     editor_id  INTEGER NOT NULL REFERENCES editors(id) ON DELETE CASCADE,
     created_at TEXT NOT NULL,
     expires_at TEXT NOT NULL
   );
   CREATE TABLE submissions (
     id          INTEGER PRIMARY KEY,
     kind        TEXT NOT NULL,
     issue       TEXT,
     status      TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'approved', 'rejected')),
     payload     TEXT NOT NULL,
     source      TEXT,
     ip_hash     TEXT,
     note        TEXT,
     created_at  TEXT NOT NULL,
     reviewed_at TEXT,
     reviewed_by TEXT
   );
   CREATE INDEX submissions_list ON submissions (kind, status, created_at);`,
  // 2: files attached to a submission (stored on disk, see files.ts).
  `CREATE TABLE attachments (
     id            INTEGER PRIMARY KEY,
     submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
     filename      TEXT NOT NULL,
     mime          TEXT NOT NULL,
     size          INTEGER NOT NULL,
     stored_name   TEXT NOT NULL UNIQUE,
     created_at    TEXT NOT NULL
   );
   CREATE INDEX attachments_submission ON attachments (submission_id);`,
  // 3: anonymous counters for the editors' stats page.
  `CREATE TABLE stats (
     day    TEXT NOT NULL,
     event  TEXT NOT NULL,
     target TEXT NOT NULL,
     n      INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (day, event, target)
   ) WITHOUT ROWID;`,
];

export type Db = DatabaseSync;

export function openDb(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
  const { user_version: done } = db.prepare('PRAGMA user_version').get() as {
    user_version: number;
  };
  for (let i = done; i < MIGRATIONS.length; i++) {
    db.exec('BEGIN');
    try {
      db.exec(MIGRATIONS[i]!);
      db.exec(`PRAGMA user_version = ${i + 1}`);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
  return db;
}

export const now = () => new Date().toISOString();
