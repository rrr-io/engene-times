/**
 * Reader progress: which inclusions are unlocked, plus letters written on the
 * ILY wall. Everything is stored in the reader's own browser (localStorage);
 * there is no account. (Only anonymous totals go to the editors' stats, see
 * src/lib/stats.ts.)
 *
 * localStorage can be missing or throw (private mode, storage full, sandboxed
 * iframes), so every access is wrapped and the site keeps working without it.
 */
import { INCLUSIONS } from '../data/inclusions';

const KEY_UNLOCKED = 'engene-times:unlocked';
export const KEY_LETTERS = 'engene-times:letters';
/** Set once the reader has flipped a photocard (hides the "Flip" hints). */
export const KEY_FLIPPED = 'engene-times:flipped';

/** Fired on `window` whenever the unlocked set changes. */
export const UNLOCK_EVENT = 'engene-times:unlock';

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: progress simply is not remembered */
  }
}

const knownIds = new Set(INCLUSIONS.map((i) => i.id));

/** Unlocked inclusion ids. Unknown ids (e.g. a removed member) are ignored. */
export function getUnlocked(): Set<string> {
  return new Set(readJSON<string[]>(KEY_UNLOCKED, []).filter((id) => knownIds.has(id)));
}

/** Unlock an inclusion. Returns true only the first time. */
export function unlock(id: string): boolean {
  if (!knownIds.has(id)) {
    console.warn(`[engene-times] unknown inclusion id "${id}" — check src/data/inclusions.ts`);
    return false;
  }
  const set = getUnlocked();
  if (set.has(id)) return false;
  set.add(id);
  writeJSON(KEY_UNLOCKED, [...set]);
  window.dispatchEvent(new CustomEvent(UNLOCK_EVENT, { detail: { id } }));
  return true;
}

export function resetUnlocked(): void {
  writeJSON(KEY_UNLOCKED, []);
  window.dispatchEvent(new CustomEvent(UNLOCK_EVENT, { detail: { id: null } }));
}
