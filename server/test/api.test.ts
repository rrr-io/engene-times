/**
 * End-to-end tests of the API against an in-memory database: `npm test`.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.ts';
import { upsertEditor } from '../src/auth.ts';
import { config } from '../src/config.ts';
import { openDb } from '../src/db.ts';

const ORIGIN = 'https://engenetimes.com';
const db = openDb(':memory:');
const app = createApp(db, { ...config, allowedOrigins: [ORIGIN], trustProxy: true });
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
    { id: first.id, from: 'an ENGENE in Milan', text: 'Happy 6th anniversary!' },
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
