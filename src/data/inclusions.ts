/**
 * Inclusions: the digital collectibles readers unlock while reading.
 *
 * Every feature can reference one inclusion id in its frontmatter
 * (`inclusion: ticket-01`). Member photocards are unlocked one by one at the
 * end of each fan account interview instead (see Interview.astro).
 *
 * The order of this list is the order of the cards in the Collection binder.
 *
 * `face` is what the card shows big on its front: a short text or symbol for
 * now; it can become an image path once designers deliver the artwork
 * (PNG 1100×1700, see docs/ASSET_GUIDELINES.md).
 */
import type { Effect } from '../scripts/card3d';
import { MEMBERS, memberSlug } from './members';

export type InclusionKind = 'Photocard' | 'Sticker' | 'Sticker set' | 'Wallpaper' | 'Ticket';

export interface Inclusion {
  id: string;
  issue: string;
  kind: InclusionKind;
  label: string;
  face: string;
  /** Feature that hides it, shown on the locked card. */
  from: string;
  /** Anchor of that feature, so a locked card can link straight to it. */
  anchor: string;
  /** Stickers, tickets and wallpapers use the light card style. */
  light?: boolean;
  /** Front artwork in /public (path without leading slash). Replaces `face`. */
  image?: string;
  /** Printed card number, e.g. "03 / 06". */
  number?: string;
  /** Design used for the back of the card. Default: the ENGENE TIMES back. */
  back?: 'mama-2026';
  /** Shown locked with "coming soon" and no link until it can be unlocked. */
  comingSoon?: boolean;
  /**
   * Photocards: the finish in the 3D viewer (front and back): none, holo,
   * prism, gold, galaxy, stardust, aurora, sparkle or cosmos (see
   * scripts/card3d.ts). All photocards are glossy.
   */
  effect?: Effect;
  /** Photocards: raised (embossed) print on the back in the 3D viewer. */
  embossBack?: boolean;
}

const ISSUE_01 = '01-ily-enhypen';

/**
 * Members whose fan account interview is published in Issue 01
 * (see 03-voice-of-engenes.mdx). Their MAMA 2026 photocard unlocks at the end
 * of the interview; the others show "Interview coming soon" until added here.
 */
const INTERVIEWED: readonly string[] = ['Jay', 'Sunoo', 'Ni-ki', 'Jungwon'];

export const INCLUSIONS: Inclusion[] = [
  {
    id: 'ticket-01',
    issue: ISSUE_01,
    kind: 'Ticket',
    label: 'Issue 01',
    face: '01',
    from: 'Editor-in-Chief’s Note',
    anchor: 'editors-note',
    light: true,
  },
  {
    id: 'sticker-home',
    issue: ISSUE_01,
    kind: 'Sticker',
    label: 'Six years',
    face: '⌂',
    from: 'The New Era',
    anchor: 'the-new-era',
    light: true,
  },
  // MAMA 2026 photocard set (celebrating the Daesang, Fans' Choice of the Year
  // with Visa): one card per member, artwork made with tools/photocards.mjs.
  ...MEMBERS.map((m, i): Inclusion => ({
    id: `pc-${memberSlug(m)}`,
    issue: ISSUE_01,
    kind: 'Photocard',
    label: m,
    face: m[0],
    from: 'Voice of ENGENEs',
    anchor: 'voice-of-engenes',
    image: `inclusions/${ISSUE_01}/pc-${memberSlug(m)}.webp`,
    number: `${String(i + 1).padStart(2, '0')} / ${String(MEMBERS.length).padStart(2, '0')}`,
    back: 'mama-2026',
    // Glossy, with sparkle on both sides and the back's lettering raised.
    effect: 'sparkle' as const,
    embossBack: true,
    comingSoon: !INTERVIEWED.includes(m),
  })),
  {
    id: 'stickers-voices',
    issue: ISSUE_01,
    kind: 'Sticker set',
    label: 'Many voices',
    face: '“',
    from: 'Voice of ENGENEs',
    anchor: 'voice-of-engenes',
    light: true,
  },
  {
    id: 'wallpaper-creative',
    issue: ISSUE_01,
    kind: 'Wallpaper',
    label: 'Made with love',
    face: '✶',
    from: 'Creative Corner',
    anchor: 'creative-corner',
    light: true,
  },
  {
    id: 'sticker-dev',
    issue: ISSUE_01,
    kind: 'Sticker',
    label: 'Hello, ENGENE',
    face: '</>',
    from: 'Developer’s Note',
    anchor: 'developers-note',
    light: true,
  },
  {
    id: 'sticker-about',
    issue: ISSUE_01,
    kind: 'Sticker',
    label: 'Our home',
    face: '♡',
    from: 'About Us',
    anchor: 'about-us',
    light: true,
  },
  {
    id: 'pc-anniversary',
    issue: ISSUE_01,
    kind: 'Photocard',
    label: '6th anniversary',
    face: '6',
    from: 'ILY, ENHYPEN.',
    anchor: 'ily-enhypen',
  },
];

export const inclusionsFor = (issue: string) => INCLUSIONS.filter((i) => i.issue === issue);
