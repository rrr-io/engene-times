/**
 * LettersWall — React island for the "ILY, ENHYPEN." feature.
 *
 * - Shows sealed envelopes; tapping one opens the letter.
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

const Heart = () => (
  <svg width="48" height="42" viewBox="0 0 24 21" aria-hidden="true">
    <path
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
        {all.map((l, i) => (
          <button
            key={`${l.from}-${i}`}
            type="button"
            className={`lw-letter${open.has(i) ? ' open' : ''}`}
            aria-expanded={open.has(i)}
            onClick={() => toggle(i)}
          >
            {open.has(i) ? <span className="lw-msg">{l.text}</span> : <Heart />}
            <small>
              From {l.from}
              {l.mine ? ' · you' : ''}
            </small>
          </button>
        ))}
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
