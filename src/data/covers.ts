/**
 * A song for each member, shown as a player inside that member's fanbase
 * interview — blocks/CoverSong.astro. Now: each member's
 * version of "I Want You".
 *
 * Paste a Spotify link (track, album or playlist: open.spotify.com/…) or a
 * YouTube link (youtube.com/watch?v=… or youtu.be/…). While `url` is empty
 * nothing is shown, so the interview reads as before.
 */
export interface CoverSongEntry {
  /** Song title, shown above the player, e.g. "Love Me Again (cover)". */
  title: string;
  url: string;
}

export const COVERS: Record<string, CoverSongEntry> = {
  Jungwon: {
    title: 'I Want You (JUNGWON ver.)',
    url: 'https://open.spotify.com/track/42Z7LYZpqECGgKz0dOc126',
  },
  Jay: {
    title: 'I Want You (JAY ver.)',
    url: 'https://open.spotify.com/track/5of5WqoTMrTzaAXCX7aGCh',
  },
  Jake: {
    title: 'I Want You (JAKE ver.)',
    url: 'https://open.spotify.com/track/4nFGiX53z9xJJSCBW3FttN',
  },
  Sunghoon: {
    title: 'I Want You (SUNGHOON ver.)',
    url: 'https://open.spotify.com/track/7jc5Vaq5QcZxsEmFSvbDHg',
  },
  Sunoo: {
    title: 'I Want You (SUNOO ver.)',
    url: 'https://open.spotify.com/track/2gA4au5KdKm3nK4vOElP1a',
  },
  'Ni-ki': {
    title: 'I Want You (NI-KI ver.)',
    url: 'https://open.spotify.com/track/3a5bwEtPZEdCdmEC9Gm9Ke',
  },
};
