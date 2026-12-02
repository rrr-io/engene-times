/**
 * Anonymous reading counters for the editors' stats page (/admin, Stats).
 *
 * `count('unlock', 'sticker-familiar')` adds 1 to that day's total on the API.
 * Each event + target is sent only once per browser (remembered in
 * localStorage), so the totals read as "people", without any reader id: the
 * API stores day + event + target + 1, nothing else. No cookies.
 *
 * Nothing is sent from previews, from `npm run dev`, or when the browser asks
 * not to be tracked (Do Not Track / Global Privacy Control).
 */
import { API_BASE } from './api';

const KEY = 'engene-times:counted';
const queue: { e: string; t: string }[] = [];
let timer: number | undefined;

const enabled = () =>
  import.meta.env.PROD &&
  !import.meta.env.PUBLIC_PREVIEW_BRANCH &&
  navigator.doNotTrack !== '1' &&
  !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;

function sent(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) || '[]') as string[]);
  } catch {
    return new Set();
  }
}

function flush() {
  window.clearTimeout(timer);
  timer = undefined;
  if (!queue.length) return;
  const events = queue.splice(0, 20);
  fetch(`${API_BASE}/events`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ events }),
    keepalive: true,
  }).catch(() => {
    /* counters are best effort */
  });
  if (queue.length) flush();
}

export function count(event: string, target: string) {
  if (!enabled()) return;
  const key = `${event}:${target}`;
  const done = sent();
  if (done.has(key)) return;
  done.add(key);
  try {
    localStorage.setItem(KEY, JSON.stringify([...done]));
  } catch {
    /* without storage the reader may be counted again later: acceptable */
  }
  queue.push({ e: event, t: target });
  timer ??= window.setTimeout(flush, 1500);
}

if (typeof window !== 'undefined') {
  addEventListener('pagehide', flush);
  addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
}
