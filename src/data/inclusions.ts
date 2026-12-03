/**
 * Inclusions: the digital collectibles readers unlock while reading.
 *
 * Every feature can reference one inclusion id in its frontmatter
 * (`inclusion: sticker-dev`). Member photocards are unlocked one by one at the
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

export type InclusionKind = 'Photocard' | 'Sticker';

export interface Inclusion {
  id: string;
  issue: string;
  kind: InclusionKind;
  label: string;
  /** Optional name printed on the back, separate from the collection title. */
  backLabel?: string;
  face: string;
  /** Feature that hides it, shown on the locked card. */
  from: string;
  /** Anchor of that feature, so a locked card can link straight to it. */
  anchor: string;
  /** Stickers use the light card style. */
  light?: boolean;
  /** Photocards: front photo in /public (path without leading slash). */
  image?: string;
  /** Photocards: description of the photo (default: the member with the MAMA trophies). */
  alt?: string;
  /** Stickers: transparent artwork in /public, shown on the light card. Replaces `face`. */
  art?: string;
  /** Printed card number, e.g. "03 / 06". */
  number?: string;
  /** Design used for the back of the card. Default: the ENGENE TIMES back. */
  back?: 'mama-2026';
  /** Easter egg: not shown at all in the binder (nor counted) until found. */
  secret?: boolean;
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
const INTERVIEWED: readonly string[] = ['Jay', 'Sunoo', 'Ni-ki', 'Jungwon', 'Jake', 'Sunghoon'];

export const INCLUSIONS: Inclusion[] = [
  // MAMA 2026 photocard set (celebrating the Daesang, Fans' Choice of the Year
  // with Visa): one card per member, artwork made with tools/photocards.mjs.
  ...MEMBERS.map((m, i): Inclusion => ({
    id: `pc-${memberSlug(m)}`,
    issue: ISSUE_01,
    kind: 'Photocard',
    label: m,
    face: m[0],
    from: 'Voice of ENGENEs',
    anchor: `iv-${memberSlug(m) === 'jake' ? 'jake-jakeyclub' : memberSlug(m) === 'sunghoon' ? 'sunghoon-prodshn' : memberSlug(m)}`,
    // Jungwon and Ni-ki have a tighter crop (v3): they were small in their photos.
    image: `inclusions/${ISSUE_01}/pc-${memberSlug(m)}-${['jungwon', 'niki'].includes(memberSlug(m)) ? 'v3' : 'v2'}.webp`,
    number: `${String(i + 1).padStart(2, '0')} / ${String(MEMBERS.length).padStart(2, '0')}`,
    back: 'mama-2026',
    // Glossy, with sparkle on both sides and the back's lettering raised.
    effect: 'sparkle' as const,
    embossBack: true,
    comingSoon: !INTERVIEWED.includes(m),
  })),
  {
    id: 'sticker-dev',
    issue: ISSUE_01,
    kind: 'Sticker',
    label: 'Built by ENGENEs',
    face: '</>',
    from: 'About Us · Developer’s Note',
    anchor: 'developers-note',
    light: true,
    art: `inclusions/${ISSUE_01}/sticker-dev-v3.webp`,
  },
  {
    id: 'sticker-sweet-venom',
    secret: true,
    issue: ISSUE_01,
    kind: 'Sticker',
    label: 'Sweet Venom',
    face: 'SV',
    from: 'Blood Pop · Advertisement',
    anchor: 'ad-blood-pop',
    light: true,
    art: `inclusions/${ISSUE_01}/sticker-sweet-venom-v2.webp`,
  },
  {
    id: 'sticker-highway-1009',
    secret: true,
    issue: ISSUE_01,
    kind: 'Sticker',
    label: 'Highway 1009',
    face: '1009',
    from: 'Highway 1009 · Advertisement',
    anchor: 'ad-highway-1009',
    light: true,
    art: `inclusions/${ISSUE_01}/sticker-highway-1009-v2.webp`,
  },
  {
    id: 'sticker-moonstruck',
    secret: true,
    issue: ISSUE_01,
    kind: 'Sticker',
    label: 'Moonstruck',
    face: 'M',
    from: 'Moonstruck · Advertisement',
    anchor: 'ad-moonstruck',
    light: true,
    art: `inclusions/${ISSUE_01}/sticker-moonstruck-v2.webp`,
  },
  {
    id: 'sticker-familiar',
    secret: true,
    issue: ISSUE_01,
    kind: 'Sticker',
    label: 'Familiar',
    face: 'F',
    from: 'Familiar · Advertisement',
    anchor: 'ad-familiar',
    light: true,
    art: `inclusions/${ISSUE_01}/sticker-familiar-v2.webp`,
  },
  {
    id: 'sticker-shout-out',
    secret: true,
    issue: ISSUE_01,
    kind: 'Sticker',
    label: 'Shout Out',
    face: 'K.O.',
    from: 'Shout Out · Advertisement',
    anchor: 'ad-shout-out',
    light: true,
    art: `inclusions/${ISSUE_01}/sticker-shout-out-v2.webp`,
  },
  {
    id: 'sticker-now-hiring',
    secret: true,
    issue: ISSUE_01,
    kind: 'Sticker',
    label: 'Hire now',
    face: ':)',
    from: 'Now hiring · Advertisement',
    anchor: 'ad-now-hiring',
    light: true,
    art: `inclusions/${ISSUE_01}/sticker-now-hiring.webp`,
  },
  {
    id: 'pc-anniversary',
    issue: ISSUE_01,
    kind: 'Photocard',
    label: '6th anniversary',
    backLabel: 'ENHYPEN',
    back: 'mama-2026',
    effect: 'sparkle',
    embossBack: true,
    face: '6',
    from: 'ILY, ENHYPEN.',
    anchor: 'ily-enhypen',
    // The group photo with the 2026 MAMA trophies (caption removed).
    image: `inclusions/${ISSUE_01}/pc-anniversary-v3.webp`,
    alt: 'ENHYPEN, all six, with their 2026 MAMA trophies',
  },
];

export const inclusionsFor = (issue: string) => INCLUSIONS.filter((i) => i.issue === issue);
