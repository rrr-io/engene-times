/**
 * LettersWall — React island for the "ILY, ENHYPEN." feature.
 *
 * - Shows sealed envelopes (flap, wax seal, "Tap to open"); tapping one pulls
 *   the letter out of its envelope, tapping again folds it back.
 * - "Write your own" adds a letter to the wall. In this version letters are
 *   stored only in the reader's browser (localStorage). A real submission flow
 *   (editors approve, then everyone sees it) needs a small backend — see
 *   docs/ROADMAP.md.
 *
 * React escapes text by default, so reader input can never inject markup.
 */
import { useEffect, useState, type SyntheticEvent } from 'react';
import { KEY_LETTERS, readJSON, writeJSON } from '../../scripts/store';
import './letters.css';

interface Letter {
  from: string;
  text: string;
  mine?: boolean;
}

interface Props {
  letters: Letter[];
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

export default function LettersWall({ letters }: Props) {
  const [mine, setMine] = useState<Letter[]>([]);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [note, setNote] = useState('');

  // Load the reader's own letters after hydration (localStorage is browser-only).
  useEffect(() => {
    setMine(readJSON<Letter[]>(KEY_LETTERS, []).map((l) => ({ ...l, mine: true })));
  }, []);

  const all = [...mine, ...letters];

  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });

  const submit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const from = name.trim();
    const body = text.trim();
    if (!from || !body) return;
    const saved = [{ from, text: body }, ...mine.map(({ from, text }) => ({ from, text }))];
    writeJSON(KEY_LETTERS, saved);
    setMine(saved.map((l) => ({ ...l, mine: true })));
    setOpen(new Set([0]));
    setName('');
    setText('');
    setNote('Added to the wall on this device. Scroll up to see it.');
  };

  return (
    <>
      <div className="lw-grid">
        {all.map((l, i) => {
          const isOpen = open.has(i);
          const who = `${l.from}${l.mine ? ' · you' : ''}`;
          return (
            <button
              key={`${l.from}-${i}`}
              type="button"
              className={`lw-env${isOpen ? ' open' : ''}`}
              aria-expanded={isOpen}
              aria-label={isOpen ? undefined : `Sealed letter from ${who}. Open it`}
              onClick={() => toggle(i)}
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
                  <span className="lw-hint">Tap to open ✉</span>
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
            Leave a message for the anniversary. For now it stays on your device; later it will go
            to the editors before joining the wall.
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
              maxLength={300}
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
            />
          </label>
          <button className="btn red" type="submit">
            Seal and add to the wall
          </button>
          <p className="formnote" role="status">
            {note}
          </p>
        </form>
      </div>
    </>
  );
}
