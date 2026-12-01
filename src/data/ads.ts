/**
 * Fan-made parody ads shown between features, like the ad pages of a printed magazine.
 *
 * `before` places the ad right before the feature with that anchor (issue page).
 * Ads without `before` are placed by hand inside a feature MDX with <AdBreak id="…" />.
 * Images live in public/ads/ (rendered at 2x): `src` for phones, `wide` for wide screens.
 */
export interface Ad {
  id: string;
  issue: string;
  src: string;
  /** Desktop version, 2:1, re-arranged for a wide screen. */
  wide: string;
  width: number;
  height: number;
  alt: string;
  before?: string;
  /** The ad's darkest edge colour: it drips and fades into the section below. */
  drip?: string;
}

export const ADS: Ad[] = [
  {
    id: 'familiar',
    issue: '01-ily-enhypen',
    before: 'voice-of-engenes',
    drip: '#190d21',
    src: 'ads/familiar.webp',
    wide: 'ads/familiar-wide.webp',
    width: 1600,
    height: 2400,
    alt: 'Perfume ad for Familiar by Maison Minuit: a member holds a black cat. Every vampire needs one.',
  },
  {
    id: 'moonstruck',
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
    issue: '01-ily-enhypen',
    src: 'ads/shout-out.webp',
    wide: 'ads/shout-out-wide.webp',
    width: 2400,
    height: 1600,
    alt: 'Ad for the Shout Out inflatable stress relief bag: a member in a suit punches it. Can’t shout at your boss?',
  },
  {
    id: 'blood-pop',
    issue: '01-ily-enhypen',
    before: 'ily-enhypen',
    src: 'ads/blood-pop.webp',
    wide: 'ads/blood-pop-wide.webp',
    width: 1600,
    height: 2000,
    alt: 'Ice lolly ad for Blood Pop: the vampire’s favourite trend, no matter the season.',
  },
  {
    id: 'highway-1009',
    issue: '01-ily-enhypen',
    before: 'creative-corner',
    src: 'ads/highway-1009.webp',
    wide: 'ads/highway-1009-wide.webp',
    width: 2400,
    height: 1600,
    alt: 'Ad for Highway 1009 Glass & Repair: Cracked it? We fix what the night broke.',
  },
  {
    id: 'now-hiring',
    issue: '01-ily-enhypen',
    before: 'about-us',
    src: 'ads/now-hiring.webp',
    wide: 'ads/now-hiring-wide.webp',
    width: 2400,
    height: 1600,
    alt: 'ENGENE TIMES recruitment ad with a Now hiring stamp: Today is good. Tomorrow is yours.',
  },
];

export const adById = (id: string) => ADS.find((a) => a.id === id);
export const adsBefore = (issue: string, anchor: string) =>
  ADS.filter((a) => a.issue === issue && a.before === anchor);
