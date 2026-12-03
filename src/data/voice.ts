/**
 * Voice of ENGENEs — the index of the interviews, in reading order.
 *
 * Used by the contents at the top of the feature (blocks/VoiceContents), the
 * rows of Member Fanbases (blocks/FanbaseRows), the stamps of Fan Accounts
 * (blocks/StampSheet) and the Voting Team band (blocks/VotingBand). The
 * interviews themselves live in
 * src/content/features/01-ily-enhypen/03-voice-of-engenes.mdx: keep `id`
 * equal to the id of the <Interview> it points to.
 *
 * `title` is the editorial headline shown in the contents, `quote` the line
 * shown on the rows and the band, `mins` the reading time shown in the
 * contents (the interview counts its own).
 *
 * Stamps (part 2): `variant` is the design of the stamp
 *   plain   photo tinted in the member's colour, value in the corner
 *   duo     photo in duotone, colour fading to black
 *   frame   photo in natural colour inside a coloured frame
 *   type    the first of the three words, big, over a faded photo
 *   tall    taller stamp
 *   wide    two columns wide
 *   family  black, wide, with "A found family" and the six names
 * `tilt` the rotation in degrees, `postmark` a round postmark with the three
 * words, `wave` the wavy cancellation lines.
 * `tint` and `text` override the stamp's colour and its big words.
 * `image` is the photo of the stamp, a path in public/ (e.g.
 * 'voice/stamps/wonesthetics.webp'); without it the member's photocard is used.
 */

import { INCLUSIONS } from './inclusions';
import { memberSlug } from './members';

export type StampVariant = 'plain' | 'duo' | 'frame' | 'type' | 'tall' | 'wide' | 'family';

export interface VoiceInterview {
  id: string;
  part: 1 | 2 | 3 | 4;
  member: string;
  /** Shown instead of the member when the interview is not about one member. */
  name?: string;
  handle: string;
  /**
   * X account (without @) of a fanbase or team that signs with its name: the
   * name is shown, and the handle becomes a small linked tag.
   */
  x?: string;
  title: string;
  quote: string;
  words: string[];
  mins: number;
  /** Not written yet: shown, but it cannot be opened. */
  soon?: boolean;
  stamp?: {
    variant: StampVariant;
    tilt: number;
    postmark?: boolean;
    wave?: boolean;
    image?: string;
    /** Colour of the stamp instead of the member's (e.g. for group accounts). */
    tint?: string;
    /** Big words of a 'type' stamp instead of the first of the three words. */
    text?: string;
  };
}

export const VOICE_PARTS = {
  4: { numeral: 'II', title: 'Beyond Borders', kind: 'Group fanbase interview' },
  1: { numeral: 'I', title: 'Individual Fanbases', kind: 'Member fanbase interview' },
  2: { numeral: 'III', title: 'Fan Accounts', kind: 'Fan account interview' },
  3: { numeral: 'IV', title: 'Voting Team', kind: 'Voting team interview' },
} as const;

/**
 * Member colours. `tint` paints the stamps; `ink` is the darker version used
 * for text and lines on paper (readable at AA).
 */
export const VOICE_COLORS: Record<string, { tint: string; ink: string }> = {
  Jungwon: { tint: '#3a5ba0', ink: '#2f4d8c' },
  Jay: { tint: '#b3262f', ink: '#a3122a' },
  Jake: { tint: '#d99a1e', ink: '#8a5a00' },
  Sunghoon: { tint: '#6f9fc8', ink: '#2f6390' },
  Sunoo: { tint: '#e48aa3', ink: '#b03d62' },
  'Ni-ki': { tint: '#2f6b4f', ink: '#24573f' },
  ENHYPEN: { tint: '#141414', ink: '#141414' },
};

/** The member's photocard (a path in public/), or undefined for the group. */
export const memberPhoto = (member: string) =>
  INCLUSIONS.find((i) => i.id === `pc-${memberSlug(member)}`)?.image;

/** Two-digit number of an interview in the whole section. */
export const voiceNumber = (id: string) =>
  String(VOICE.findIndex((v) => v.id === id) + 1).padStart(2, '0');

export const VOICE: VoiceInterview[] = [
  {
    id: 'iv-fb-jungwon',
    part: 1,
    member: 'Jungwon',
    handle: 'Jungwon Global',
    x: 'JUNGWONGLOBAL',
    title: 'The people who keep it going',
    quote:
      'The most fulfilling projects have been the ones that let us take the love we have for Jungwon and give a bit of it back to the world.',
    words: ['Love', 'Community', 'Stories'],
    mins: 8,
  },
  {
    id: 'iv-fb-jay',
    part: 1,
    member: 'Jay',
    handle: 'ENHYPEN Jay Global',
    x: 'jaylandglobal',
    title: 'A community that grew with Jay',
    quote:
      'What makes us proudest is not only what we accomplish for Jay but also the connections we build along the way.',
    words: ['Dedication', 'Character', 'Community'],
    mins: 10,
  },
  {
    id: 'iv-fb-jake',
    part: 1,
    member: 'Jake',
    handle: 'Team Jake',
    x: 'jakeupdateteam',
    title: 'From a voting team to a global community',
    quote: 'As time passed, our love and support for Jake grew into something bigger.',
    words: ['Growth', 'Kindness', 'Support'],
    mins: 9,
  },
  {
    id: 'iv-fb-sunghoon',
    part: 1,
    member: 'Sunghoon',
    handle: 'Sunghoon fanbase',
    x: 'PSHGlobalTeam',
    title: 'Our beginnings',
    quote: 'Someone deserving of being seen should never have to rely on chance to be noticed.',
    words: ['Belief', 'Perseverance', 'Community'],
    mins: 14,
  },
  {
    id: 'iv-fb-sunoo',
    part: 1,
    member: 'Sunoo',
    handle: 'Team Sunoo',
    x: 'Team_Sunoo',
    title: 'Six years with Sunoo',
    quote: 'He will always be our sunshine on a rainy night.',
    words: ['Love', 'Belief', 'Community'],
    mins: 15,
  },
  {
    id: 'iv-fb-niki',
    part: 1,
    member: 'Ni-ki',
    handle: 'Ni-ki fanbase',
    x: 'NI_KIGLOBAL',
    title: 'Where it all began',
    quote: 'Keep chasing after your dreams. Continue doing what you love.',
    words: ['Determination', 'Growth', 'Community'],
    mins: 3,
  },
  {
    id: 'iv-about-enhypen',
    part: 4,
    member: 'ENHYPEN',
    name: 'About Enhypen',
    handle: '@About___Enhypen',
    x: 'About___Enhypen',
    title: 'Why we created this account',
    quote: 'Our journey as ENGENEs can be summed up in three words: a found family.',
    words: ['A found family'],
    mins: 1,
    stamp: {
      variant: 'plain',
      tilt: 0.8,
      postmark: true,
      image: 'voice/stamps/about-enhypen.webp',
    },
  },
  {
    id: 'iv-enhypen-asia',
    part: 4,
    member: 'ENHYPEN',
    name: 'ENHYPEN ASIA',
    handle: '@Enasiabackup',
    x: 'Enasiabackup',
    title: 'The beginning of something beautiful',
    quote: 'We started because we believed in you, and after everything, we still do.',
    words: ['Belief', 'Community', 'Choosing to stay'],
    mins: 18,
    stamp: {
      variant: 'wide',
      tilt: -1.8,
      wave: true,
      tint: '#1f6f78',
      image: 'voice/stamps/enhypen-asia.webp',
    },
  },
  {
    id: 'iv-jungwon',
    part: 2,
    member: 'Jungwon',
    handle: '@wonesthetics',
    title: 'A color that feels like home',
    quote: 'If home were a person, it would be you.',
    words: ['Blue', 'Home', 'Resilience'],
    mins: 8,
    stamp: {
      variant: 'plain',
      tilt: -2.5,
      postmark: true,
      image: 'voice/stamps/wonesthetics.webp',
    },
  },
  {
    id: 'iv-jungwon-woncattos',
    part: 2,
    member: 'Jungwon',
    handle: '@woncattos',
    title: 'A devotion that feels like home',
    quote: 'Even on the days you feel otherwise, you have always been more than enough.',
    words: ['Devoted', 'Magnetic', 'Principled'],
    mins: 4,
    stamp: { variant: 'duo', tilt: 1.8 },
  },
  {
    id: 'iv-jay',
    part: 2,
    member: 'Jay',
    handle: '@02byjay',
    title: 'Discovering the person behind the artist',
    quote:
      'Supporting Jay has never been just about being a fan. It is about the people, the lessons, and the memories along the way.',
    words: ['Warmth', 'Sincerity', 'Inspiration'],
    mins: 7,
    stamp: { variant: 'frame', tilt: -1, wave: true, image: 'voice/stamps/02byjay.webp' },
  },
  {
    id: 'iv-jay-jayjonggalaxy',
    part: 2,
    member: 'Jay',
    handle: '@jayjonggalaxy',
    title: 'The moment that started it all',
    quote: 'As long as I still have that love for them, I will always have a reason to continue.',
    words: ['Dare', 'to dream'],
    mins: 4,
    stamp: { variant: 'type', tilt: 2.6, postmark: true, image: 'voice/stamps/jayjonggalaxy.jpeg' },
  },
  {
    id: 'iv-jake-jakeyclub',
    part: 2,
    member: 'Jake',
    handle: '@jakeyclub',
    title: 'The first spark',
    quote: 'I would describe Jake with three words: stars, love, and growth.',
    words: ['Stars', 'Love', 'Growth'],
    mins: 5,
    stamp: { variant: 'wide', tilt: -1.6, image: 'voice/stamps/jakeyclub.webp' },
  },
  {
    id: 'iv-jake-simjaeuni',
    part: 2,
    member: 'Jake',
    handle: '@simjaeuni',
    title: 'A smile that draws you in',
    quote: 'I think these three words capture so many things I love about Jake!',
    words: ['All-rounder', 'Brave', 'Genuine'],
    mins: 10,
    stamp: { variant: 'tall', tilt: 1, image: 'voice/stamps/simjaeuni.jpeg' },
  },
  {
    id: 'iv-sunghoon-prodshn',
    part: 2,
    member: 'Sunghoon',
    handle: '@prodshn',
    title: 'The performance that changed everything',
    quote: 'I have always seen them as hardworking individuals with their own distinct charms.',
    words: ['Warm', 'Driven', 'Hardworking'],
    mins: 3,
    stamp: { variant: 'plain', tilt: -0.6, postmark: true, image: 'voice/stamps/prodshn.webp' },
  },
  {
    id: 'iv-sunghoon-hoonikiz',
    part: 2,
    member: 'Sunghoon',
    handle: '@hoonikiz',
    title: 'A little space made with admiration',
    quote:
      'Comfort, because Sunghoon has become someone I naturally turn to whenever I need a little happiness.',
    words: ['Comfort', 'Perfection', 'Genuine'],
    mins: 8,
    stamp: { variant: 'duo', tilt: 2.2, wave: true, image: 'voice/stamps/hoonikiz.webp' },
  },
  {
    id: 'iv-sunoo',
    part: 2,
    member: 'Sunoo',
    handle: '@silentstarsnoo',
    title: 'A smile that felt like sunshine',
    quote: 'He has such a warm heart and a quiet strength.',
    words: ['Warm', 'Resilient', 'Radiant'],
    mins: 3,
    stamp: { variant: 'frame', tilt: -2, image: 'voice/stamps/silentstarsnoo.webp' },
  },
  {
    id: 'iv-sunoo-goldenksunoo',
    part: 2,
    member: 'Sunoo',
    handle: '@goldenksunoo',
    title: 'A smile worth celebrating',
    quote:
      'Sunshine because Sunoo has a way of brightening everyone’s day with his smile and warm energy.',
    words: ['Sunshine', 'Love', 'Talent'],
    mins: 5,
    stamp: { variant: 'type', tilt: 1.4, postmark: true, image: 'voice/stamps/goldenksunoo.webp' },
  },
  {
    id: 'iv-niki',
    part: 2,
    member: 'Ni-ki',
    handle: '@Puma24Girl',
    title: 'Inspired by his ambition',
    quote: 'I simply wanted to share the love and admiration I had for him with others.',
    words: ['Free-spirited', 'Goal-focused', 'Passionate'],
    mins: 5,
    stamp: { variant: 'plain', tilt: -1.2, wave: true, image: 'voice/stamps/puma24girl.jpeg' },
  },
  {
    id: 'iv-niki-enhaonly01',
    part: 2,
    member: 'Ni-ki',
    handle: '@enhaonly01',
    title: 'A performer who stood out',
    quote: 'I love all of ENHYPEN and think they are incredibly special.',
    words: ['Cool', 'Cute', 'Ambitious'],
    mins: 2,
    stamp: { variant: 'tall', tilt: 2.8, image: 'voice/stamps/enhaonly01.webp' },
  },
  {
    id: 'iv-encode-global',
    part: 3,
    member: 'ENHYPEN',
    name: 'EN:CODE GLOBAL',
    handle: '@En_codeglobal',
    x: 'En_codeglobal',
    title: 'The beginning of ENCODE',
    quote: 'That mission has remained at the heart of our team throughout the years.',
    words: ['Collaboration', 'Dedication', 'Support'],
    mins: 10,
  },
];
