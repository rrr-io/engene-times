/**
 * LettersWall — React island for the "ILY, ENHYPEN." feature.
 *
 * - Plain envelopes (a red card, the line of the flap, a small heart) in a
 *   compact band of 3 rows (2 on phones) that scrolls sideways, so the page stays short however many
 *   letters arrive. Vertical scrolling is never captured: on phones you swipe
 *   the band sideways, on computers you use the arrows (or a trackpad).
 * - When the band first comes into view the envelopes drop onto a pile in
 *   the middle, one on top of the other, then deal themselves out to their
 *   places (off with reduced motion).
 * - Tapping an envelope opens the letter in a reader on top of the page, with
 *   previous / next to read them one after another.
 * - The wall shows the letters approved by the editors (GET /api/letters).
 *   Until the first one is approved it shows the sample letters from the MDX.
 * - "Write your own" sends the letter to the editors (POST
 *   /api/submissions/letter). The writer keeps a copy in localStorage and sees
 *   it on the wall marked "waiting for approval" until it is approved.
 *
 * React escapes text by default, so reader input can never inject markup.
 */
import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { API_BASE, postJSON } from '../../lib/api';
import { KEY_LETTERS, readJSON, writeJSON } from '../../scripts/store';
import './letters.css';

/** Longest letter a reader can write (characters). */
const MAX_CHARS = 280;

interface Letter {
  from: string;
  text: string;
}

/** A letter this reader sent. Older versions saved letters without an id (never sent). */
interface MyLetter extends Letter {
  id?: number;
}

interface Props {
  /** Sample letters, shown until the editors approve real ones. */
  letters: Letter[];
  /** Issue slug, so each issue has its own wall. */
  issue: string;
}

interface Shown extends Letter {
  key: string;
  /** Shown after "From …" on the envelope. */
  tag?: string;
}

/* The flap of a plain envelope: one thin V, and a small heart at its tip. */
const Flap = () => (
  <svg className="lw-v" viewBox="0 0 100 75" preserveAspectRatio="none" aria-hidden="true">
    <polyline points="0,0 50,40 100,0" />
  </svg>
);
const HEART =
  'M12 21 10.3 19.4C4.2 13.9 0 10.1 0 5.5 0 2.4 2.4 0 5.5 0c1.7 0 3.4.8 4.5 2.1h4C15.1.8 16.8 0 18.5 0 21.6 0 24 2.4 24 5.5c0 4.6-4.2 8.4-10.3 13.9L12 21z';

export default function LettersWall({ letters: samples, issue }: Props) {
  const [approved, setApproved] = useState<(Letter & { id: number })[]>([]);
  const [mine, setMine] = useState<MyLetter[]>([]);
  const [reading, setReading] = useState<number | null>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const strip = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [trap, setTrap] = useState(''); // honeypot, see the hidden field below
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState('');

  // After hydration: the reader's own letters (localStorage is browser-only)
  // and the approved letters from the API.
  useEffect(() => {
    const own = readJSON<MyLetter[]>(KEY_LETTERS, []);
    setMine(own);
    // no-store: a letter approved a moment ago should show up right away.
    fetch(`${API_BASE}/letters?issue=${encodeURIComponent(issue)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: { letters: (Letter & { id: number })[] }) => {
        setApproved(data.letters);
        // Letters of mine that were approved are now on the wall for everyone.
        const live = new Set(data.letters.map((l) => l.id));
        const left = own.filter((l) => l.id === undefined || !live.has(l.id));
        if (left.length !== own.length) {
          writeJSON(KEY_LETTERS, left);
          setMine(left);
        }
      })
      .catch(() => {
        /* API unreachable: keep showing the samples */
      });
  }, [issue]);

  const wall = approved.length
    ? approved.map((l) => ({ ...l, key: `a${l.id}` }))
    : samples.map((l, i) => ({ ...l, key: `s${i}` }));
  const all: Shown[] = [
    ...mine.map((l, i) => ({
      ...l,
      key: l.id ? `m${l.id}` : `l${i}`,
      tag: l.id ? 'waiting for approval' : 'only on this device',
    })),
    ...wall,
  ];

  // Which ends of the band are reached (to show or hide the arrows and fades).
  const measure = useCallback(() => {
    const el = strip.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft < 8,
      end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8,
    });
  }, []);
  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, all.length]);
  // First view: the envelopes pile up in the middle, then deal out.
  const [dealt, setDealt] = useState(false);
  useEffect(() => {
    const el = strip.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDealt(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const cards = Array.from(el.querySelectorAll<HTMLElement>('.lw-env')).filter(
          (c) => c.offsetLeft < el.scrollLeft + el.clientWidth,
        );
        const first = cards[0];
        if (!first) return setDealt(true);
        const px = el.clientWidth / 2 - first.offsetWidth / 2;
        const py = el.clientHeight / 2 - first.offsetHeight / 2;
        // Slow enough to see: each envelope drops onto the pile in turn, the
        // pile rests a moment, then they glide out to their places.
        const step = 200;
        const drop = 650;
        const spreadAt = (cards.length - 1) * step + drop + 700;
        const spread = 1300;
        cards.forEach((c, i) => {
          const dx = px - (c.offsetLeft - el.scrollLeft);
          const dy = py - c.offsetTop;
          const r = ((i * 53) % 17) - 8;
          const delay = i * step;
          const duration = spreadAt + spread - delay;
          const pile = `translate(${dx}px, ${dy}px) rotate(${r}deg)`;
          c.animate(
            [
              { transform: `translate(${dx}px, ${dy - 120}px) rotate(${r * 2}deg)`, opacity: 0 },
              { transform: pile, opacity: 1, offset: drop / duration, easing: 'ease-in-out' },
              { transform: pile, opacity: 1, offset: (spreadAt - delay) / duration },
              { transform: 'none', opacity: 1 },
            ],
            { duration, delay, easing: 'cubic-bezier(0.25, 0.6, 0.3, 1)', fill: 'backwards' },
          );
        });
        setDealt(true);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const page = (dir: number) =>
    strip.current?.scrollBy({ left: dir * strip.current.clientWidth * 0.85, behavior: 'smooth' });

  // Reader: a native <dialog> (focus trap, Esc to close, page stays put).
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (reading !== null && !d.open) d.showModal();
    if (reading === null && d.open) d.close();
  }, [reading]);
  const current = reading !== null ? all[reading] : null;
  const step = (dir: number) =>
    setReading((r) => (r === null ? r : (r + dir + all.length) % all.length));

  const submit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const from = name.trim();
    const body = text.trim();
    if (!from || !body || sending) return;
    setSending(true);
    setNote('');
    try {
      const { id } = await postJSON<{ id: number }>('/submissions/letter', {
        from,
        text: body,
        issue,
        website: trap,
      });
      const saved = [{ id, from, text: body }, ...mine];
      writeJSON(KEY_LETTERS, saved);
      setMine(saved);
      setReading(0);
      setName('');
      setText('');
      setNote(
        'Sent! The editors will read it soon. Once approved it joins the wall for everyone; until then only you can see it here.',
      );
    } catch (err) {
      setNote((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="lw-bar">
        <p className="lw-total">
          {all.length} {all.length === 1 ? 'letter' : 'letters'}
        </p>
        <div className="lw-arrows">
          <button
            type="button"
            onClick={() => page(-1)}
            disabled={edges.start}
            aria-label="Previous letters"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => page(1)}
            disabled={edges.end}
            aria-label="More letters"
          >
            →
          </button>
        </div>
      </div>

      <div
        className={`lw-strip${dealt ? '' : ' wait'}${edges.start ? '' : ' fade-start'}${edges.end ? '' : ' fade-end'}`}
        ref={strip}
        onScroll={measure}
        role="list"
        aria-label="Letters for ENHYPEN"
      >
        {all.map((l, i) => {
          const who = `${l.from}${l.tag ? ` · ${l.tag}` : ''}`;
          return (
            <button
              key={l.key}
              role="listitem"
              type="button"
              className="lw-env"
              aria-label={`Letter from ${who}. Open it`}
              onClick={() => setReading(i)}
            >
              <span className="lw-front" aria-hidden="true">
                <Flap />
                <svg className="lw-heart" viewBox="0 0 24 21" aria-hidden="true">
                  <path d={HEART} />
                </svg>
                <span className="lw-from">{l.from}</span>
                {l.tag && <span className="lw-tag">{l.tag}</span>}
              </span>
            </button>
          );
        })}
      </div>
      <p className="lw-help">Swipe for more letters →</p>

      <dialog
        ref={dialog}
        className="lw-reader"
        aria-label="Letter"
        onClose={() => setReading(null)}
        onClick={(e) => e.target === e.currentTarget && setReading(null)}
      >
        {current && (
          <div className="lw-reader-in">
            <div className="lw-sheet">
              <span className="lw-msg">{current.text}</span>
              <small>
                — {current.from}
                {current.tag ? ` · ${current.tag}` : ''}
              </small>
            </div>
            <div className="lw-reader-nav">
              <button type="button" onClick={() => step(-1)} aria-label="Previous letter">
                ←
              </button>
              <span>
                {(reading ?? 0) + 1} / {all.length}
              </span>
              <button type="button" onClick={() => step(1)} aria-label="Next letter">
                →
              </button>
              <button type="button" className="lw-close" onClick={() => setReading(null)}>
                Close
              </button>
            </div>
          </div>
        )}
      </dialog>

      <div className="lw-write">
        <div>
          <h3 className="display">Write your own</h3>
          <p className="lede">
            Leave a message for the anniversary. The editors read every letter before it joins the
            wall.
          </p>
        </div>
        <form className="card" onSubmit={submit}>
          <label>
            Name or handle
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
          </label>
          <label>
            Your message
            <textarea
              className="lw-hand"
              rows={4}
              maxLength={MAX_CHARS}
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, MAX_CHARS))}
              aria-describedby="lw-count"
              required
            />
            <span
              id="lw-count"
              className={`lw-count${text.length >= MAX_CHARS ? ' full' : ''}`}
              aria-live="polite"
            >
              {text.length} / {MAX_CHARS}
            </span>
          </label>
          {/* Honeypot: hidden from people, bots fill it in and get ignored. */}
          <input
            className="lw-trap"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={trap}
            onChange={(e) => setTrap(e.target.value)}
          />
          <button className="btn red" type="submit" disabled={sending}>
            {sending ? 'Sending…' : 'Seal and send to the editors'}
          </button>
          <p className="formnote" role="status">
            {note}
          </p>
        </form>
      </div>
    </>
  );
}
