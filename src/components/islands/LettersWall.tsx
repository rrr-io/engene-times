/**
 * LettersWall — React island for the "ILY, ENHYPEN." feature.
 *
 * - The letters hang on two washing lines that run on sideways: the page
 *   stays short however many letters arrive. Vertical scrolling is never
 *   captured: on phones you swipe the line, on computers you drag it, use
 *   the arrows or a trackpad.
 * - Each letter is on the paper its writer chose: postcard, note, airmail,
 *   folded note or telegram (PAPERS below). The cords behave like real ones
 *   (they bend and twang when touched) and the papers swing on their pegs;
 *   see "Motion" below. Off with reduced motion.
 * - Tapping a letter opens it in a reader on top of the page, full size and
 *   on the same paper, with previous / next to read them one after another.
 * - The wall shows the letters approved by the editors (GET /api/letters).
 *   Until the first one is approved it shows the sample letters from the MDX.
 * - "Write your own": pick a paper, write, and the preview shows the letter
 *   exactly as it will be read. Sending posts it to the editors (POST
 *   /api/submissions/letter, with `paper`). The writer keeps a copy in
 *   localStorage and sees it on the line marked "waiting for approval".
 *
 * React escapes text by default, so reader input can never inject markup.
 */
import Icon from './Icon';
import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { API_BASE, postJSON } from '../../lib/api';
import { KEY_LETTERS, readJSON, writeJSON } from '../../scripts/store';
import './letters.css';

/** Longest letter a reader can write (characters). */
const MAX_CHARS = 280;

/** The papers a reader can choose. Keep in sync with server/src/kinds.ts. */
export const PAPERS = ['postcard', 'note', 'airmail', 'folded', 'telegram'] as const;
export type Paper = (typeof PAPERS)[number];
const PAPER_NAMES: Record<Paper, string> = {
  postcard: 'Postcard',
  note: 'Note',
  airmail: 'Airmail',
  folded: 'Folded',
  telegram: 'Telegram',
};
const isPaper = (p: unknown): p is Paper => PAPERS.includes(p as Paper);

interface Letter {
  from: string;
  text: string;
  paper?: Paper;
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
  paper: Paper;
  /** Small label on the reader's own letters. */
  tag?: string;
}

/* ------------------------------------------------------------ text helpers */

/** The words after the greeting, for the small papers on the line. */
const body = (t: string) => t.replace(/^\s*dear\s+enhypen\s*[,.!]?\s*/i, '');
const cut = (t: string, n: number) =>
  [...t].length > n
    ? [...t]
        .slice(0, n - 1)
        .join('')
        .trimEnd() + '…'
    : t;
/** Telegram style: capitals, sentences joined by STOP. */
const telegram = (t: string) =>
  (
    body(t)
      .replace(/\.\s+(?=[A-Z])/g, ' STOP ')
      .replace(/[!.\s]+$/, '') + ' STOP'
  ).toUpperCase();

/* ------------------------------------------------- the papers, small and full */

/** A letter as it hangs on the line. */
function Small({ l }: { l: Shown }) {
  const who = <span className="lp-who">{l.from}</span>;
  const tag = l.tag ? <span className="lp-tag">{l.tag}</span> : null;
  const b = body(l.text);
  switch (l.paper) {
    case 'note':
      return (
        <span className="lp lp-note">
          {tag}
          <span className="lp-q">“{cut(b, 64)}”</span>
          {who}
        </span>
      );
    case 'airmail':
      return (
        <span className="lp lp-airmail">
          <span className="lp-in">
            {tag}
            <b>Par avion · to ENHYPEN</b>
            <span className="lp-q">from {l.from}</span>
          </span>
        </span>
      );
    case 'folded':
      return (
        <span className="lp lp-folded">
          {tag}
          <i aria-hidden="true">♥</i>
          {who}
        </span>
      );
    case 'telegram':
      return (
        <span className="lp lp-telegram">
          {tag}
          <b>Telegram · to ENHYPEN</b>
          <span className="lp-t">{cut(telegram(l.text), 84)}</span>
          {who}
        </span>
      );
    default:
      return (
        <span className="lp lp-postcard">
          {tag}
          <span className="lp-q">“{cut(b, 46)}”</span>
          {who}
        </span>
      );
  }
}

/** A letter opened full size, on its own paper (reader and writing preview). */
function Full({ l }: { l: Letter & { paper: Paper; tag?: string } }) {
  const from = (
    <span className="lf-from">
      — {l.from || 'your name'}
      {l.tag ? ` · ${l.tag}` : ''}
    </span>
  );
  const text = l.text || 'Dear ENHYPEN,';
  switch (l.paper) {
    case 'note':
      return (
        <div className="lf lf-note">
          <p className="lf-msg">{text}</p>
          {from}
        </div>
      );
    case 'airmail':
      return (
        <div className="lf lf-airmail">
          <div className="lf-in">
            <b>Par avion · to ENHYPEN</b>
            <p className="lf-msg">{text}</p>
            {from}
          </div>
        </div>
      );
    case 'folded':
      return (
        <div className="lf lf-folded">
          <i aria-hidden="true">♥</i>
          <p className="lf-msg">{text}</p>
          {from}
        </div>
      );
    case 'telegram':
      return (
        <div className="lf lf-telegram">
          <b>
            <span>Telegram · to ENHYPEN</span>
            <span>30.11</span>
          </b>
          <p className="lf-msg">{l.text ? telegram(l.text) : 'DEAR ENHYPEN STOP'}</p>
          <span className="lf-from">
            — {(l.from || 'your name').toUpperCase()}
            {l.tag ? ` · ${l.tag}` : ''}
          </span>
        </div>
      );
    default:
      return (
        <div className="lf lf-postcard">
          <span className="lf-stamp" aria-hidden="true">
            ♥
          </span>
          <p className="lf-msg">{text}</p>
          {from}
        </div>
      );
  }
}

/* Small drawings for the paper picker. */
const MINI: Record<Paper, string> = {
  postcard:
    '<rect x="1" y="3" width="32" height="20" fill="#f2eee6"/><rect x="24" y="6" width="6" height="7" fill="#a3122a"/>',
  note: '<rect x="8" y="1" width="18" height="22" fill="#f2eee6"/><path d="M11 1v22" stroke="#a3122a" stroke-width=".8"/>',
  airmail:
    '<rect x="1" y="3" width="32" height="20" fill="#1f3a6e"/><rect x="3" y="5" width="28" height="16" fill="#f2eee6"/><path d="M1 3h4L1 7zM33 23h-4l4-4z" fill="#a3122a"/>',
  folded:
    '<rect x="4" y="3" width="26" height="20" fill="#f2eee6"/><path d="M4 13h26" stroke="#d6cdbd"/><circle cx="17" cy="13" r="4" fill="#a3122a"/>',
  telegram:
    '<rect x="3" y="3" width="28" height="20" fill="#e9dcc3"/><rect x="3" y="3" width="28" height="3" fill="#a3122a"/><path d="M6 11h22M6 15h18M6 19h20" stroke="#141414" stroke-width=".8"/>',
};

/* ------------------------------------------------------------------- island */

export default function LettersWall({ letters: samples, issue }: Props) {
  const [approved, setApproved] = useState<(Letter & { id: number })[]>([]);
  const [mine, setMine] = useState<MyLetter[]>([]);
  const [reading, setReading] = useState<number | null>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const [small, setSmall] = useState(false);
  const line = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [paper, setPaper] = useState<Paper>('postcard');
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
  ].map((l) => ({ ...l, paper: isPaper(l.paper) ? l.paper : 'postcard' }));

  // Line geometry: two rows, the second shifted half a step.
  useEffect(() => {
    const mq = matchMedia('(max-width: 600px)');
    const set = () => setSmall(mq.matches);
    set();
    mq.addEventListener('change', set);
    return () => mq.removeEventListener('change', set);
  }, []);
  const gap = small ? 200 : 220;
  const rows = small ? [36, 276] : [40, 296];
  const pad = small ? 24 : 56;
  const width = pad * 2 + Math.ceil(all.length / 2) * gap + gap;

  // Which ends of the line are reached (to show or hide the arrows and fades).
  const measure = useCallback(() => {
    const el = line.current;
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
  }, [measure, all.length, small]);
  const page = (dir: number) =>
    line.current?.scrollBy({ left: dir * line.current.clientWidth * 0.8, behavior: 'smooth' });

  // Motion: the lines behave like real cords and the papers like pendulums.
  // - Each cord is a row of points joined by springs (a plucked string): it
  //   rests straight, and when it is pushed a wave runs along it and fades.
  // - Run the mouse across a cord and it catches on the pointer, bends with
  //   it, then slips off and twangs. A tap (or a press on a letter) plucks it.
  // - A paper hangs from its peg on the cord: it rides the cord up and down,
  //   swings when the cord tilts under it, and lags behind when the line is
  //   swiped and stops (real pendulum: driven by the peg's acceleration).
  // - Scrolling the page gives the cords a small jolt, as if the wall moved.
  // Everything settles in a few seconds and then stops; off with reduced motion.
  const moved = useRef(false);
  useEffect(() => {
    const el = line.current;
    const track = el?.querySelector<HTMLElement>('.lw-track');
    if (!el || !track || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const H = 16; // px between cord points
    const MID = 40; // cord rest line inside its svg (see .lw-cord)
    const WAVE = 900; // px/s, how fast a pluck travels along the cord
    const K = (WAVE * WAVE) / (H * H);
    const DAMP = 2.4; // 1/s: the cord's ripples fade in ~2 s
    const BACK = 8; // 1/s²: a gentle pull back to straight
    const MAXY = 24; // px, the most a cord bends
    const G = 3600; // px/s²: papers swing at about 0.9 Hz
    const SWING = 1.6; // 1/s: their swing fades in ~3 s
    const MAXA = 0.2; // rad (≈ 11°)
    const STEP = 1 / 120;

    type Cord = { top: number; path: SVGPathElement; y: Float32Array; v: Float32Array };
    type Hung = {
      n: HTMLElement;
      cord: Cord;
      x: number;
      L: number;
      a: number;
      w: number;
      s: number;
      vy: number;
      y: number;
    };
    let cords: Cord[] = [];
    let papers: Hung[] = [];

    const build = () => {
      const w = track.offsetWidth;
      const count = Math.ceil(w / H) + 1;
      cords = Array.from(track.querySelectorAll<SVGSVGElement>('.lw-cord')).map((svg) => ({
        top: (parseFloat(svg.style.top) || 0) + MID,
        path: svg.querySelector('path')!,
        y: new Float32Array(count),
        v: new Float32Array(count),
      }));
      papers = Array.from(track.querySelectorAll<HTMLElement>('.lw-item')).map((n, i) => {
        const top = n.offsetTop;
        const cord = cords.reduce((b, c) =>
          Math.abs(c.top - top) < Math.abs(b.top - top) ? c : b,
        );
        return {
          n,
          cord,
          x: parseFloat(n.style.left) || 0,
          // Pendulum length: half the paper's height, a little different each.
          L: Math.max(60, n.offsetHeight * 0.55) * (0.9 + ((i * 37) % 10) / 50),
          a: 0,
          w: 0,
          s: 0,
          vy: 0,
          y: 0,
        };
      });
      draw();
    };

    const at = (c: Cord, x: number) => {
      const f = x / H;
      const i = Math.max(0, Math.min(c.y.length - 2, Math.floor(f)));
      const t = f - i;
      return c.y[i] * (1 - t) + c.y[i + 1] * t;
    };
    const draw = () => {
      for (const c of cords) {
        let d = `M0 ${(MID + c.y[0]).toFixed(1)}`;
        for (let i = 1; i < c.y.length; i++) d += `L${i * H} ${(MID + c.y[i]).toFixed(1)}`;
        c.path.setAttribute('d', d);
      }
      for (const p of papers) {
        p.n.style.translate = `-50% ${p.y.toFixed(2)}px`;
        p.n.style.rotate = `${((p.a * 180) / Math.PI).toFixed(2)}deg`;
      }
    };

    // Pointer catching a cord (mouse), see onMove.
    let held: { c: Cord; x: number; d: number } | null = null;
    // Horizontal motion of the pegs: the line's sideways scroll.
    let scrollV = 0;
    let scrollV0 = 0;

    const physics = (dt: number) => {
      for (const c of cords) {
        const { y, v } = c;
        const last = y.length - 1;
        for (let i = 1; i < last; i++) {
          v[i] += (K * (y[i - 1] + y[i + 1] - 2 * y[i]) - BACK * y[i] - DAMP * v[i]) * dt;
        }
        for (let i = 1; i < last; i++) y[i] = Math.max(-MAXY, Math.min(MAXY, y[i] + v[i] * dt));
        if (held && held.c === c) {
          const i0 = Math.round(held.x / H);
          for (let k = -3; k <= 3; k++) {
            const i = i0 + k;
            if (i <= 0 || i >= last) continue;
            const f = Math.exp(-(k * k) / 4);
            y[i] += (held.d - y[i]) * 0.35 * f;
            v[i] *= 1 - f * 0.5;
          }
        }
      }
      // The pegs' sideways acceleration (the track moves opposite the scroll).
      const ax = Math.max(-6000, Math.min(6000, -(scrollV - scrollV0) / dt));
      scrollV0 = scrollV;
      for (const p of papers) {
        const yNow = at(p.cord, p.x);
        const vy = (yNow - p.y) / dt;
        const ay = Math.max(-8000, Math.min(8000, (vy - p.vy) / dt));
        p.vy = vy;
        p.y = yNow;
        // The cord's tilt under the peg turns the paper a little.
        const s = Math.atan2(at(p.cord, p.x + H) - at(p.cord, p.x - H), 2 * H);
        const ds = s - p.s;
        p.s = s;
        const acc = (-(G + ay) * Math.sin(p.a) - ax * 0.35 * Math.cos(p.a)) / p.L - SWING * p.w;
        p.w += acc * dt + ds * 0.9;
        p.a = Math.max(-MAXA, Math.min(MAXA, p.a + p.w * dt));
      }
    };

    let raf = 0;
    let lastT = 0;
    let rest = 0;
    const tick = (t: number) => {
      const elapsed = lastT ? Math.min(0.05, (t - lastT) / 1000) : STEP;
      lastT = t;
      for (let done = 0; done < elapsed - 1e-6; done += STEP) physics(STEP);
      scrollV *= 0.85; // no scroll events: the line has stopped
      draw();
      let e = Math.abs(scrollV);
      for (const c of cords)
        for (let i = 0; i < c.y.length; i++) e += Math.abs(c.y[i]) + Math.abs(c.v[i]) * 0.02;
      for (const p of papers) e += Math.abs(p.a) * 200 + Math.abs(p.w) * 50;
      rest = e < 0.5 && !held ? rest + 1 : 0;
      if (rest > 20) {
        raf = 0;
        lastT = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    // A pluck: push the cord near x, with a soft bell-shaped falloff.
    const pluck = (c: Cord, x: number, speed: number) => {
      const i0 = Math.round(x / H);
      for (let k = -4; k <= 4; k++) {
        const i = i0 + k;
        if (i > 0 && i < c.y.length - 1) c.v[i] += speed * Math.exp(-(k * k) / 6);
      }
      start();
    };
    const local = (e: { clientX: number; clientY: number }) => {
      const r = track.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const nearest = (y: number) =>
      cords.reduce<Cord | null>(
        (b, c) => (!b || Math.abs(c.top - y) < Math.abs(b.top - y) ? c : b),
        null,
      );

    // Mouse running across a cord: it catches, bends with the pointer, slips off.
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || el.classList.contains('drag')) return;
      const p = local(e);
      const c = nearest(p.y);
      if (!c) return;
      const d = p.y - c.top - at(c, p.x);
      const off = p.y - c.top;
      if (held && held.c === c) {
        if (Math.abs(off) > MAXY + 4) {
          held = null; // slipped off: the cord springs back and twangs
        } else {
          held.x = p.x;
          held.d = off;
        }
        start();
      } else if (Math.abs(d) < 6) {
        held = { c, x: p.x, d: off };
        start();
      }
    };
    const onLeave = () => {
      held = null;
    };
    // A tap or a press: on a letter it pulls its peg down; elsewhere it
    // plucks the nearest cord, up or down depending on the side you hit.
    const onDown = (e: PointerEvent) => {
      const p = local(e);
      const item = (e.target as HTMLElement).closest<HTMLElement>('.lw-item');
      if (item) {
        const paper = papers.find((q) => q.n === item);
        if (paper) {
          pluck(paper.cord, paper.x, 260);
          const r = item.getBoundingClientRect();
          paper.w += e.clientX < r.left + r.width / 2 ? 0.9 : -0.9;
        }
        return;
      }
      const c = nearest(p.y);
      if (c && Math.abs(p.y - c.top) < 60) pluck(c, p.x, p.y > c.top ? 440 : -440);
    };

    let lastX = el.scrollLeft;
    let lastS = performance.now();
    const onScroll = () => {
      const t = performance.now();
      const dt = Math.max(8, t - lastS) / 1000;
      scrollV = scrollV * 0.5 + ((el.scrollLeft - lastX) / dt) * 0.5;
      lastX = el.scrollLeft;
      lastS = t;
      start();
    };
    // The page scrolling past: a small jolt along both cords.
    let pageY = window.scrollY;
    let inView = false;
    const onPage = () => {
      const dy = window.scrollY - pageY;
      pageY = window.scrollY;
      if (!inView || !dy) return;
      const push = Math.max(-140, Math.min(140, -dy * 4));
      for (const c of cords) for (let i = 1; i < c.v.length - 1; i++) c.v[i] += push * 0.3;
      start();
    };

    build();
    const ro = new ResizeObserver(() => build());
    ro.observe(track);

    // Arrival: the first time the line is on screen, the papers drop onto
    // the cords, which dip under them.
    let arrived = false;
    const io = new IntersectionObserver(
      ([en]) => {
        inView = en.isIntersecting;
        if (!inView || arrived) return;
        arrived = true;
        papers.forEach((p, i) => {
          if (p.x > el.scrollLeft + el.clientWidth) return;
          p.n.animate(
            [
              { opacity: 0, transform: 'translateY(-36px)' },
              { opacity: 1, transform: 'none' },
            ],
            {
              duration: 700,
              delay: i * 70,
              easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
              fill: 'backwards',
            },
          );
          setTimeout(
            () => {
              pluck(p.cord, p.x, 180);
              p.w += 0.5;
            },
            450 + i * 70,
          );
        });
      },
      { threshold: [0, 0.4] },
    );
    io.observe(el);
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', onPage, { passive: true });
    return () => {
      io.disconnect();
      ro.disconnect();
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', onPage);
      cancelAnimationFrame(raf);
    };
  }, [all.length, small]);

  // Drag the line with a mouse (touch scrolls natively).
  useEffect(() => {
    const el = line.current;
    if (!el) return;
    let down: { x: number; s: number } | null = null;
    const onDown = (e: PointerEvent) => {
      moved.current = false;
      if (e.pointerType === 'mouse') down = { x: e.clientX, s: el.scrollLeft };
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - down.x;
      if (Math.abs(dx) > 4) {
        moved.current = true;
        el.classList.add('drag');
      }
      el.scrollLeft = down.s - dx;
    };
    const onUp = () => {
      down = null;
      el.classList.remove('drag');
    };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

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
    const msg = text.trim();
    if (!from || !msg || sending) return;
    setSending(true);
    setNote('');
    try {
      const { id } = await postJSON<{ id: number }>('/submissions/letter', {
        from,
        text: msg,
        paper,
        issue,
        website: trap,
      });
      const saved = [{ id, from, text: msg, paper }, ...mine];
      writeJSON(KEY_LETTERS, saved);
      setMine(saved);
      line.current?.scrollTo({ left: 0, behavior: 'smooth' });
      setReading(0);
      setName('');
      setText('');
      setNote(
        'Sent! The editors will read it soon. Once approved it joins the line for everyone; until then only you can see it here.',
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
            <Icon name="left" />
          </button>
          <button
            type="button"
            onClick={() => page(1)}
            disabled={edges.end}
            aria-label="More letters"
          >
            <Icon name="right" />
          </button>
        </div>
      </div>

      <div
        className={`lw-line${edges.start ? '' : ' fade-start'}${edges.end ? '' : ' fade-end'}`}
        ref={line}
        onScroll={measure}
        role="list"
        aria-label="Letters for ENHYPEN"
      >
        <div className="lw-track" style={{ width }}>
          {rows.map((y) => (
            <svg key={y} className="lw-cord" style={{ top: y - 40 }} aria-hidden="true">
              <path d="M0 40H10000" />
            </svg>
          ))}
          {all.map((l, i) => {
            const row = i % 2;
            const col = Math.floor(i / 2);
            const x = pad + col * gap + (row ? gap / 2 : 0) + gap / 2;
            const who = `${l.from}${l.tag ? ` · ${l.tag}` : ''}`;
            return (
              <button
                key={l.key}
                role="listitem"
                type="button"
                className="lw-item"
                style={{ left: x, top: rows[row] + 2 }}
                aria-label={`${PAPER_NAMES[l.paper]} from ${who}. Open it`}
                onClick={() => !moved.current && setReading(i)}
              >
                <span className="lw-peg" aria-hidden="true" />
                <Small l={l} />
              </button>
            );
          })}
        </div>
      </div>
      <p className="lw-help">Swipe along the line · tap a letter to read it</p>

      <dialog
        ref={dialog}
        className="lw-reader"
        aria-label="Letter"
        onClose={() => setReading(null)}
        onClick={(e) => e.target === e.currentTarget && setReading(null)}
      >
        {current && (
          <div className="lw-reader-in">
            <Full l={current} />
            <div className="lw-reader-nav">
              <button type="button" onClick={() => step(-1)} aria-label="Previous letter">
                <Icon name="left" />
              </button>
              <span>
                {(reading ?? 0) + 1} / {all.length}
              </span>
              <button type="button" onClick={() => step(1)} aria-label="Next letter">
                <Icon name="right" />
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
            Choose the paper, write your message and hang it on the line. The editors read every
            letter before it goes up.
          </p>
          <div className="lw-preview" aria-label="Preview of your letter">
            <Full l={{ from: name.trim(), text: text.trim(), paper }} />
          </div>
        </div>
        <form className="card" onSubmit={submit}>
          <label>
            Name or handle
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
          </label>
          <fieldset className="lw-papers">
            <legend>Paper</legend>
            <div>
              {PAPERS.map((p) => (
                <label key={p} className={p === paper ? 'on' : ''}>
                  <input
                    type="radio"
                    name="paper"
                    value={p}
                    checked={p === paper}
                    onChange={() => setPaper(p)}
                  />
                  <svg
                    viewBox="0 0 34 26"
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{ __html: MINI[p] }}
                  />
                  {PAPER_NAMES[p]}
                </label>
              ))}
            </div>
          </fieldset>
          <label>
            Your message
            <textarea
              rows={4}
              maxLength={MAX_CHARS}
              value={text}
              placeholder="Dear ENHYPEN,"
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
            {sending ? 'Sending…' : 'Hang it on the line'}
          </button>
          <p className="formnote" role="status">
            {note}
          </p>
        </form>
      </div>
    </>
  );
}
