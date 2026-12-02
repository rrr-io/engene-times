/**
 * Fan-made parody ads shown between features, like the ad pages of a printed magazine.
 *
 * `before` places the ad right before the feature with that anchor (issue page).
 * Ads without `before` are placed by hand inside a feature MDX with <AdBreak id="…" />.
 * Images live in public/ads/ (rendered at 2x): `src` for phones, `wide` for wide screens.
 */
type HireLayout = {
  fangs: [number, number, number][];
  hi: [number, number, number];
  hit: [number, number, number, number];
  link: [number, number, number, number];
};

export interface Ad {
  id: string;
  /** The advertised product, as the editors call it (stats page). */
  name: string;
  issue: string;
  src: string;
  /** Desktop version, 2:1, re-arranged for a wide screen. */
  wide: string;
  width: number;
  height: number;
  alt: string;
  before?: string;
  /** The ad's darkest edge colour: it fades evenly into the section below. */
  drip?: string;
  /**
   * A sticker printed apart from the picture so it can be peeled off (an easter
   * egg, see PeelSticker.astro). `src`/`wide` above are then the pictures
   * without it, `at` its place in % of each picture: [left, top, width].
   */
  /**
   * Stay on the ad a few seconds and the photo comes alive (AdMotion.astro):
   * a clip aligned to the photo, plus the ad's lettering as transparent images.
   */
  motion?: {
    video: string;
    type: string;
    wideType: string;
    photo: string;
    pieces: { dir: string; names: string[] };
    inclusion?: string;
    after: number;
    tallPos: string;
    widePos: string;
  };
  /** Shout Out's combo easter egg (ComboBag.astro): bag target [x %, width %]. */
  combo?: { inclusion: string; tall: [number, number]; wide: [number, number]; tilt: number };
  /** Now hiring's easter egg (HireNow.astro): see the component for the fields. */
  hire?: {
    inclusion: string;
    href: string;
    tall: HireLayout;
    wide: HireLayout;
    size: [number, number];
    tilt: number;
  };
  /** The full-moon easter egg (FullMoon.astro): positions in % of each picture. */
  fullMoon?: {
    inclusion: string;
    moon: { tall: [number, number]; wide: [number, number] };
    eyes: {
      tall: [[number, number], [number, number]];
      wide: [[number, number], [number, number]];
    };
    eye: { tall: number; wide: number };
  };
  peel?: {
    sticker: string;
    /** What is printed under the sticker, shown once it is peeled. */
    stamp: string;
    alt: string;
    inclusion: string;
    tall: [number, number, number];
    wide: [number, number, number];
  };
}

export const ADS: Ad[] = [
  {
    id: 'familiar',
    name: 'Familiar',
    issue: '01-ily-enhypen',
    before: 'individual-fanbases',
    drip: '#190d21',
    src: 'ads/familiar.webp',
    wide: 'ads/familiar-wide.webp',
    width: 1600,
    height: 2400,
    alt: 'Perfume ad for Familiar by Maison Minuit: a member holds a black cat. Every vampire needs one.',
    fullMoon: {
      inclusion: 'sticker-familiar',
      moon: { tall: [48.75, 92.42], wide: [49.17, 84.17] },
      eyes: {
        tall: [
          [69.25, 48.46],
          [77.19, 48.13],
        ],
        wide: [
          [69.17, 71.9],
          [77.17, 70.67],
        ],
      },
      eye: { tall: 4.4, wide: 4.2 },
    },
  },
  {
    id: 'moonstruck',
    name: 'Moonstruck',
    issue: '01-ily-enhypen',
    before: 'the-new-era',
    src: 'ads/moonstruck.webp',
    wide: 'ads/moonstruck-wide.webp',
    width: 1600,
    height: 2400,
    alt: 'Travel ad for Moonstruck, Lunar Travel Co.: a member looks up at the full moon. Stop looking. Start going.',
  },
  {
    id: 'shout-out',
    name: 'Shout Out',
    issue: '01-ily-enhypen',
    src: 'ads/shout-out.webp',
    wide: 'ads/shout-out-wide.webp',
    width: 2400,
    height: 1600,
    before: 'beyond-borders',
    alt: 'Ad for the Shout Out inflatable stress relief bag: a member in a suit punches it. Can’t shout at your boss?',
    combo: { inclusion: 'sticker-shout-out', tall: [23.55, 17], wide: [23.2, 17], tilt: -15 },
  },
  {
    id: 'blood-pop',
    name: 'Sweet Venom',
    issue: '01-ily-enhypen',
    before: 'ily-enhypen',
    src: 'ads/blood-pop-bare.webp',
    wide: 'ads/blood-pop-wide-bare.webp',
    width: 1600,
    height: 2000,
    alt: 'Ice lolly ad for Blood Pop: the vampire’s favourite trend, no matter the season.',
    peel: {
      sticker: 'ads/sweet-venom-sticker.webp',
      stamp: 'ads/sweet-venom-recalled-stamp.webp',
      alt: 'Sticker: new Sweet Venom flavour',
      inclusion: 'sticker-sweet-venom',
      tall: [75.5, 70, 18.75],
      wide: [81.667, 8.333, 12.5],
    },
  },
  {
    id: 'highway-1009',
    name: 'Highway 1009',
    issue: '01-ily-enhypen',
    before: 'creative-corner',
    src: 'ads/highway-1009.webp',
    wide: 'ads/highway-1009-wide-v2.webp',
    motion: {
      video: 'ads/highway-1009-motion.mp4',
      type: 'ads/highway-1009-type.webp',
      wideType: 'ads/highway-1009-wide-type-v2.webp',
      photo: 'ads/highway-1009-photo.webp',
      pieces: { dir: 'ads/highway-1009', names: ['top', 'lock', 'head', 'tag', 'fine'] },
      inclusion: 'sticker-highway-1009',
      after: 5,
      tallPos: '50% 40%',
      widePos: '50% 45%',
    },
    width: 2400,
    height: 1600,
    alt: 'Ad for Highway 1009 Glass & Repair: Cracked it? We fix what the night broke.',
  },
  {
    id: 'now-hiring',
    name: 'Now hiring',
    issue: '01-ily-enhypen',
    before: 'about-us',
    src: 'ads/now-hiring.webp',
    wide: 'ads/now-hiring-wide.webp',
    width: 2400,
    height: 1600,
    alt: 'ENGENE TIMES recruitment ad with a Now hiring stamp: Today is good. Tomorrow is yours.',
    hire: {
      inclusion: 'sticker-now-hiring',
      href: '/contribute',
      size: [28, 46],
      tilt: 10,
      tall: {
        fangs: [
          [1130, 1129, 9.5],
          [1326, 1115, -21.8],
        ],
        hi: [1508, 340, 11],
        hit: [64.5, 20.5, 18, 14],
        link: [3.5, 87.2, 24.6, 8.8],
      },
      wide: {
        fangs: [
          [1130, 929, 9.5],
          [1326, 915, -21.8],
        ],
        hi: [1508, 140, 11],
        hit: [66.4, 13.8, 14.2, 12.5],
        link: [3.5, 83.8, 24.6, 12.1],
      },
    },
  },
];

export const adById = (id: string) => ADS.find((a) => a.id === id);
export const adsBefore = (issue: string, anchor: string) =>
  ADS.filter((a) => a.issue === issue && a.before === anchor);
