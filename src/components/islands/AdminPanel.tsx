/**
 * AdminPanel — the editors' inbox at /admin.
 *
 * - Login with an editor account (created on the server, see docs/API.md).
 * - One tab per kind of submission (Letters, Pitches, …), read from the API,
 *   with the number waiting for review.
 * - Filter by status; approve, reject or put back to "pending"; add an
 *   internal note; delete spam.
 * - Attachments: images show as thumbnails (click to open full size), PDFs
 *   and videos open in a new tab; links (e.g. Google Drive) are clickable.
 * - Approved letters appear on the issue's wall for everyone within a minute.
 * - "Stats": anonymous reading counters (AdminStats.tsx).
 *
 * Everything it shows comes from the API and is rendered as text by React,
 * so reader input can never inject markup.
 */
import { useCallback, useEffect, useState, type SyntheticEvent } from 'react';
import { API_BASE } from '../../lib/api';
import AdminStats, { type Catalog } from './AdminStats';
import './admin.css';

type Status = 'pending' | 'approved' | 'rejected';

interface Field {
  name: string;
  label: string;
  type: 'text' | 'choice' | 'consent' | 'url';
  multiline?: boolean;
}
interface Attachment {
  id: number;
  filename: string;
  mime: string;
  size: number;
}
interface Kind {
  name: string;
  label: string;
  help: string;
  titleField: string;
  fields: Field[];
  counts: Record<Status, number>;
}
interface Submission {
  id: number;
  kind: string;
  issue: string | null;
  status: Status;
  payload: Record<string, string | boolean>;
  source: string | null;
  note: string | null;
  created_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  attachments: Attachment[];
}

const STATUS_LABEL: Record<Status, string> = {
  pending: 'Waiting',
  approved: 'Approved',
  rejected: 'Rejected',
};

/** Call the admin API. 401 means the session ended. */
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'same-origin',
    ...init,
    headers: init?.body ? { 'content-type': 'application/json' } : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    const err = new Error(data.error ?? `Error ${res.status}`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data;
}

const fileUrl = (id: number) => `${API_BASE}/admin/attachments/${id}`;
const fileSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/** Files sent with a submission: thumbnails for images, links for the rest. */
function Attachments({ files }: { files: Attachment[] }) {
  if (!files.length) return null;
  return (
    <div className="ad-files">
      <dt>Attachments ({files.length})</dt>
      <ul>
        {files.map((f) => (
          <li key={f.id}>
            <a href={fileUrl(f.id)} target="_blank" rel="noopener noreferrer">
              {f.mime.startsWith('image/') ? (
                <img src={fileUrl(f.id)} alt="" loading="lazy" />
              ) : (
                <span className="ad-filetype">
                  {f.mime === 'application/pdf' ? 'PDF' : 'Video'}
                </span>
              )}
              <span className="ad-filename">
                {f.filename}
                <small>{fileSize(f.size)}</small>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

function Login({ onLogin }: { onLogin: (u: string) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const me = await api<{ username: string }>('/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      onLogin(me.username);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card ad-login" onSubmit={submit}>
      <h2 className="display">Editors only</h2>
      <label>
        Username
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          required
        />
      </label>
      <label>
        Password
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
      </label>
      <button className="btn red" type="submit" disabled={busy}>
        {busy ? 'Logging in…' : 'Log in'}
      </button>
      <p className="formnote" role="alert">
        {error}
      </p>
    </form>
  );
}

function Card({
  item,
  kind,
  onChange,
  onDelete,
}: {
  item: Submission;
  kind: Kind;
  onChange: (id: number, patch: { status?: Status; note?: string }) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [note, setNote] = useState(item.note ?? '');
  const title = String(item.payload[kind.titleField] ?? `#${item.id}`);
  const isPreview = item.source?.startsWith('preview.');

  return (
    <article className={`ad-card st-${item.status}`}>
      <header>
        <h3 className="serif">{title}</h3>
        <span className={`ad-status st-${item.status}`}>{STATUS_LABEL[item.status]}</span>
      </header>
      <p className="ad-meta">
        #{item.id} · {when(item.created_at)}
        {item.issue && <> · Issue {item.issue}</>}
        {isPreview && <span className="ad-preview">sent from a preview</span>}
      </p>

      <dl>
        {kind.fields
          .filter((f) => f.name !== kind.titleField)
          .map((f) => (
            <div key={f.name} className={f.multiline ? 'long' : undefined}>
              <dt>{f.label}</dt>
              <dd>
                {f.type === 'consent' ? (
                  item.payload[f.name] ? (
                    'Yes'
                  ) : (
                    'No'
                  )
                ) : f.type === 'url' && typeof item.payload[f.name] === 'string' ? (
                  <a
                    href={String(item.payload[f.name])}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                  >
                    {String(item.payload[f.name])}
                  </a>
                ) : (
                  String(item.payload[f.name] ?? '—')
                )}
              </dd>
            </div>
          ))}
        <Attachments files={item.attachments ?? []} />
      </dl>

      <label className="ad-note">
        Note for the editors
        <textarea
          rows={2}
          maxLength={2000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => note !== (item.note ?? '') && onChange(item.id, { note })}
          placeholder="Only editors see this"
        />
      </label>

      <div className="ad-actions">
        {item.status !== 'approved' && (
          <button className="btn red" onClick={() => onChange(item.id, { status: 'approved' })}>
            Approve
          </button>
        )}
        {item.status !== 'rejected' && (
          <button className="btn" onClick={() => onChange(item.id, { status: 'rejected' })}>
            Reject
          </button>
        )}
        {item.status !== 'pending' && (
          <button className="btn" onClick={() => onChange(item.id, { status: 'pending' })}>
            Back to waiting
          </button>
        )}
        <button
          className="btn ad-delete"
          onClick={() => {
            if (confirm(`Delete "${title}" for good? This cannot be undone.`)) onDelete(item.id);
          }}
        >
          Delete
        </button>
      </div>
      {item.reviewed_by && item.reviewed_at && (
        <p className="ad-meta">
          {STATUS_LABEL[item.status]} by {item.reviewed_by} · {when(item.reviewed_at)}
        </p>
      )}
    </article>
  );
}

const getJson = <T,>(path: string) => api<T>(path);

export default function AdminPanel({ catalog }: { catalog: Catalog }) {
  const [user, setUser] = useState<string | null | undefined>(undefined); // undefined = checking
  const [view, setView] = useState<'inbox' | 'stats'>('inbox');
  const [kinds, setKinds] = useState<Kind[]>([]);
  const [kind, setKind] = useState('letter');
  const [status, setStatus] = useState<Status | ''>('pending');
  const [items, setItems] = useState<Submission[]>([]);
  const [error, setError] = useState('');

  const handle = useCallback((err: unknown) => {
    if ((err as { status?: number }).status === 401) setUser(null);
    else setError((err as Error).message);
  }, []);

  // Already logged in? (the session cookie is HttpOnly, so ask the API)
  useEffect(() => {
    api<{ username: string }>('/admin/me')
      .then((me) => setUser(me.username))
      .catch((err) => (err.status === 401 ? setUser(null) : handle(err)));
  }, [handle]);

  const load = useCallback(async () => {
    setError('');
    try {
      const [k, s] = await Promise.all([
        api<{ kinds: Kind[] }>('/admin/kinds'),
        api<{ submissions: Submission[] }>(
          `/admin/submissions?kind=${encodeURIComponent(kind)}&status=${status}`,
        ),
      ]);
      setKinds(k.kinds);
      setItems(s.submissions);
    } catch (err) {
      handle(err);
    }
  }, [kind, status, handle]);

  useEffect(() => {
    if (user && view === 'inbox') load();
  }, [user, view, load]);

  const change = async (id: number, patch: { status?: Status; note?: string }) => {
    try {
      await api(`/admin/submissions/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      await load();
    } catch (err) {
      handle(err);
    }
  };
  const remove = async (id: number) => {
    try {
      await api(`/admin/submissions/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      handle(err);
    }
  };
  const logout = async () => {
    await api('/admin/logout', { method: 'POST', body: '{}' }).catch(() => {});
    setUser(null);
  };

  if (user === undefined) return <p className="lede">Loading…</p>;
  if (user === null) return <Login onLogin={setUser} />;

  const current = kinds.find((k) => k.name === kind);

  return (
    <div className="ad">
      <div className="ad-bar">
        <p>
          Logged in as <b>{user}</b>
        </p>
        <div className="ad-views" role="tablist" aria-label="Section">
          <button
            role="tab"
            aria-selected={view === 'inbox'}
            className={view === 'inbox' ? 'on' : undefined}
            onClick={() => setView('inbox')}
          >
            Inbox
          </button>
          <button
            role="tab"
            aria-selected={view === 'stats'}
            className={view === 'stats' ? 'on' : undefined}
            onClick={() => setView('stats')}
          >
            Stats
          </button>
        </div>
        {view === 'inbox' && (
          <button className="btn" onClick={load}>
            Refresh
          </button>
        )}
        <button className="btn" onClick={logout}>
          Log out
        </button>
      </div>

      {view === 'stats' && (
        <>
          <p className="formnote" role="alert">
            {error}
          </p>
          <AdminStats catalog={catalog} api={getJson} onError={handle} />
        </>
      )}
      {view === 'inbox' && (
        <>
          <div className="ad-tabs" role="tablist" aria-label="Kind of submission">
            {kinds.map((k) => (
              <button
                key={k.name}
                role="tab"
                aria-selected={k.name === kind}
                className={k.name === kind ? 'on' : undefined}
                onClick={() => setKind(k.name)}
              >
                {k.label}
                {k.counts.pending > 0 && <span className="ad-badge">{k.counts.pending}</span>}
              </button>
            ))}
          </div>
          {current && <p className="ad-help">{current.help}</p>}

          <div className="ad-filter" role="radiogroup" aria-label="Status">
            {(['pending', 'approved', 'rejected', ''] as const).map((s) => (
              <label key={s || 'all'} className={status === s ? 'on' : undefined}>
                <input
                  type="radio"
                  name="status"
                  checked={status === s}
                  onChange={() => setStatus(s)}
                />
                {s ? STATUS_LABEL[s] : 'All'}
                {s && current ? ` (${current.counts[s]})` : ''}
              </label>
            ))}
          </div>

          <p className="formnote" role="alert">
            {error}
          </p>

          {current && items.length === 0 && <p className="lede">Nothing here.</p>}
          <div className="ad-list">
            {current &&
              items.map((item) => (
                <Card
                  key={`${item.id}-${item.note ?? ''}`}
                  item={item}
                  kind={current}
                  onChange={change}
                  onDelete={remove}
                />
              ))}
          </div>
        </>
      )}
    </div>
  );
}
