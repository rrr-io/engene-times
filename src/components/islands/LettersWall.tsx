/**
 * LettersWall — React island for the "ILY, ENHYPEN." feature.
 *
 * - Shows sealed envelopes (flap, wax seal, "Tap to open"); tapping one pulls
 *   the letter out of its envelope, tapping again folds it back.
 * - The wall shows the letters approved by the editors (GET /api/letters).
 *   Until the first one is approved it shows the sample letters from the MDX.
 * - "Write your own" sends the letter to the editors (POST
 *   /api/submissions/letter). The writer keeps a copy in localStorage and sees
 *   it on the wall marked "waiting for approval" until it is approved.
 *
 * React escapes text by default, so reader input can never inject markup.
 */
import { useEffect, useState, type SyntheticEvent } from 'react';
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

/* Flat wax seal: irregular blob, pressed ring, heart in the middle. */
const Seal = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <path
      d="M95.1 39.4Q96.0 50.0 95.1 60.6Q94.1 71.3 86.1 78.2Q78.1 85.2 69.4 91.0Q60.7 96.8 49.8 97.8Q38.9 98.7 30.7 91.6Q22.6 84.4 15.1 77.4Q7.7 70.4 4.3 60.2Q1.0 50.0 4.8 40.0Q8.6 30.0 13.7 20.5Q18.8 10.9 29.4 8.5Q40.0 6.1 50.3 4.7Q60.7 3.2 70.0 8.2Q79.3 13.3 86.7 21.0Q94.1 28.7 95.1 39.4Z"
      fill="#5e0614"
    />
    <circle cx="50" cy="50" r="31" fill="none" stroke="#8a1a2c" strokeWidth="3" />
    <path
      transform="translate(36 38) scale(1.17)"
      d="M12 21 10.3 19.4C4.2 13.9 0 10.1 0 5.5 0 2.4 2.4 0 5.5 0c1.7 0 3.4.8 4.5 2.1h4C15.1.8 16.8 0 18.5 0 21.6 0 24 2.4 24 5.5c0 4.6-4.2 8.4-10.3 13.9L12 21z"
      fill="#f2eee6"
    />
  </svg>
);

export default function LettersWall({ letters: samples, issue }: Props) {
  const [approved, setApproved] = useState<(Letter & { id: number })[]>([]);
  const [mine, setMine] = useState<MyLetter[]>([]);
  const [open, setOpen] = useState<Set<string>>(new Set());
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

  const toggle = (key: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });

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
      setOpen(new Set([`m${id}`]));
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
      <div className="lw-grid">
        {all.map((l) => {
          const isOpen = open.has(l.key);
          const who = `${l.from}${l.tag ? ` · ${l.tag}` : ''}`;
          return (
            <button
              key={l.key}
              type="button"
              className={`lw-env${isOpen ? ' open' : ''}`}
              aria-expanded={isOpen}
              aria-label={isOpen ? undefined : `Sealed letter from ${who}. Open it`}
              onClick={() => toggle(l.key)}
            >
              {isOpen ? (
                <>
                  {/* Open: the letter pulled out of its envelope. */}
                  <span className="lw-sheet">
                    <span className="lw-msg">{l.text}</span>
                    <small>— {who}</small>
                  </span>
                  <span className="lw-pocket" aria-hidden="true">
                    <span className="lw-hint">Tap to fold it back</span>
                  </span>
                </>
              ) : (
                /* Closed: an envelope with flap, wax seal and a hint. */
                <span className="lw-front" aria-hidden="true">
                  <span className="lw-fold" />
                  <span className="lw-flap" />
                  <span className="lw-seal">
                    <Seal />
                  </span>
                  <span className="lw-from">From {who}</span>
                  <span className="lw-hint">Tap to open</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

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
