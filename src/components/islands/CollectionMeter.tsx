/**
 * CollectionMeter — small island on the home page showing reading progress:
 * a bar, "n of total unlocked", and one slot per member photocard.
 */
import { useEffect, useState } from 'react';
import { getUnlocked, UNLOCK_EVENT } from '../../scripts/store';

interface Props {
  ids: string[];
  memberIds: string[];
}

export default function CollectionMeter({ ids, memberIds }: Props) {
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());

  useEffect(() => {
    const sync = () => setUnlocked(getUnlocked());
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
    <div className="cm">
      <div className="cm-bar" aria-hidden="true">
        <i style={{ width: `${(n / ids.length) * 100}%` }} />
      </div>
      <p className="cm-count">
        {n} of {ids.length} unlocked
      </p>
      <div className="cm-mini" aria-hidden="true">
        {memberIds.map((id) => (
          <span key={id} className={unlocked.has(id) ? 'got' : ''} />
        ))}
      </div>
      <style>{`
        .cm-bar{height:10px;background:var(--paper);border:1px solid var(--line);margin:16px 0}
        .cm-bar i{display:block;height:100%;background:var(--red);transition:width .6s}
        .cm-count{margin:0 0 20px;font-weight:600}
        .cm-mini{display:grid;grid-template-columns:repeat(${memberIds.length},minmax(0,1fr));gap:8px;max-width:420px}
        .cm-mini span{aspect-ratio:55/85;border-radius:8px;border:1.5px dashed var(--muted)}
        .cm-mini span.got{background:var(--night);border:0}
      `}</style>
    </div>
  );
}
