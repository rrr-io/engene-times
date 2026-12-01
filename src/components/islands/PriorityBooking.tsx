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
  'Reflection · PRESENT',
  'Mortality status · CONFIRMED',
];
function remember(key: string) {
  try {
    localStorage.setItem(key, '1');
  } catch {
    /* Still works for this visit. */
  }
}
function recalled(key: string) {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

type Phase = 'form' | 'hold' | 'scan' | 'result' | 'return';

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
        }
      },
      step === 3 ? 1800 : 1100,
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
                      <span aria-hidden="true">◎</span>
                      {holding ? 'Verifying…' : 'Hold to verify'}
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
                    <div className={`pb-monitor${step >= 3 ? ' pb-alert' : ''}`} aria-hidden="true">
                      <div className="pb-scanline" />
                      <svg viewBox="0 0 400 100">
                        <path
                          d={
                            step >= 3
                              ? 'M0 50 H80 L95 40 L110 55 L125 10 L145 90 L160 50 H230 L245 40 L260 55 L275 10 L295 90 L310 50 H400'
                              : 'M0 50 H400'
                          }
                        />
                      </svg>
                      <span>{step >= 3 ? 'VITAL SIGNS DETECTED' : 'ACQUIRING SIGNAL'}</span>
                    </div>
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
                  {phase === 'return' ? 'Still alive, then?' : 'You appear to be alive.'}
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
            <p className="pb-footnote">
              Fictional screening. No biometric data is collected. Your alias is not saved.
            </p>
          </div>
        </dialog>
      )}
    </div>
  );
}
