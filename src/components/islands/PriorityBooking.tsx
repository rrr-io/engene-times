/** Moonstruck's fictional passenger screening. No biometric APIs or network requests. */
import { useEffect, useRef, useState } from 'react';
import './priority-booking.css';

const SEEN = 'engene-times:moonstruck-seen';
const MORTAL = 'engene-times:moonstruck-mortal';
const STEPS = [
  'Passenger record · FOUND',
  'Night travel clearance · APPROVED',
  'Checking vital signs…',
  'HEARTBEAT DETECTED.',
  'Recalibrating…',
  'Body temperature · SUSPICIOUSLY WARM',
  'Mortality status · CONFIRMED',
];
function remember(key: string) {
  try {
    localStorage.setItem(key, '1');
  } catch {
    /* Still works for this visit. */
  }
}
/** Completing the screening earns the Moonstruck sticker (see unlocks.ts). */
function earnSticker() {
  window.dispatchEvent(
    new CustomEvent('engene-times:unlock-request', { detail: { id: 'sticker-moonstruck' } }),
  );
}
function recalled(key: string) {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

type Phase = 'form' | 'hold' | 'scan' | 'result' | 'return';

/** Decorative, synthetic ECG: no sensor input. Animation stops on unmount. */
function PulseMonitor({ acquired, incompatible }: { acquired: boolean; incompatible: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sweepStart = useRef<number | null>(null);
  const [bpm, setBpm] = useState(72);
  useEffect(() => {
    if (!acquired) return;
    const values = [72, 73, 72, 71];
    let index = 0;
    setBpm(72);
    const timer = setInterval(() => setBpm(values[++index % values.length]), 1600);
    return () => clearInterval(timer);
  }, [acquired]);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const width = 720,
      height = 180,
      sweep = 6000;
    const color = incompatible ? '243,161,152' : '213,198,161';
    let frame = 0;
    const start = (sweepStart.current ??= performance.now());
    // Smooth P and T waves around a narrow QRS complex, repeated at ~72 bpm.
    const wave = (time: number) => {
      if (!acquired) return 90 + Math.sin(time / 37) * 0.6;
      const p = (((time / (60000 / 72)) % 1) + 1) % 1;
      const bump = (center: number, spread: number, amplitude: number) =>
        amplitude * Math.exp(-Math.pow((p - center) / spread, 2));
      return (
        90 -
        bump(0.18, 0.035, 7) +
        bump(0.32, 0.012, 9) -
        bump(0.35, 0.009, 58) +
        bump(0.38, 0.014, 20) -
        bump(0.59, 0.065, 15)
      );
    };
    function draw(time: number, still: boolean) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${color},0.09)`;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 18) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y <= height; y += 18) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
      const elapsed = still ? sweep : time - start;
      const trail = still ? sweep : Math.min(elapsed, 4200);
      const xAt = (t: number) => ((t % sweep) / sweep) * width;
      ctx.lineWidth = 1.8;
      for (let age = trail; age >= 12; age -= 12) {
        const t = elapsed - age;
        const x1 = xAt(t),
          x2 = xAt(t + 12);
        if (x2 < x1) continue;
        ctx.strokeStyle = `rgba(${color},${still ? 0.85 : Math.pow(1 - age / 4300, 1.5)})`;
        ctx.beginPath();
        ctx.moveTo(x1, wave(t));
        ctx.lineTo(x2, wave(t + 12));
        ctx.stroke();
      }
      if (!still) {
        ctx.fillStyle = `rgb(${color})`;
        ctx.shadowColor = `rgb(${color})`;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(xAt(elapsed), wave(elapsed), 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    const animate = (time: number) => {
      draw(time, false);
      frame = requestAnimationFrame(animate);
    };
    const updateMotion = () => {
      cancelAnimationFrame(frame);
      if (motion.matches) draw(performance.now(), true);
      else frame = requestAnimationFrame(animate);
    };
    updateMotion();
    motion.addEventListener('change', updateMotion);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', updateMotion);
    };
  }, [acquired, incompatible]);

  return (
    <div className={`pb-monitor${incompatible ? ' pb-alert' : ''}`} aria-hidden="true">
      <div className="pb-monitor-head">
        <span>{acquired ? 'VITAL SIGNS DETECTED' : 'ACQUIRING SIGNAL'}</span>
        <span className="pb-bpm">
          <strong>{acquired ? bpm : '--'}</strong> BPM
        </span>
      </div>
      <canvas ref={canvas} width={720} height={180} />
    </div>
  );
}

export default function PriorityBooking() {
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [available, setAvailable] = useState(false);
  const [mortal, setMortal] = useState(false);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>('form');
  const [name, setName] = useState('');
  const [holding, setHolding] = useState(false);
  const [step, setStep] = useState(0);

  // Count genuine entries, with a complete exit required before another entry.
  // Observe the poster, not the small button; works for tall mobile artwork too.
  useEffect(() => {
    const poster = root.current?.closest('aside');
    if (!poster) return;
    const returning = recalled(SEEN);
    const alreadyMortal = recalled(MORTAL);
    setMortal(alreadyMortal);
    setAvailable(returning || alreadyMortal);
    let visits = 0;
    let inside = false;
    if (!('IntersectionObserver' in window)) {
      setAvailable(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          inside = false;
        } else if (entry.intersectionRatio >= 0.2 && !inside) {
          inside = true;
          visits += 1;
          remember(SEEN);
          if (visits >= 2) setAvailable(true);
        }
      },
      { threshold: [0, 0.2] },
    );
    observer.observe(poster);
    return () => observer.disconnect();
  }, []);

  function stopHold() {
    if (holdTimer.current !== null) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHolding(false);
  }
  function startHold() {
    if (holdTimer.current !== null || phase !== 'hold') return;
    setHolding(true);
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null;
      setHolding(false);
      setStep(0);
      setPhase('scan');
    }, 1400);
  }

  useEffect(() => {
    if (!open) return;
    const el = dialog.current!;
    const previousOverflow = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = 'hidden';
    const cancelHold = () => stopHold();
    window.addEventListener('blur', cancelHold);
    return () => {
      if (holdTimer.current !== null) clearTimeout(holdTimer.current);
      holdTimer.current = null;
      window.removeEventListener('blur', cancelHold);
      el.close();
      document.body.style.overflow = previousOverflow;
      trigger.current?.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!open || phase !== 'scan') return;
    const timer = setTimeout(
      () => {
        if (step < STEPS.length - 1) setStep(step + 1);
        else {
          remember(MORTAL);
          setMortal(true);
          setPhase('result');
          earnSticker();
        }
      },
      // Leave time to read the heartbeat finding and the following checks.
      step === 3 ? 3500 : step > 3 ? 1800 : 1100,
    );
    return () => clearTimeout(timer);
  }, [open, phase, step]);

  useEffect(() => {
    if (open && phase !== 'form') {
      dialog.current?.querySelector<HTMLElement>('[data-pb-focus]')?.focus();
    }
  }, [open, phase]);

  function close() {
    stopHold();
    setOpen(false);
    setName('');
  }
  function launch() {
    setName('');
    setHolding(false);
    setPhase(mortal ? 'return' : 'form');
    setOpen(true);
    // Screened on an earlier visit: the sticker is theirs too.
    if (mortal) earnSticker();
  }

  const screening = phase === 'hold' || phase === 'scan';
  return (
    <div ref={root} className="pb-entry">
      {available && (
        <button ref={trigger} className="pb-ticket" onClick={launch} aria-haspopup="dialog">
          <span>{mortal ? 'Passenger status: mortal' : 'Priority booking available'}</span>
          <small>{mortal ? 'Review screening →' : 'Check eligibility →'}</small>
        </button>
      )}
      {open && (
        <dialog
          ref={dialog}
          className={`pb-dialog${screening ? ' pb-screening' : ''}`}
          aria-labelledby="pb-title"
          onCancel={(event) => {
            event.preventDefault();
            close();
          }}
        >
          <button className="pb-close" aria-label="Close priority booking" onClick={close}>
            ×
          </button>
          <div className="pb-content">
            <p className="pb-brand">Moonstruck / Lunar Travel Co.</p>
            {phase === 'form' ? (
              <>
                <p className="pb-eyebrow">After-dark departures · Priority access</p>
                <h2 id="pb-title">
                  Some journeys
                  <br />
                  last forever.
                </h2>
                <p>Reserve your place beyond the ordinary.</p>
                <div className="pb-fields">
                  <label>
                    Passenger name <small>(optional)</small>
                    <input
                      autoFocus
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={40}
                      placeholder="Your alias"
                      autoComplete="off"
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          setPhase('hold');
                        }
                      }}
                    />
                  </label>
                  <label>
                    Passenger type
                    <input value="Immortal — priority access" readOnly />
                  </label>
                  <button className="pb-action" type="button" onClick={() => setPhase('hold')}>
                    Verify eligibility →
                  </button>
                </div>
              </>
            ) : screening ? (
              <>
                <p className="pb-eyebrow">Passenger screening / {name.trim() || 'Guest'}</p>
                <h2 id="pb-title" tabIndex={-1} data-pb-focus>
                  {phase === 'hold' ? 'One final check.' : 'Screening in progress.'}
                </h2>
                {phase === 'hold' ? (
                  <>
                    <p>Keep your finger on the scanner.</p>
                    <button
                      className={`pb-scanner${holding ? ' is-holding' : ''}`}
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        startHold();
                      }}
                      onPointerUp={stopHold}
                      onPointerCancel={stopHold}
                      onLostPointerCapture={stopHold}
                      onBlur={stopHold}
                      onContextMenu={(e) => e.preventDefault()}
                      onKeyDown={(e) => {
                        if (e.key === ' ' || e.key === 'Enter') {
                          e.preventDefault();
                          if (!e.repeat) startHold();
                        }
                      }}
                      onKeyUp={(e) => {
                        if (e.key === ' ' || e.key === 'Enter') {
                          e.preventDefault();
                          stopHold();
                        }
                      }}
                      aria-label="Hold to verify. Hold for two seconds, or use the start scan button below."
                    >
                      <svg className="pb-target" viewBox="0 0 200 200" aria-hidden="true">
                        <circle cx="100" cy="100" r="92" />
                        <circle cx="100" cy="100" r="76" />
                        <circle cx="100" cy="100" r="56" />
                        <path d="M100 34v12 M100 154v12 M34 100h12 M154 100h12" />
                        <circle
                          className="pb-contact-progress"
                          cx="100"
                          cy="100"
                          r="92"
                          pathLength="100"
                        />
                      </svg>
                      <span className="pb-contact-label">
                        {holding ? 'Maintain contact' : 'Hold to verify'}
                      </span>
                      <span className="pb-contact-status">
                        {holding ? 'Acquiring signal…' : 'Maintain contact'}
                      </span>
                    </button>
                    <button
                      className="pb-alternative"
                      onClick={() => {
                        stopHold();
                        setStep(0);
                        setPhase('scan');
                      }}
                    >
                      Or start scan with one tap
                    </button>
                  </>
                ) : (
                  <>
                    <PulseMonitor acquired={step >= 3} incompatible={step === STEPS.length - 1} />
                    <p className="pb-current" role="status">
                      {STEPS[step]}
                    </p>
                    <ol className="pb-log" aria-hidden="true">
                      {STEPS.slice(0, step).map((text) => (
                        <li key={text}>{text}</li>
                      ))}
                    </ol>
                  </>
                )}
              </>
            ) : (
              <>
                <p className="pb-eyebrow pb-failed">Verification failed / Code M-001</p>
                <h2 id="pb-title" tabIndex={-1} data-pb-focus>
                  {phase === 'return'
                    ? "Seems like you're still alive…"
                    : 'You appear to be alive.'}
                </h2>
                {phase === 'return' ? (
                  <p>Your heartbeat has already been noted.</p>
                ) : (
                  <p>Priority booking is closed to mortals.</p>
                )}
                <p className="pb-verdict">We apologise for your temporary existence.</p>
                <button className="pb-action" onClick={close}>
                  Return to the magazine →
                </button>
              </>
            )}
            <footer className="pb-footer">
              <p className="pb-sponsor">
                Sponsored by <strong>ENGENE TIMES</strong>
              </p>
              <p className="pb-footnote">
                Fictional screening. No biometric data is collected. Your alias is not saved.
              </p>
            </footer>
          </div>
        </dialog>
      )}
    </div>
  );
}
