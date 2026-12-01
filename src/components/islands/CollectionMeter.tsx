/**
 * CollectionMeter — small island on the home page showing reading progress:
 * a bar, "n of total unlocked", and one slot per member photocard. Unlocked
 * photocards show their photo, slightly tilted like cards in a binder; the
 * others are empty dashed slots with the member's name.
 */
import { useEffect, useState } from 'react';
import { getUnlocked, UNLOCK_EVENT } from '../../scripts/store';

interface Card {
  id: string;
  label: string;
  image?: string;
}

interface Props {
  ids: string[];
  cards: Card[];
}

// A small, fixed tilt per slot (no randomness, so it never jumps on reload).
const TILT = [-3, 2, -1.5, 3, -2.5, 1.5];

export default function CollectionMeter({ ids, cards }: Props) {
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => {
      setUnlocked(getUnlocked());
      setReady(true);
    };
    sync();
    window.addEventListener(UNLOCK_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(UNLOCK_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const n = ids.filter((id) => unlocked.has(id)).length;

  return (
    <div className="cm" aria-busy={!ready}>
      <div className="cm-bar" aria-hidden="true">
        <i
          style={{
            width: `${ids.length ? (n / ids.length) * 100 : 0}%`,
            visibility: ready ? 'visible' : 'hidden',
          }}
        />
      </div>
      <p className="cm-count">{ready ? `${n} of ${ids.length} unlocked` : 'Loading progress…'}</p>
      <ul className="cm-mini" aria-label="Member photocards">
        {cards.map((c, i) => {
          const got = unlocked.has(c.id) && c.image;
          return (
            <li
              key={c.id}
              className={got ? 'got' : ''}
              style={got ? { rotate: `${TILT[i % TILT.length]}deg` } : undefined}
            >
              {got ? (
                <img src={c.image} alt={`${c.label} photocard, unlocked`} loading="lazy" />
              ) : (
                <span>
                  <span className="sr-only">
                    {c.label} photocard, {ready ? 'locked' : 'loading progress'}
                  </span>
                  <span aria-hidden="true">{c.label}</span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <style>{`
        .cm-bar{height:10px;background:var(--paper);border:1px solid var(--line);margin:16px 0}
        .cm-bar i{display:block;height:100%;background:var(--red);transition:width .6s}
        .cm-count{margin:0 0 20px;font-weight:600}
        .cm .sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
        .cm-mini{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(${cards.length},minmax(0,1fr));gap:12px;max-width:560px}
        .cm-mini li{aspect-ratio:55/85;border-radius:8px;border:1.5px dashed var(--muted);display:grid;place-items:end center;overflow:hidden}
        .cm-mini li > span{padding:0 4px 8px;font-size:11px;font-weight:600;color:var(--muted);text-align:center;overflow-wrap:normal;word-break:keep-all}
        .cm-mini li.got{border:0;box-shadow:0 6px 14px -8px rgb(0 0 0 / .45);transition:rotate .3s}
        .cm-mini li.got:hover{rotate:0deg !important}
        .cm-mini img{width:100%;height:100%;object-fit:cover;display:block}
        @media (max-width:480px){.cm-mini{gap:8px}.cm-mini li > span{font-size:8px;padding:0 2px 6px}}
      `}</style>
    </div>
  );
}
