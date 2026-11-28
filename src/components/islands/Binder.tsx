/**
 * Binder — React island for the Collection page.
 *
 * Shows every inclusion of an issue. Unlocked cards flip on tap; locked cards
 * link to the feature that hides them. Progress comes from localStorage via
 * scripts/store.ts and updates live if an unlock happens in another tab.
 */
import { useEffect, useState } from 'react';
import { getUnlocked, resetUnlocked, UNLOCK_EVENT } from '../../scripts/store';
import './binder.css';

export interface BinderItem {
  id: string;
  kind: string;
  label: string;
  face: string;
  from: string;
  /** Link to the feature that hides this inclusion. */
  href: string;
  light?: boolean;
  /** Front photo (already base-path aware). */
  image?: string;
  /** Printed number, e.g. "03 / 06". */
  number?: string;
  back?: 'mama-2026';
  /** Locked with "coming soon": not a link yet. */
  comingSoon?: boolean;
}

/** Back of the MAMA 2026 photocards: crimson, gold, text only (no third-party logos). */
function MamaBack({ item }: { item: BinderItem }) {
  return (
    <span className="bd-b mama">
      <span className="mm-frame" aria-hidden="true" />
      <span className="mm-top">
        <span className="bd-mast">Engene Times</span>
        <small>Issue 01</small>
      </span>
      <span className="mm-mid">
        <small>2026 MAMA AWARDS</small>
        <strong className="mm-daesang">DAESANG</strong>
        <small>Fans’ Choice of the Year with Visa</small>
      </span>
      <span className="mm-bot">
        <strong>{item.label}</strong>
        <small>{item.number}</small>
        <small>Celebrating with ENGENE ♥</small>
      </span>
    </span>
  );
}

interface Props {
  items: BinderItem[];
  issueTitle: string;
}

export default function Binder({ items, issueTitle }: Props) {
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [flipped, setFlipped] = useState<Set<string>>(new Set());
  const [armed, setArmed] = useState(false);
  const [copyLabel, setCopyLabel] = useState('Copy my collection');

  useEffect(() => {
    const sync = () => setUnlocked(getUnlocked());
    sync();
    window.addEventListener(UNLOCK_EVENT, sync);
    window.addEventListener('storage', sync); // other tabs
    return () => {
      window.removeEventListener(UNLOCK_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const count = items.filter((i) => unlocked.has(i.id)).length;

  const flip = (id: string) =>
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
        <p className="lede">
          {count} of {items.length} unlocked
        </p>
        <div className="acts">
          <button className="btn solid" type="button" onClick={copy}>
            {copyLabel}
          </button>
          <button className="btn" type="button" onClick={reset}>
            {armed ? 'Tap again to reset' : 'Reset progress'}
          </button>
        </div>
      </div>

      <div className="bd-grid">
        {items.map((it) =>
          unlocked.has(it.id) ? (
            <button
              key={it.id}
              type="button"
              className={`bd-card${it.light ? ' light' : ''}${flipped.has(it.id) ? ' flip' : ''}`}
              aria-label={`${it.label} ${it.kind}, tap to flip`}
              onClick={() => flip(it.id)}
            >
              <span className="bd-in">
                {it.image ? (
                  <span className="bd-f photo">
                    <img
                      src={it.image}
                      alt={`${it.label} holding the 2026 MAMA trophies`}
                      loading="lazy"
                    />
                    <span className="ph-label">
                      <strong>{it.label}</strong>
                      <small>MAMA 2026 · {it.number}</small>
                    </span>
                  </span>
                ) : (
                  <span className="bd-f">
                    <small>{it.kind}</small>
                    <span className="bd-face">{it.face}</span>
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
    </>
  );
}
