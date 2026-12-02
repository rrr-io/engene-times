/**
 * AdminStats — the "Stats" view of the admin panel.
 *
 * Reads the anonymous counters from GET /api/admin/stats (see src/lib/stats.ts
 * for what the site counts) and shows them by period: how many readers opened
 * the issue and read each feature to its end, how many saw each ad and found
 * its easter egg, the Collection, and the Now hiring funnel. Every count is
 * "browsers", each counted once; visits to previews are not counted.
 */
import { useEffect, useState } from 'react';

export interface Catalog {
  issues: {
    id: string;
    title: string;
    features: { id: string; title: string }[];
    ads: { id: string; title: string; egg: string | null }[];
    inclusions: { id: string; title: string; kind: string; secret: boolean }[];
  }[];
}
interface Stats {
  since: string | null;
  counters: { event: string; target: string; n: number }[];
  submissions: Record<string, number>;
}

const PERIODS = [
  { days: 7, label: 'Last 7 days' },
  { days: 30, label: 'Last 30 days' },
  { days: 0, label: 'All time' },
] as const;

const fmt = (n: number) => n.toLocaleString('en-GB');
const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : null);
const day = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { dateStyle: 'medium' });

/** A share with a thin bar, e.g. "62%" of readers who finished a feature. */
function Share({ part, whole }: { part: number; whole: number }) {
  const p = pct(part, whole);
  if (p === null) return <span className="st-none">—</span>;
  return (
    <span className="st-share">
      <span className="st-track" aria-hidden="true">
        <span style={{ width: `${Math.min(100, p)}%` }} />
      </span>
      {p}%
    </span>
  );
}

export default function AdminStats({
  catalog,
  api,
  onError,
}: {
  catalog: Catalog;
  api: <T>(path: string) => Promise<T>;
  onError: (err: unknown) => void;
}) {
  const [days, setDays] = useState<number>(30);
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let live = true;
    setStats(null);
    api<Stats>(`/admin/stats?days=${days}`)
      .then((s) => live && setStats(s))
      .catch(onError);
    return () => {
      live = false;
    };
  }, [days, api, onError]);

  const n = (event: string, target: string) =>
    stats?.counters.find((r) => r.event === event && r.target === target)?.n ?? 0;
  const sum = (event: string, targets: string[]) => targets.reduce((t, x) => t + n(event, x), 0);

  return (
    <div className="st">
      <div className="ad-filter" role="radiogroup" aria-label="Period">
        {PERIODS.map((p) => (
          <label key={p.days} className={days === p.days ? 'on' : undefined}>
            <input
              type="radio"
              name="period"
              checked={days === p.days}
              onChange={() => setDays(p.days)}
            />
            {p.label}
          </label>
        ))}
      </div>
      <p className="ad-help">
        {stats?.since
          ? `From ${day(stats.since)}. Each number counts readers once (one browser, one count); previews are not counted.`
          : 'Each number counts readers once (one browser, one count); previews are not counted.'}
      </p>

      {!stats && <p className="lede">Loading…</p>}
      {stats &&
        catalog.issues.map((issue) => {
          const eggs = issue.ads.map((a) => a.egg).filter((e): e is string => !!e);
          const hire = issue.ads.find((a) => a.id === 'now-hiring')?.egg;
          return (
            <section key={issue.id} className="st-issue">
              <h2 className="display">{issue.title}</h2>

              <dl className="st-kpis">
                <div>
                  <dt>Opened the issue</dt>
                  <dd>{fmt(n('open', issue.id))}</dd>
                </div>
                <div>
                  <dt>Reached the last page</dt>
                  <dd>{fmt(n('finish', issue.id))}</dd>
                </div>
                <div>
                  <dt>Easter eggs found</dt>
                  <dd>{fmt(sum('unlock', eggs))}</dd>
                </div>
                <div>
                  <dt>Found all {eggs.length}</dt>
                  <dd>{fmt(n('all', 'ad-stickers'))}</dd>
                </div>
              </dl>

              <h3 className="st-title">Features</h3>
              <table className="st-table">
                <thead>
                  <tr>
                    <th scope="col">Feature</th>
                    <th scope="col">Reached</th>
                    <th scope="col">Finished</th>
                    <th scope="col">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {issue.features.map((f) => (
                    <tr key={f.id}>
                      <th scope="row">{f.title}</th>
                      <td>{fmt(n('start', f.id))}</td>
                      <td>{fmt(n('read', f.id))}</td>
                      <td>
                        <Share part={n('read', f.id)} whole={n('start', f.id)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h3 className="st-title">Ads and easter eggs</h3>
              <table className="st-table">
                <thead>
                  <tr>
                    <th scope="col">Ad</th>
                    <th scope="col">Seen</th>
                    <th scope="col">Found</th>
                    <th scope="col">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {issue.ads.map((a) => (
                    <tr key={a.id}>
                      <th scope="row">{a.title}</th>
                      <td>{fmt(n('ad', a.id))}</td>
                      <td>{a.egg ? fmt(n('unlock', a.egg)) : '—'}</td>
                      <td>
                        {a.egg ? (
                          <Share part={n('unlock', a.egg)} whole={n('ad', a.id)} />
                        ) : (
                          <span className="st-none">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {hire && (
                <>
                  <h3 className="st-title">Now hiring</h3>
                  <ol className="st-funnel">
                    <li>
                      <b>{fmt(n('unlock', hire))}</b> found HIRE NOW
                    </li>
                    <li>
                      <b>{fmt(n('click', 'hire-now-contribute'))}</b> opened Contribute from the ad
                    </li>
                    <li>
                      <b>{fmt(stats.submissions.pitch ?? 0)}</b> pitches sent in this period (from
                      any page)
                    </li>
                  </ol>
                </>
              )}

              <h3 className="st-title">Collection</h3>
              <p className="ad-help">
                Viewed in 3D counts the first successful 3D display per browser and card.
                Repeat views and 2D fallback displays are excluded. Periods show when that
                first display was recorded; tracking starts with this update.
              </p>
              <table className="st-table">
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col">Kind</th>
                    <th scope="col">Unlocked</th>
                    <th scope="col">Viewed in 3D</th>
                    <th scope="col">Saved</th>
                  </tr>
                </thead>
                <tbody>
                  {issue.inclusions.map((x) => (
                    <tr key={x.id}>
                      <th scope="row">
                        {x.title}
                        {x.secret && <span className="st-tag">secret</span>}
                      </th>
                      <td>{x.kind}</td>
                      <td>{fmt(n('unlock', x.id))}</td>
                      <td>{x.kind === 'Photocard' ? fmt(n('view3d', x.id)) : '—'}</td>
                      <td>{x.kind === 'Photocard' ? fmt(n('download', x.id)) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          );
        })}
    </div>
  );
}
