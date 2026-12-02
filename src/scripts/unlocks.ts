/**
 * Watches every [data-unlock="<inclusion-id>"] element on the page and unlocks
 * that inclusion when the reader scrolls it into view (the end of a feature, or
 * a member's spotlight panel). Shows a small toast the first time.
 *
 * Uses IntersectionObserver, so it works with or without the motion engine.
 */
import { INCLUSIONS } from '../data/inclusions';
import { count } from '../lib/stats';
import { getUnlocked, unlock } from './store';

/** The easter-egg stickers hidden in the ads: finding all of them is counted too. */
const AD_STICKERS = INCLUSIONS.filter((i) => i.secret && i.anchor?.startsWith('ad-'));

const toast = document.getElementById('toast');
const toastText = document.getElementById('toast-text');
let hideTimer: number | undefined;

function showToast(message: string) {
  if (!toast || !toastText) return;
  toastText.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => toast.classList.remove('show'), 3200);
}

function reveal(id: string) {
  if (!unlock(id)) return;
  count('unlock', id);
  const have = getUnlocked();
  if (AD_STICKERS.length && AD_STICKERS.every((i) => have.has(i.id))) count('all', 'ad-stickers');
  const item = INCLUSIONS.find((i) => i.id === id);
  // The card already says "Unlocked": the text is just what ("Sunghoon photocard").
  if (item) showToast(`${item.label} ${item.kind.toLowerCase()}`);
}

// Other scripts (e.g. the spotlight reel in motion.ts) can request an unlock.
window.addEventListener('engene-times:unlock-request', (e) => {
  const id = (e as CustomEvent<{ id?: string }>).detail?.id;
  if (id) reveal(id);
});

const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const id = (entry.target as HTMLElement).dataset.unlock;
      if (!id) continue;
      reveal(id);
      observer.unobserve(entry.target);
    }
  },
  // 35% is enough: wide spotlight panels move fast while the reel is scrubbing.
  { threshold: 0.35 },
);

document.querySelectorAll<HTMLElement>('[data-unlock]').forEach((el) => observer.observe(el));
