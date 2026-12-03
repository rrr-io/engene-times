/** Keyboard resizing must never be treated as a physical phone rotation. */
export function shouldShowRotateNotice(state: {
  coarse: boolean;
  editing: boolean;
  orientation?: string;
  legacyAngle?: number;
  width: number;
  height: number;
}): boolean {
  if (!state.coarse || state.editing || Math.min(state.width, state.height) > 520) return false;
  if (state.orientation?.startsWith('portrait')) return false;
  if (state.orientation?.startsWith('landscape')) return true;
  if (typeof state.legacyAngle === 'number') return Math.abs(state.legacyAngle) % 180 === 90;
  // Screen dimensions, not innerHeight/visualViewport: unaffected by the keyboard.
  return state.width > state.height;
}
