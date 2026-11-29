/**
 * HTTP routes. Caddy forwards https://engenetimes.com/api/* (and the same path
 * on the preview domain) to this app.
 *
 * Public
 *   GET    /api/health
 *   GET    /api/letters?issue=<slug>          approved letters for the wall
 *   POST   /api/submissions/:kind             a reader sends a letter, a pitch…
 *                                              JSON, or multipart/form-data when
 *                                              files are attached ("files" field)
 *
 * Admin (needs the session cookie from /api/admin/login)
 *   POST   /api/admin/login                   { username, password }
 *   POST   /api/admin/logout
 *   GET    /api/admin/me
 *   GET    /api/admin/kinds                   forms, fields and pending counts
 *   GET    /api/admin/submissions?kind=&status=&issue=
 *   PATCH  /api/admin/submissions/:id         { status?, note? }
 *   DELETE /api/admin/submissions/:id         also deletes its attachments
 *   GET    /api/admin/attachments/:id         view / download an attachment
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getConnInfo } from '@hono/node-server/conninfo';
import { Hono, type Context, type Next } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { secureHeaders } from 'hono/secure-headers';
import { checkLogin, createSession, deleteSession, type Editor, sessionEditor } from './auth.ts';
import type { config as Config } from './config.ts';
import { type Db, now } from './db.ts';
import { ACCEPTED_LABEL, cleanName, type FileType, removeFile, saveFile, sniff } from './files.ts';
import { KINDS, validate } from './kinds.ts';
import { rateLimiter } from './rate-limit.ts';

const COOKIE = 'et_session';
const STATUSES = ['pending', 'approved', 'rejected'] as const;
/** Stop accepting a kind when this many submissions wait for review (spam flood guard). */
const MAX_PENDING = 5000;

type Env = { Variables: { editor: Editor } };

interface Attachment {
  id: number;
  filename: string;
  mime: string;
  size: number;
}

interface Row {
  id: number;
  kind: string;
  issue: string | null;
  status: string;
  payload: string;
  source: string | null;
  note: string | null;
  created_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
}

export function createApp(db: Db, config: typeof Config) {
  const app = new Hono<Env>().basePath('/api');
  const submitLimit = rateLimiter(5, 10 * 60_000); // 5 per kind per visitor per 10 min
  const loginLimit = rateLimiter(8, 15 * 60_000); // 8 attempts per visitor per 15 min

  const clientIp = (c: Context) => {
    const forwarded = c.req.header('x-forwarded-for')?.split(',')[0]?.trim();
    if (config.trustProxy && forwarded) return forwarded;
    try {
      return getConnInfo(c).remote.address ?? 'unknown';
    } catch {
      return 'unknown';
    }
  };
  const ipHash = (c: Context) =>
    createHash('sha256')
      .update(`${config.ipSalt}:${clientIp(c)}`)
      .digest('hex')
      .slice(0, 32);

  // Requests that change data must come from our own sites (blocks other
  // sites from posting on a logged-in editor's behalf) and be JSON.
  const sameSite = async (c: Context, next: Next) => {
    if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
      const origin = c.req.header('origin');
      if (!origin || !config.allowedOrigins.includes(origin))
        return c.json({ error: 'Requests from this site are not allowed.' }, 403);
      const type = c.req.header('content-type') ?? '';
      const multipartOk =
        c.req.path.startsWith('/api/submissions/') && type.startsWith('multipart/form-data');
      if (c.req.method !== 'DELETE' && !type.includes('application/json') && !multipartOk)
        return c.json({ error: 'Send JSON.' }, 415);
    }
    await next();
  };

  const requireEditor = async (c: Context<Env>, next: Next) => {
    const editor = sessionEditor(db, getCookie(c, COOKIE));
    if (!editor) return c.json({ error: 'Please log in.' }, 401);
    c.set('editor', editor);
    await next();
  };

  const attachmentsOf = db.prepare(
    'SELECT id, filename, mime, size FROM attachments WHERE submission_id = ? ORDER BY id',
  );
  const withAttachments = ({ payload, ...r }: Row) => ({
    ...r,
    payload: JSON.parse(payload),
    attachments: attachmentsOf.all(r.id) as unknown as Attachment[],
  });

  const readJson = async (c: Context): Promise<Record<string, unknown> | null> => {
    try {
      const body = await c.req.json();
      return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
    } catch {
      return null;
    }
  };

  app.use('*', secureHeaders());
  // Small bodies everywhere, except submissions, which may carry attachments.
  const tooLarge = (c: Context) =>
    c.json({ error: 'Too large. Attach fewer or smaller files, or share a link instead.' }, 413);
  const smallBody = bodyLimit({ maxSize: 16 * 1024, onError: tooLarge });
  const uploadBody = bodyLimit({ maxSize: 45 * 1024 * 1024, onError: tooLarge });
  app.use('*', (c, next) =>
    c.req.path.startsWith('/api/submissions/') ? uploadBody(c, next) : smallBody(c, next),
  );
  app.use('*', sameSite);
  app.use('*', async (c, next) => {
    await next();
    if (!c.res.headers.has('cache-control')) c.header('Cache-Control', 'no-store');
  });

  // ---------------------------------------------------------------- public

  app.get('/health', (c) => c.json({ ok: true }));

  app.get('/letters', (c) => {
    const issue = c.req.query('issue') ?? null;
    const rows = db
      .prepare(
        `SELECT id, payload, reviewed_at FROM submissions
         WHERE kind = 'letter' AND status = 'approved' AND (? IS NULL OR issue = ?)
         ORDER BY reviewed_at DESC LIMIT 500`,
      )
      .all(issue, issue) as { id: number; payload: string }[];
    const letters = rows.map((r) => {
      const p = JSON.parse(r.payload) as { from: string; text: string; paper?: string };
      return { id: r.id, from: p.from, text: p.text, paper: p.paper ?? 'postcard' };
    });
    c.header('Cache-Control', 'public, max-age=60');
    return c.json({ letters });
  });

  app.post('/submissions/:kind', async (c) => {
    const kindName = c.req.param('kind');
    const kind = KINDS[kindName];
    if (!kind) return c.json({ error: 'Unknown form.' }, 404);

    // JSON, or multipart/form-data when the reader attached files.
    let body: Record<string, unknown> | null;
    let files: File[] = [];
    if ((c.req.header('content-type') ?? '').startsWith('multipart/form-data')) {
      try {
        const form = await c.req.parseBody({ all: true });
        const raw = form.files;
        files = (Array.isArray(raw) ? raw : raw ? [raw] : []).filter(
          (f): f is File => f instanceof File && f.size > 0,
        );
        body = Object.fromEntries(
          Object.entries(form).filter(([k, v]) => k !== 'files' && typeof v === 'string'),
        );
      } catch {
        body = null;
      }
    } else {
      body = await readJson(c);
    }
    if (!body) return c.json({ error: 'The form could not be read. Try again.' }, 400);

    // Honeypot: a hidden "website" field people never see. Bots fill it in;
    // pretend it worked and drop it.
    if (typeof body.website === 'string' && body.website !== '')
      return c.json({ ok: true, id: 0 }, 201);

    const hash = ipHash(c);
    if (!submitLimit.hit(`${kindName}:${hash}`))
      return c.json(
        { error: 'Too many messages in a short time. Try again in a few minutes.' },
        429,
      );

    const result = validate(kind, body);
    if (!result.ok) return c.json({ error: result.error }, 400);

    // Check attachments: allowed for this form, how many, how big, which type.
    const accepted: { file: File; type: FileType; bytes: Uint8Array }[] = [];
    if (files.length) {
      const rules = kind.attachments;
      if (!rules) return c.json({ error: 'This form does not take attachments.' }, 400);
      if (files.length > rules.maxFiles)
        return c.json({ error: `Attach at most ${rules.maxFiles} files.` }, 400);
      const total = files.reduce((n, f) => n + f.size, 0);
      if (total > rules.maxTotalMb * 1024 * 1024)
        return c.json(
          { error: `Attachments can be at most ${rules.maxTotalMb} MB in total.` },
          400,
        );
      const { used } = db
        .prepare('SELECT COALESCE(SUM(size), 0) AS used FROM attachments')
        .get() as { used: number };
      if (used + total > config.uploadsMaxTotalMb * 1024 * 1024)
        return c.json({ error: 'We cannot take files right now. Share a link instead.' }, 503);
      for (const file of files) {
        const name = cleanName(file.name);
        if (file.size > rules.maxFileMb * 1024 * 1024)
          return c.json({ error: `"${name}" is larger than ${rules.maxFileMb} MB.` }, 400);
        const bytes = new Uint8Array(await file.arrayBuffer());
        const type = sniff(bytes);
        if (!type)
          return c.json(
            { error: `"${name}" is not a file type we accept (${ACCEPTED_LABEL}).` },
            400,
          );
        accepted.push({ file, type, bytes });
      }
    }

    const { n } = db
      .prepare(`SELECT COUNT(*) AS n FROM submissions WHERE kind = ? AND status = 'pending'`)
      .get(kindName) as { n: number };
    if (n >= MAX_PENDING) return c.json({ error: 'The inbox is full. Try again later.' }, 503);

    // Files first, then one transaction for the rows; on failure remove the files.
    const stored = accepted.map((a) => saveFile(config.uploadsDir, a.type, a.bytes));
    const origin = c.req.header('origin');
    try {
      db.exec('BEGIN');
      const info = db
        .prepare(
          `INSERT INTO submissions (kind, issue, payload, source, ip_hash, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(
          kindName,
          result.issue,
          JSON.stringify(result.payload),
          origin ? new URL(origin).host : null,
          hash,
          now(),
        );
      const id = Number(info.lastInsertRowid);
      const addFile = db.prepare(
        `INSERT INTO attachments (submission_id, filename, mime, size, stored_name, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      );
      accepted.forEach((a, i) =>
        addFile.run(id, cleanName(a.file.name), a.type.mime, a.bytes.length, stored[i]!, now()),
      );
      db.exec('COMMIT');
      return c.json({ ok: true, id, files: accepted.length }, 201);
    } catch (err) {
      db.exec('ROLLBACK');
      stored.forEach((name) => removeFile(config.uploadsDir, name));
      throw err;
    }
  });

  // ----------------------------------------------------------------- admin

  app.post('/admin/login', async (c) => {
    if (!loginLimit.hit(ipHash(c)))
      return c.json({ error: 'Too many attempts. Wait 15 minutes and try again.' }, 429);
    const body = await readJson(c);
    const username = typeof body?.username === 'string' ? body.username.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const editor = username && password ? checkLogin(db, username, password) : null;
    if (!editor) return c.json({ error: 'Wrong username or password.' }, 401);
    const token = createSession(db, editor.id, config.sessionDays);
    setCookie(c, COOKIE, token, {
      httpOnly: true,
      secure: config.cookieSecure,
      sameSite: 'Strict',
      path: '/api',
      maxAge: config.sessionDays * 86_400,
    });
    return c.json({ username: editor.username });
  });

  app.post('/admin/logout', (c) => {
    deleteSession(db, getCookie(c, COOKIE));
    deleteCookie(c, COOKIE, { path: '/api' });
    return c.json({ ok: true });
  });

  app.use('/admin/*', async (c, next) => {
    if (c.req.path === '/api/admin/login' || c.req.path === '/api/admin/logout') return next();
    return requireEditor(c, next);
  });

  app.get('/admin/me', (c) => c.json({ username: c.get('editor').username }));

  app.get('/admin/kinds', (c) => {
    const counts = db
      .prepare(`SELECT kind, status, COUNT(*) AS n FROM submissions GROUP BY kind, status`)
      .all() as { kind: string; status: string; n: number }[];
    const kinds = Object.entries(KINDS).map(([name, k]) => ({
      name,
      ...k,
      counts: Object.fromEntries(
        STATUSES.map((s) => [s, counts.find((r) => r.kind === name && r.status === s)?.n ?? 0]),
      ),
    }));
    return c.json({ kinds });
  });

  app.get('/admin/submissions', (c) => {
    const kind = c.req.query('kind') ?? '';
    const status = c.req.query('status') ?? '';
    const issue = c.req.query('issue') ?? '';
    const rows = db
      .prepare(
        `SELECT id, kind, issue, status, payload, source, note, created_at, reviewed_at, reviewed_by
         FROM submissions
         WHERE (? = '' OR kind = ?) AND (? = '' OR status = ?) AND (? = '' OR issue = ?)
         ORDER BY created_at DESC LIMIT 500`,
      )
      .all(kind, kind, status, status, issue, issue) as unknown as Row[];
    return c.json({ submissions: rows.map(withAttachments) });
  });

  app.patch('/admin/submissions/:id', async (c) => {
    const id = Number(c.req.param('id'));
    const body = await readJson(c);
    if (!Number.isInteger(id) || !body) return c.json({ error: 'Bad request.' }, 400);
    const editor = c.get('editor').username;

    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status as (typeof STATUSES)[number]))
        return c.json({ error: 'Unknown status.' }, 400);
      const pending = body.status === 'pending';
      db.prepare(
        `UPDATE submissions SET status = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?`,
      ).run(body.status as string, pending ? null : now(), pending ? null : editor, id);
    }
    if (body.note !== undefined) {
      if (typeof body.note !== 'string' || body.note.length > 2000)
        return c.json({ error: 'The note can be at most 2000 characters.' }, 400);
      db.prepare('UPDATE submissions SET note = ? WHERE id = ?').run(body.note.trim() || null, id);
    }
    const row = db
      .prepare(
        `SELECT id, kind, issue, status, payload, source, note, created_at, reviewed_at, reviewed_by
         FROM submissions WHERE id = ?`,
      )
      .get(id) as Row | undefined;
    if (!row) return c.json({ error: 'Not found.' }, 404);
    return c.json(withAttachments(row));
  });

  app.delete('/admin/submissions/:id', (c) => {
    const id = Number(c.req.param('id'));
    const files = db
      .prepare('SELECT stored_name FROM attachments WHERE submission_id = ?')
      .all(id) as { stored_name: string }[];
    const info = db.prepare('DELETE FROM submissions WHERE id = ?').run(id);
    if (!info.changes) return c.json({ error: 'Not found.' }, 404);
    files.forEach((f) => removeFile(config.uploadsDir, f.stored_name));
    return c.json({ ok: true });
  });

  app.get('/admin/attachments/:id', (c) => {
    const row = db
      .prepare('SELECT filename, mime, stored_name FROM attachments WHERE id = ?')
      .get(Number(c.req.param('id'))) as
      { filename: string; mime: string; stored_name: string } | undefined;
    if (!row) return c.json({ error: 'Not found.' }, 404);
    let bytes: Buffer;
    try {
      bytes = readFileSync(join(config.uploadsDir, row.stored_name));
    } catch {
      return c.json({ error: 'The file is missing on the server.' }, 404);
    }
    // Shown in the browser (preview), never run: the type was checked on upload,
    // nosniff stops the browser guessing, and the CSP sandboxes the response.
    return c.body(new Uint8Array(bytes), 200, {
      'Content-Type': row.mime,
      'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(row.filename)}`,
      // (Chrome refuses to show PDFs in a sandboxed page, so PDFs skip `sandbox`.)
      'Content-Security-Policy': `default-src 'none'; img-src 'self'; media-src 'self'${
        row.mime === 'application/pdf' ? '' : '; sandbox'
      }`,
      'Cache-Control': 'private, max-age=3600',
    });
  });

  app.notFound((c) => c.json({ error: 'Not found.' }, 404));
  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: 'Something went wrong on our side.' }, 500);
  });

  return app;
}
