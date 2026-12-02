/**
 * End-to-end tests of the API against an in-memory database: `npm test`.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.ts';
import { upsertEditor } from '../src/auth.ts';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { config } from '../src/config.ts';
import { openDb } from '../src/db.ts';

const ORIGIN = 'https://engenetimes.com';
const db = openDb(':memory:');
const uploadsDir = mkdtempSync(join(tmpdir(), 'et-uploads-'));
const app = createApp(db, { ...config, allowedOrigins: [ORIGIN], trustProxy: true, uploadsDir });
upsertEditor(db, 'rio', 'a-long-test-password');

let ip = 0;
function req(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  return app.request(path, {
    method,
    headers: {
      origin: ORIGIN,
      'content-type': 'application/json',
      'x-forwarded-for': `10.0.0.${++ip}`,
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

let cookie = '';

test('a reader sends a letter; it is not public until approved', async () => {
  const res = await req('POST', '/api/submissions/letter', {
    from: 'an ENGENE in Milan',
    text: 'Happy 6th anniversary!',
    issue: '01-ily-enhypen',
  });
  assert.equal(res.status, 201);
  const wall = await (await req('GET', '/api/letters?issue=01-ily-enhypen')).json();
  assert.equal(wall.letters.length, 0);
});

test('a letter keeps the paper the reader chose; an unknown paper is refused', async () => {
  const bad = await req('POST', '/api/submissions/letter', {
    from: 'x',
    text: 'y',
    paper: 'scroll',
  });
  assert.equal(bad.status, 400);
  const ok = await req('POST', '/api/submissions/letter', {
    from: 'x',
    text: 'y',
    paper: 'telegram',
  });
  assert.equal(ok.status, 201);
});

test('letters longer than 280 characters are refused', async () => {
  const res = await req('POST', '/api/submissions/letter', { from: 'x', text: 'a'.repeat(281) });
  assert.equal(res.status, 400);
});

test('other sites cannot post', async () => {
  const res = await req(
    'POST',
    '/api/submissions/letter',
    { from: 'x', text: 'y' },
    {
      origin: 'https://evil.example',
    },
  );
  assert.equal(res.status, 403);
});

test('the honeypot drops bot submissions silently', async () => {
  const before = db.prepare('SELECT COUNT(*) AS n FROM submissions').get() as { n: number };
  const res = await req('POST', '/api/submissions/letter', {
    from: 'bot',
    text: 'spam',
    website: 'x',
  });
  assert.equal(res.status, 201);
  const after = db.prepare('SELECT COUNT(*) AS n FROM submissions').get() as { n: number };
  assert.equal(after.n, before.n);
});

test('pitches need contact and consent', async () => {
  const base = { name: 'Rio', role: 'Developer', idea: 'An interactive timeline' };
  assert.equal((await req('POST', '/api/submissions/pitch', base)).status, 400);
  const ok = await req('POST', '/api/submissions/pitch', {
    ...base,
    contact: '@rrr.i.ooo',
    consent: true,
  });
  assert.equal(ok.status, 201);
});

test('rate limit: the sixth letter in ten minutes from one visitor is refused', async () => {
  const h = { 'x-forwarded-for': '10.9.9.9' };
  for (let i = 0; i < 5; i++)
    assert.equal(
      (await req('POST', '/api/submissions/letter', { from: 'a', text: `b${i}` }, h)).status,
      201,
    );
  assert.equal(
    (await req('POST', '/api/submissions/letter', { from: 'a', text: 'c' }, h)).status,
    429,
  );
});

test('admin needs a login', async () => {
  assert.equal((await req('GET', '/api/admin/submissions')).status, 401);
  assert.equal(
    (await req('POST', '/api/admin/login', { username: 'rio', password: 'wrong' })).status,
    401,
  );
  const res = await req('POST', '/api/admin/login', {
    username: 'rio',
    password: 'a-long-test-password',
  });
  assert.equal(res.status, 200);
  cookie = res.headers.get('set-cookie')!.split(';')[0]!;
  assert.match(res.headers.get('set-cookie')!, /HttpOnly/);
});

test('an editor approves a letter and it appears on the wall', async () => {
  const list = await (
    await req('GET', '/api/admin/submissions?kind=letter&status=pending', undefined, { cookie })
  ).json();
  const first = list.submissions.find(
    (s: { payload: { from: string } }) => s.payload.from === 'an ENGENE in Milan',
  );
  assert.ok(first);
  const res = await req(
    'PATCH',
    `/api/admin/submissions/${first.id}`,
    { status: 'approved', note: 'lovely' },
    { cookie },
  );
  assert.equal(res.status, 200);
  const updated = await res.json();
  assert.equal(updated.reviewed_by, 'rio');
  const wall = await (await req('GET', '/api/letters?issue=01-ily-enhypen')).json();
  assert.deepEqual(wall.letters, [
    { id: first.id, from: 'an ENGENE in Milan', text: 'Happy 6th anniversary!', paper: 'postcard' },
  ]);
});

test('kinds list counts pending submissions', async () => {
  const { kinds } = await (await req('GET', '/api/admin/kinds', undefined, { cookie })).json();
  const pitch = kinds.find((k: { name: string }) => k.name === 'pitch');
  assert.equal(pitch.counts.pending, 1);
});

test('logout ends the session', async () => {
  await req('POST', '/api/admin/logout', {}, { cookie });
  assert.equal((await req('GET', '/api/admin/me', undefined, { cookie })).status, 401);
});

// ------------------------------------------------------------ attachments

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);

function pitchForm(files: [Uint8Array<ArrayBuffer>, string][], extra: Record<string, string> = {}) {
  const form = new FormData();
  const fields = {
    name: 'Mia',
    contact: 'mia@example.com',
    role: 'Artist',
    idea: 'Fan art',
    consent: 'on',
    ...extra,
  };
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  for (const [bytes, name] of files) form.append('files', new File([bytes], name));
  return form;
}
function postForm(form: FormData, ipEnd: string) {
  return app.request('/api/submissions/pitch', {
    method: 'POST',
    headers: { origin: ORIGIN, 'x-forwarded-for': `10.1.0.${ipEnd}` },
    body: form,
  });
}

test('a pitch with a Drive link and an image is stored and editors can open the image', async () => {
  const res = await postForm(
    pitchForm([[PNG, 'sketch.png']], { link: 'https://drive.google.com/drive/folders/abc' }),
    '1',
  );
  assert.equal(res.status, 201);
  const login = await req('POST', '/api/admin/login', {
    username: 'rio',
    password: 'a-long-test-password',
  });
  const c = login.headers.get('set-cookie')!.split(';')[0]!;
  const list = await (
    await req('GET', '/api/admin/submissions?kind=pitch', undefined, { cookie: c })
  ).json();
  const mia = list.submissions.find((s: { payload: { name: string } }) => s.payload.name === 'Mia');
  assert.equal(mia.payload.link, 'https://drive.google.com/drive/folders/abc');
  assert.equal(mia.attachments.length, 1);
  assert.equal(mia.attachments[0].filename, 'sketch.png');
  const file = await req('GET', `/api/admin/attachments/${mia.attachments[0].id}`, undefined, {
    cookie: c,
  });
  assert.equal(file.status, 200);
  assert.equal(file.headers.get('content-type'), 'image/png');
  assert.equal((await req('GET', `/api/admin/attachments/${mia.attachments[0].id}`)).status, 401);
  // Deleting the pitch deletes the file too.
  assert.equal(
    (await req('DELETE', `/api/admin/submissions/${mia.id}`, undefined, { cookie: c })).status,
    200,
  );
  assert.equal(
    (await req('GET', `/api/admin/attachments/${mia.attachments[0].id}`, undefined, { cookie: c }))
      .status,
    404,
  );
});

test('files that are not images, PDF or video are refused, whatever their name', async () => {
  const fake = new TextEncoder().encode('<script>alert(1)</script>');
  const res = await postForm(pitchForm([[fake, 'innocent.png']]), '2');
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /not a file type/);
});

test('more than five files are refused', async () => {
  const res = await postForm(
    pitchForm(
      Array.from({ length: 6 }, (_, i) => [PNG, `${i}.png`] as [Uint8Array<ArrayBuffer>, string]),
    ),
    '3',
  );
  assert.equal(res.status, 400);
});

test('links must be https', async () => {
  const res = await postForm(pitchForm([], { link: 'javascript:alert(1)' }), '4');
  assert.equal(res.status, 400);
});

test('letters do not take attachments', async () => {
  const form = new FormData();
  form.append('from', 'a');
  form.append('text', 'b');
  form.append('files', new File([PNG], 'x.png'));
  const res = await app.request('/api/submissions/letter', {
    method: 'POST',
    headers: { origin: ORIGIN, 'x-forwarded-for': '10.1.0.5' },
    body: form,
  });
  assert.equal(res.status, 400);
});

test('attachments larger than the 16 KB JSON limit are accepted', async () => {
  const big = new Uint8Array(300 * 1024);
  big.set(PNG);
  const res = await postForm(pitchForm([[big, 'big.png']]), '6');
  assert.equal(res.status, 201);
});

test('reading counters are anonymous totals that only editors can read', async () => {
  const sent = await req('POST', '/api/events', {
    events: [
      { e: 'unlock', t: 'sticker-familiar' },
      { e: 'unlock', t: 'sticker-familiar' },
      { e: 'read', t: 'voice-of-engenes' },
      { e: 'view3d', t: 'pc-test' },
      { e: 'nope', t: 'x' },
      { e: 'ad', t: '<script>' },
    ],
  });
  assert.equal(sent.status, 204);
  // Visits to previews are never counted.
  await req(
    'POST',
    '/api/events',
    { events: [{ e: 'unlock', t: 'sticker-familiar' }] },
    { origin: 'https://preview.engenetimes.com' },
  );

  assert.equal((await req('GET', '/api/admin/stats')).status, 401);
  const login = await req('POST', '/api/admin/login', {
    username: 'rio',
    password: 'a-long-test-password',
  });
  const session = login.headers.get('set-cookie')!.split(';')[0]!;
  const stats = await (
    await req('GET', '/api/admin/stats?days=7', undefined, { cookie: session })
  ).json();
  const n = (e: string, t: string) =>
    stats.counters.find((r: { event: string; target: string }) => r.event === e && r.target === t)
      ?.n ?? 0;
  assert.equal(n('unlock', 'sticker-familiar'), 2);
  assert.equal(n('read', 'voice-of-engenes'), 1);
  assert.equal(n('view3d', 'pc-test'), 1);
  assert.equal(stats.counters.length, 3);
});
