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
import { memberSlug } from './members';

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
}

const ISSUE_01 = '01-ily-enhypen';

/** Members with a fan account interview in Issue 01 (see 03-voice-of-engenes.mdx). */
const INTERVIEWED = ['Jay', 'Sunoo', 'Ni-ki', 'Jungwon'] as const;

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
  // One photocard per interviewed member, unlocked by reading their interview
  // to the end. Add a member here when their interview is published.
  ...INTERVIEWED.map((m): Inclusion => ({
    id: `pc-${memberSlug(m)}`,
    issue: ISSUE_01,
    kind: 'Photocard',
    label: m,
    face: m[0],
    from: 'Voice of ENGENEs',
    anchor: 'voice-of-engenes',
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
