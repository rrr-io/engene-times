/**
 * Binder — React island for the Collection page.
 *
 * Shows every inclusion of an issue. Unlocked cards flip on tap (photocards
 * start face down, showing their back, like in a real binder); locked cards
 * link to the feature that hides them. Progress comes from localStorage via
 * scripts/store.ts and updates live if an unlock happens in another tab.
 */
import Icon from './Icon';
import { lazy, Suspense, useEffect, useState } from 'react';
import { skyStars, sparkPath } from '../../lib/photocard-art';
import type { Effect } from '../../scripts/card3d';
import { getUnlocked, KEY_FLIPPED, resetUnlocked, UNLOCK_EVENT } from '../../scripts/store';
import './binder.css';

// The 3D viewer (and three.js) load only when someone opens it.
const PhotocardViewer = lazy(() => import('./PhotocardViewer'));

export interface BinderItem {
  id: string;
  kind: string;
  label: string;
  /** Optional name printed on the back, separate from the collection title. */
  backLabel?: string;
  face: string;
  from: string;
  /** Link to the feature that hides this inclusion. */
  href: string;
  light?: boolean;
  /** Front photo (already base-path aware). */
  image?: string;
  /** Description of the front photo. */
  alt?: string;
  /** Sticker artwork (already base-path aware). */
  art?: string;
  /** Printed number, e.g. "03 / 06". */
  number?: string;
  back?: 'mama-2026';
  /** Locked with "coming soon": not a link yet. */
  comingSoon?: boolean;
  /** Easter egg: hidden until unlocked. */
  secret?: boolean;
  /** Photocards: finish in the 3D viewer. */
  effect?: Effect;
  embossBack?: boolean;
}

/** Back of the MAMA 2026 photocards: crimson, gold, text only (no third-party logos). */
/** A quiet starry sky (same stars as the 3D viewer, from lib/photocard-art). */
function Stars({ seed }: { seed: string }) {
  const { dots, spark } = skyStars(seed);
  return (
    <svg
      className="mm-sky"
      viewBox="0 0 100 155"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#f2eee6" opacity={d.o} />
      ))}
      <path className="mm-spark" d={sparkPath(spark.x, spark.y)} fill="#f2eee6" />
    </svg>
  );
}

function MamaBack({ item }: { item: BinderItem }) {
  return (
    <span className="bd-b mama">
      <Stars seed={item.id} />
      {/* Everything centred: number at the top, the award in the middle,
          member and issue at the bottom. */}
      {item.number && <small className="mm-num">{item.number}</small>}
      <span className="mm-award">
        <small className="mm-faint">Daesang</small>
        <strong className="mm-title">
          Fans’ Choice
          <br />
          of the Year
        </strong>
        <span className="mm-rule" aria-hidden="true" />
        <small>with Visa</small>
        <small className="mm-faint">2026 MAMA Awards</small>
      </span>
      <span className="mm-bot">
        <strong>{item.backLabel ?? item.label}</strong>
        <small className="mm-faint">
          Engene Times · Issue 01
          <br />
          6th Anniversary Issue
        </small>
      </span>
    </span>
  );
}

interface Props {
  items: BinderItem[];
  issueTitle: string;
  issueNumber?: string | number;
}

export default function Binder({ items: all, issueTitle, issueNumber }: Props) {
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const [flipped, setFlipped] = useState<Set<string>>(new Set());
  const [armed, setArmed] = useState(false);
  const [copyLabel, setCopyLabel] = useState('Copy my collection');
  const [viewing, setViewing] = useState<number | null>(null);
  // Until the reader flips a card once, cards show a "Flip" badge and the
  // first one gives a small turn, so it is clear they have a back.
  const [learned, setLearned] = useState(true);
  useEffect(() => {
    try {
      setLearned(localStorage.getItem(KEY_FLIPPED) === '1');
    } catch {
      setLearned(false);
    }
  }, []);

  useEffect(() => {
    const sync = () => {
      setUnlocked(getUnlocked());
      setReady(true);
    };
    sync();
    window.addEventListener(UNLOCK_EVENT, sync);
    window.addEventListener('storage', sync); // other tabs
    return () => {
      window.removeEventListener(UNLOCK_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Easter-egg stickers only appear (and count) once they have been found.
  const items = all.filter((i) => !i.secret || unlocked.has(i.id));
  const count = items.filter((i) => unlocked.has(i.id)).length;
  const mark = `© ENGENE TIMES · Issue ${String(issueNumber ?? '').padStart(2, '0')}`;
  const groups = [
    { key: 'photocards', title: 'Photocards', items: items.filter((i) => i.kind === 'Photocard') },
    { key: 'stickers', title: 'Stickers', items: items.filter((i) => i.kind !== 'Photocard') },
  ].filter((g) => g.items.length > 0);
  // Unlocked photocards, in binder order: what the viewer shows.
  const viewable = items
    .filter((i) => unlocked.has(i.id) && i.image && i.kind === 'Photocard')
    .map((i) => ({
      id: i.id,
      label: i.label,
      backLabel: i.backLabel,
      number: i.number ?? '',
      image: i.image!,
      effect: i.effect ?? ('none' as const),
      embossBack: i.embossBack,
    }));
  const openViewer = (id?: string) => {
    const i = id ? viewable.findIndex((v) => v.id === id) : 0;
    setViewing(Math.max(0, i));
  };

  const flip = (id: string) => {
    if (!learned) {
      setLearned(true);
      try {
        localStorage.setItem(KEY_FLIPPED, '1');
      } catch {
        /* private mode: the hint just shows again next time */
      }
    }
    setFlippedId(id);
  };
  const setFlippedId = (id: string) =>
    setFlipped((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  // Downloads are not always allowed (e.g. inside embedded previews), so we
  // share a short text instead of an image for now.
  const copy = async () => {
    const text = `I unlocked ${count} of ${items.length} inclusions in ENGENE TIMES: ${issueTitle}.`;
    try {
      await navigator.clipboard.writeText(text);
      setCopyLabel('Copied');
    } catch {
      setCopyLabel('Copy not allowed here');
    }
    setTimeout(() => setCopyLabel('Copy my collection'), 2200);
  };

  // Two taps to reset, so nobody loses their binder by accident.
  const reset = () => {
    if (!armed) {
      setArmed(true);
      setTimeout(() => setArmed(false), 3000);
      return;
    }
    resetUnlocked();
    setFlipped(new Set());
    setArmed(false);
  };

  return (
    <>
      <div className="bd-head">
        <p className="lede" aria-live="polite" aria-busy={!ready}>
          {ready ? `${count} of ${items.length} unlocked` : 'Loading progress…'}
        </p>
        <div className="acts">
          {viewable.length > 0 && (
            <button className="btn red" type="button" onClick={() => openViewer()}>
              View photocards in 3D
            </button>
          )}
          <button className="btn solid" type="button" onClick={copy} disabled={!ready}>
            {copyLabel}
          </button>
          <button className="btn" type="button" onClick={reset} disabled={!ready}>
            {armed ? 'Tap again to reset' : 'Reset progress'}
          </button>
        </div>
      </div>

      <p className="bd-hint" aria-hidden={learned}>
        <Icon name="turn" /> Tap a card to turn it over
      </p>

      {/* Photocards and stickers in two separate sheets of the binder. */}
      {groups.map((g) => (
        <section key={g.title} className="bd-group" aria-labelledby={`bd-${g.key}`}>
          <h2 id={`bd-${g.key}`} className="bd-group-head">
            <span className="serif">{g.title}</span>
            <small>
              {ready ? g.items.filter((i) => unlocked.has(i.id)).length : '—'} / {g.items.length}
            </small>
          </h2>
          <div className={`bd-grid${g.key === 'stickers' ? ' stickers' : learned ? '' : ' teach'}`}>
            {g.items.map((it) =>
              !ready ? (
                <span key={it.id} className="bd-card locked" aria-busy="true">
                  <span>{it.kind}</span>
                  <strong>{it.label}</strong>
                  <span>Loading progress…</span>
                </span>
              ) : unlocked.has(it.id) && !it.image ? (
                // Stickers have no back: shown as they are, caption below.
                <figure key={it.id} className="bd-sticker">
                  {it.art ? (
                    <img src={it.art} alt={it.label} loading="lazy" />
                  ) : (
                    <span className="bd-face">{it.face}</span>
                  )}
                  <span className="bd-mark">{mark}</span>
                  <figcaption>
                    <strong>{it.label}</strong>
                    <small>{it.kind} · Engene Times</small>
                  </figcaption>
                </figure>
              ) : unlocked.has(it.id) ? (
                <div key={it.id} className="bd-slot">
                  <button
                    type="button"
                    className={`bd-card${it.light ? ' light' : ''}${
                      // Photocards show their back until tapped; other cards their front.
                      (it.image ? !flipped.has(it.id) : flipped.has(it.id)) ? ' flip' : ''
                    }`}
                    aria-label={`${it.label} ${it.kind}, tap to flip`}
                    onClick={() => flip(it.id)}
                  >
                    <span className="bd-flipbadge" aria-hidden="true">
                      <Icon name="turn" /> Flip
                    </span>
                    <span className="bd-in">
                      {it.image ? (
                        <span className="bd-f photo">
                          <img
                            src={it.image}
                            alt={it.alt ?? `${it.label} holding the 2026 MAMA trophies`}
                            loading="lazy"
                          />
                        </span>
                      ) : (
                        <span className="bd-f">
                          <small>{it.kind}</small>
                          {it.art ? (
                            <img className="bd-art" src={it.art} alt={it.label} loading="lazy" />
                          ) : (
                            <span className="bd-face">{it.face}</span>
                          )}
                          <span>
                            <strong>{it.label}</strong>
                            <br />
                            <small>Engene Times</small>
                          </span>
                        </span>
                      )}
                      {it.back === 'mama-2026' ? (
                        <MamaBack item={it} />
                      ) : (
                        <span className="bd-b">
                          <span className="bd-mast">ET</span>
                          <small>
                            ILY, ENHYPEN.
                            <br />
                            Our home.
                          </small>
                        </span>
                      )}
                    </span>
                  </button>
                  {it.image && (
                    <button
                      type="button"
                      className="bd-view"
                      onClick={() => openViewer(it.id)}
                      aria-label={`View ${it.label} photocard in 3D`}
                    >
                      3D
                    </button>
                  )}
                </div>
              ) : it.comingSoon ? (
                <span
                  key={it.id}
                  className="bd-card locked soon"
                  aria-label={`${it.label} ${it.kind}: interview coming soon`}
                >
                  <span>
                    {it.kind} {it.number && `· ${it.number}`}
                  </span>
                  <strong>{it.label}</strong>
                  <span>Interview coming soon</span>
                </span>
              ) : (
                <a
                  key={it.id}
                  className="bd-card locked"
                  href={it.href}
                  aria-label={`Locked ${it.kind}. Read ${it.from} to unlock`}
                >
                  <span>
                    {it.kind} {it.number && `· ${it.number}`}
                  </span>
                  <strong>Locked</strong>
                  <span>Read {it.from}</span>
                </a>
              ),
            )}
          </div>
        </section>
      ))}

      {viewing !== null && viewable.length > 0 && (
        <Suspense fallback={<div className="pv-wait">Opening the viewer…</div>}>
          <PhotocardViewer cards={viewable} start={viewing} onClose={() => setViewing(null)} />
        </Suspense>
      )}
    </>
  );
}
