/**
 * PhotocardViewer — full-screen viewer for the unlocked photocards.
 *
 * - One card at a time in 3D (three.js, loaded only when the viewer opens):
 *   drag to turn it, "Flip" to see the back, arrows or thumbnails to move
 *   through the collection.
 * - Every card has its own effect (data/inclusions.ts → `effect`): the MAMA
 *   2026 cards are glossy with sparkle on both sides and raised lettering on
 *   the back.
 * - "Download": the front and the back as PNG (880 × 1360). On phones it opens
 *   the share sheet, which saves both to Photos at once; on computers it
 *   downloads two files.
 * - Keyboard: ← → to move, F or Space to flip, Esc to close.
 * - Without WebGL: the same cards drawn flat, flipping with CSS.
 */
import Icon from './Icon';
import { useCallback, useEffect, useRef, useState } from 'react';
import { count } from '../../lib/stats';
import {
  CARD_H,
  CARD_W,
  drawMamaBack,
  drawMamaBackRelief,
  drawPhotoFront,
  reliefToNormal,
} from '../../lib/photocard-art';
import type { CardFaces, CardStage, Effect } from '../../scripts/card3d';
import './viewer.css';

export interface ViewerCard {
  id: string;
  label: string;
  /** Optional name printed on the back, separate from the collection title. */
  backLabel?: string;
  number: string;
  image: string;
  effect: Effect;
  /** Raised print on the back. */
  embossBack?: boolean;
}

interface Props {
  cards: ViewerCard[];
  start: number;
  onClose: () => void;
}

function canvas(w = CARD_W, h = CARD_H) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Draw the faces of a card once (cached for the session). */
const cache = new Map<string, Promise<CardFaces>>();
function facesFor(card: ViewerCard): Promise<CardFaces> {
  let p = cache.get(card.id);
  if (!p) {
    p = (async () => {
      await Promise.all([
        document.fonts.load(`italic 40px 'Instrument Serif'`),
        document.fonts.load(`40px 'Instrument Serif'`),
        document.fonts.load(`500 20px Inter`),
      ]).catch(() => {});
      const img = await loadImage(card.image);
      const text = { label: card.backLabel ?? card.label, number: card.number };
      const front = canvas();
      drawPhotoFront(front.getContext('2d')!, img);
      const back = canvas();
      drawMamaBack(back.getContext('2d')!, card.id, text);
      let backRelief: HTMLCanvasElement | undefined;
      if (card.embossBack) {
        const relief = canvas();
        drawMamaBackRelief(relief.getContext('2d')!, text);
        backRelief = canvas(CARD_W / 2, CARD_H / 2);
        reliefToNormal(relief, backRelief);
      }
      return { front, back, backRelief, effect: card.effect };
    })();
    cache.set(card.id, p);
  }
  return p;
}

const toBlob = (c: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG failed'))), 'image/png'),
  );

/** Save front and back: share sheet where files can be shared (phones), else two downloads. */
async function download(card: ViewerCard) {
  const faces = await facesFor(card);
  const base = `engene-times-${card.id}`;
  const files = [
    new File([await toBlob(faces.front)], `${base}-front.png`, { type: 'image/png' }),
    new File([await toBlob(faces.back)], `${base}-back.png`, { type: 'image/png' }),
  ];
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (coarse && navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files, title: `${card.label} photocard · ENGENE TIMES` });
      count('download', card.id);
      return 'Saved';
    } catch (err) {
      if ((err as Error).name === 'AbortError') return '';
    }
  }
  for (const f of files) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    await new Promise((r) => setTimeout(r, 300)); // some browsers drop a second click right after the first
  }
  count('download', card.id);
  return 'Downloaded';
}

export default function PhotocardViewer({ cards, start, onClose }: Props) {
  const [index, setIndex] = useState(start);
  const [flat, setFlat] = useState(false);
  const [flatFlipped, setFlatFlipped] = useState(false);
  const [flatFaces, setFlatFaces] = useState<{ front: string; back: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saveLabel, setSaveLabel] = useState('');
  const stageRef = useRef<HTMLDivElement>(null);
  const stage3d = useRef<CardStage | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const card = cards[index]!;

  // Set up the 3D stage once (or fall back to flat cards).
  useEffect(() => {
    let alive = true;
    (async () => {
      const mod = await import('../../scripts/card3d');
      if (!alive || !stageRef.current) return;
      if (!mod.webglAvailable()) {
        setFlat(true);
        return;
      }
      try {
        stage3d.current = mod.createCardStage(stageRef.current);
      } catch {
        setFlat(true);
      }
    })();
    return () => {
      alive = false;
      stage3d.current?.dispose();
      stage3d.current = null;
    };
  }, []);

  // Show the current card.
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setFlatFlipped(false);
    facesFor(card).then(async (faces) => {
      if (!alive) return;
      // The stage may still be loading on the first card.
      for (let i = 0; i < 50 && !stage3d.current && !flat; i++)
        await new Promise((r) => setTimeout(r, 60));
      if (!alive) return;
      if (stage3d.current) {
        stage3d.current.show(faces, () => {
          if (alive) count('view3d', card.id);
        });
      }
      setFlatFaces({
        front: faces.front.toDataURL('image/webp'),
        back: faces.back.toDataURL('image/webp'),
      });
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [card, flat]);

  const go = useCallback(
    (d: number) => setIndex((i) => (i + d + cards.length) % cards.length),
    [cards.length],
  );
  const flip = useCallback(() => {
    if (stage3d.current) stage3d.current.flip();
    else setFlatFlipped((f) => !f);
  }, []);

  // Keyboard, focus and page scroll while open.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if ((e.key === 'f' || e.key === ' ') && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        flip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = overflow;
      before?.focus();
    };
  }, [go, flip, onClose]);

  return (
    <div className="pv" role="dialog" aria-modal="true" aria-label="Photocard viewer">
      <div className="pv-top">
        <p>
          <strong>{card.label}</strong> · {card.number}
        </p>
        <button ref={closeRef} type="button" className="pv-close" onClick={onClose}>
          Close <span aria-hidden="true">✕</span>
        </button>
      </div>

      <div
        className="pv-stage"
        ref={stageRef}
        aria-label={`${card.label} photocard. Drag to turn it.`}
      >
        {flat && flatFaces && (
          <button
            type="button"
            className={`pv-flat${flatFlipped ? ' flip' : ''}`}
            onClick={flip}
            aria-label="Flip the card"
          >
            <span className="pv-flat-in">
              <img src={flatFaces.front} alt={`${card.label}, front`} />
              <img src={flatFaces.back} alt={`${card.label}, back`} />
            </span>
          </button>
        )}
        {loading && <p className="pv-loading">Loading…</p>}
      </div>

      <div className="pv-controls">
        <button
          type="button"
          className="pv-arrow"
          onClick={() => go(-1)}
          aria-label="Previous card"
        >
          <Icon name="left" />
        </button>
        <button type="button" className="btn pv-flip" onClick={flip}>
          <Icon name="turn" /> Flip
        </button>
        <button
          type="button"
          className="btn pv-flip pv-save"
          onClick={async () => {
            setSaveLabel('Preparing…');
            try {
              setSaveLabel(await download(card));
            } catch {
              setSaveLabel('Download not allowed here');
            }
            setTimeout(() => setSaveLabel(''), 2400);
          }}
        >
          {saveLabel || (
            <>
              <Icon name="down" /> Download
            </>
          )}
        </button>
        <button type="button" className="pv-arrow" onClick={() => go(1)} aria-label="Next card">
          <Icon name="right" />
        </button>
      </div>

      <ol className="pv-thumbs" aria-label="Your photocards">
        {cards.map((c, i) => (
          <li key={c.id}>
            <button
              type="button"
              aria-label={`${c.label}, ${c.number}`}
              aria-current={i === index ? 'true' : undefined}
              onClick={() => setIndex(i)}
            >
              <img src={c.image} alt="" loading="lazy" />
            </button>
          </li>
        ))}
      </ol>
      <p className="pv-hint">Drag the card to turn it · arrow keys to browse</p>
    </div>
  );
}
