/**
 * ENHYPEN's music show wins, for blocks/MusicShowWins.astro.
 * One entry per win, oldest first. `video` is the YouTube id of the clip
 * (win announcement or encore). Links checked by the editors, 29 Nov 2026.
 * Add a win: append it here; the block groups wins by `song` in order.
 */
export interface Win {
  date: string; // YYYY-MM-DD
  song: string;
  show: string;
  video: string;
}

export const WINS: Win[] = [
  { date: '2021-05-04', song: 'Drunk-Dazed', show: 'The Show', video: 'LmhusdOwrBw' },
  { date: '2021-05-05', song: 'Drunk-Dazed', show: 'Show Champion', video: 'nh02pNtCIoA' },
  { date: '2021-05-07', song: 'Drunk-Dazed', show: 'Music Bank', video: 'rU3rXYwIK64' },
  { date: '2021-10-19', song: 'Tamed-Dashed', show: 'The Show', video: '_q1SyQyiAws' },
  { date: '2021-10-20', song: 'Tamed-Dashed', show: 'Show Champion', video: 'UcL3HGGh9-A' },
  { date: '2021-10-22', song: 'Tamed-Dashed', show: 'Music Bank', video: 'hPCZ6U0X-mA' },
  { date: '2022-01-19', song: 'Blessed-Cursed', show: 'Show Champion', video: 'HgE1hNdEiKQ' },
  { date: '2022-01-21', song: 'Blessed-Cursed', show: 'Music Bank', video: 'X48T-d4MEec' },
  {
    date: '2022-07-12',
    song: 'Future Perfect (Pass the MIC)',
    show: 'The Show',
    video: 'NhXKoF_Ht9U',
  },
  {
    date: '2022-07-13',
    song: 'Future Perfect (Pass the MIC)',
    show: 'Show Champion',
    video: '6wbnYZSl51k',
  },
  {
    date: '2022-07-15',
    song: 'Future Perfect (Pass the MIC)',
    show: 'Music Bank',
    video: 'kxO80gNgsEQ',
  },
  { date: '2023-06-01', song: 'Bite Me', show: 'M Countdown', video: 'ZGzUh_sqC34' },
  { date: '2023-06-02', song: 'Bite Me', show: 'Music Bank', video: 'MqL-j6v3scY' },
  { date: '2023-11-24', song: 'Sweet Venom', show: 'Music Bank', video: 'NNvmNxOja-M' },
  {
    date: '2024-07-19',
    song: 'XO (Only If You Say Yes)',
    show: 'Music Bank',
    video: 'vzT6Mzbt_ek',
  },
  {
    date: '2025-06-12',
    song: 'Bad Desire (With or Without You)',
    show: 'M Countdown',
    video: '4w3n3fDAGNs',
  },
  {
    date: '2025-06-13',
    song: 'Bad Desire (With or Without You)',
    show: 'Music Bank',
    video: 'WmHVHMjAW1g',
  },
  {
    date: '2025-06-15',
    song: 'Bad Desire (With or Without You)',
    show: 'Inkigayo',
    video: 'Y2ojDplH4VA',
  },
  { date: '2026-01-22', song: 'Knife', show: 'M Countdown', video: 'bisZVUVwhVE' },
  { date: '2026-08-26', song: 'Bloody Paradise', show: 'Show Champion', video: 'O0w54UVXWgk' },
  { date: '2026-08-27', song: 'Bloody Paradise', show: 'M Countdown', video: 'HtihDScQDsI' },
  { date: '2026-08-28', song: 'Bloody Paradise', show: 'Music Bank', video: 'z7tCt0c1Omk' },
  { date: '2026-08-29', song: 'Bloody Paradise', show: 'Show! Music Core', video: 'H9WgXrl0qjY' },
  { date: '2026-08-30', song: 'Bloody Paradise', show: 'Inkigayo', video: 'TqXm7dmZJms' },
  { date: '2026-09-03', song: 'Bloody Paradise', show: 'M Countdown', video: '15VS16Nyc_k' },
  { date: '2026-09-10', song: 'Bloody Paradise', show: 'M Countdown', video: 'rVr5a-ob6m8' },
];

/** The wins grouped by song, in the order the songs first won. */
export const ERAS = WINS.reduce<{ song: string; wins: Win[] }[]>((eras, w) => {
  const last = eras[eras.length - 1];
  if (last && last.song === w.song) last.wins.push(w);
  else eras.push({ song: w.song, wins: [w] });
  return eras;
}, []);

/**
 * Awards from ceremonies (year-end shows and the like), one entry per
 * award, for blocks/WinsConstellation.astro. `daesang` marks the grand
 * prizes (★ in the editors' list). From the editors' list, 29 Nov 2026;
 * the Prêmio K4US 2021 is left out until its date is settled.
 */
export interface Award {
  date: string; // YYYY-MM-DD (ceremony, or announcement where noted)
  event: string;
  award: string;
  work?: string;
  daesang?: boolean;
}

const at = (date: string, event: string, list: (string | [string, string?, boolean?])[]) =>
  list.map((a) =>
    typeof a === 'string'
      ? { date, event, award: a }
      : { date, event, award: a[0], work: a[1] || undefined, daesang: a[2] || undefined },
  );

export const AWARDS: Award[] = [
  ...at('2020-12-12', 'The Fact Music Awards', ['Next Leader']),
  ...at('2021-01-10', 'Golden Disc Awards', ['Rookie Artist of the Year']),
  ...at('2021-01-13', 'Gaon Chart Music Awards', [
    ['New Artist of the Year – Physical', 'BORDER : DAY ONE'],
  ]),
  ...at('2021-01-31', 'Seoul Music Awards', ['Rookie of the Year']),
  ...at('2021-10-02', 'The Fact Music Awards', ['Artist of the Year (Bonsang)']),
  ...at('2021-12-02', 'Asia Artist Awards', [
    'Rookie of the Year – Music',
    'Best Artist Award – Music',
  ]),
  ...at('2021-12-04', 'Melon Music Awards', ['Global Rising Artist']),
  ...at('2021-12-11', 'MAMA', ['Best New Male Artist', "Worldwide Fans' Choice Top 10"]),
  ...at('2021-12-20', 'Hanteo Music Awards', [
    ['Initial Chodong Record Award – Top 10', 'DIMENSION : DILEMMA'],
  ]),
  ...at('2021-12-27', 'Asian Pop Music Awards', ['Best New Artist (Overseas)']),
  ...at('2022-01-08', 'Golden Disc Awards', [['Album Bonsang', 'DIMENSION : DILEMMA']]),
  ...at('2022-01-23', 'Seoul Music Awards', ['Main Award (Bonsang)', 'Best Performance']),
  ...at('2022-01-27', 'Gaon Chart Music Awards', ['World Rookie of the Year']),
  ...at('2022-03-14', 'Japan Gold Disc Awards', [
    'New Artist of the Year (Asia)',
    'Best 3 New Artists (Asia)',
  ]),
  ...at('2022-11-26', 'Melon Music Awards', ['1theK Global Icon']),
  ...at('2022-11-29', 'MAMA Awards', ["Worldwide Fans' Choice Top 10"]),
  ...at('2023-01-07', 'Golden Disc Awards', [['Album Bonsang', 'MANIFESTO : DAY 1']]),
  ...at('2023-02-11', 'Hanteo Music Awards 2022', ['Artist of the Year (Bonsang)']),
  ...at('2023-02-18', 'Circle Chart Music Awards', ['Hot Performance of the Year']),
  ...at('2023-08-10', 'K-Global Heart Dream Awards', ['Main Award (Bonsang)', 'Best Performance']),
  ...at('2023-11-28', 'MAMA Awards', ["Worldwide Fans' Choice Top 10"]),
  ...at('2023-12-30', 'Japan Record Awards', ['Special International Music Award']),
  ...at('2024-01-06', 'Golden Disc Awards', [['Album Bonsang', 'DARK BLOOD']]),
  ...at('2024-02-18', 'Hanteo Music Awards 2023', ['Artist of the Year (Bonsang)']),
  ...at('2024-11-22', 'MAMA Awards', ["Fans' Choice – Male Top 10"]),
  ...at('2025-01-05', 'Golden Disc Awards', [
    ['Album Bonsang', 'ROMANCE : UNTOLD'],
    'Global K-pop Artist',
    "Fans' Choice with Nongshim Shin Ramyun",
  ]),
  ...at('2025-02-15', 'Hanteo Music Awards 2024', ['Artist of the Year (Bonsang)']),
  ...at('2025-02-22', 'D Awards', [
    ['Album of the Year', 'ROMANCE : UNTOLD', true],
    'Delights Blue Label (Bonsang)',
    'Best Group',
    'Best Tour',
    'UPICK Popularity Award – Best Male Group',
  ]),
  ...at('2025-05-28', 'ASEA', [
    ['Album of the Year', 'ROMANCE : UNTOLD', true],
    'The Platinum',
    'Top Touring Artist',
  ]),
  ...at('2025-06-21', 'Seoul Music Awards', ['Main Award (Bonsang)']),
  ...at('2025-08-21', 'K-World Dream Awards', ['Best Album']),
  ...at('2025-09-20', 'The Fact Music Awards', [
    ['Icon of the Year', '', true],
    'Artist of the Year (Bonsang)',
    "Today's Choice",
  ]),
  ...at('2025-11-15', 'Korea Grand Music Awards', [['Best Music 10', 'DESIRE : UNLEASH']]),
  ...at('2025-11-18', 'BreakTudo Awards', ['International Male Group']),
  ...at('2025-11-28', 'MAMA Awards', [
    ["VISA Fans' Choice of the Year", '', true],
    "Fans' Choice – Male Top 10",
    'TELASA Favorite Global Artist',
  ]),
  ...at('2026-01-10', 'Golden Disc Awards', [['Album Bonsang', 'DESIRE : UNLEASH']]),
  ...at('2026-02-11', 'D Awards', [
    ['Artist of the Year', '', true],
    'Delights Blue Label (Bonsang)',
    'Best Group',
    'Best Tour',
    'UPICK Popularity Award – Best Male Group',
  ]),
  ...at('2026-02-15', 'Hanteo Music Awards 2025', [
    ['Best Performance', '', true],
    'Artist of the Year (Bonsang)',
  ]),
  ...at('2026-05-16', 'ASEA', [
    ['Artist of the Year', '', true],
    ['Album of the Year', 'DESIRE : UNLEASH', true],
    'The Platinum',
  ]),
  ...at('2026-08-27', 'K-World Dream Awards', ['Best Album']),
  ...at('2026-11-20', 'MAMA Awards', [
    ["Fans' Choice of the Year with VISA", '', true],
    "Fans' Choice – Male Top 10",
    'Favorite M Countdown Stage with Mnet Plus',
  ]),
];

/** Every trophy, music shows and ceremonies together, oldest first. */
export interface Trophy {
  date: string;
  kind: 'show' | 'award';
  event: string;
  award: string;
  work?: string;
  video?: string;
  daesang?: boolean;
}
export const TROPHIES: Trophy[] = [
  ...WINS.map((w) => ({
    date: w.date,
    kind: 'show' as const,
    event: w.show,
    award: 'Music show win',
    work: w.song,
    video: w.video,
  })),
  ...AWARDS.map((a) => ({ ...a, kind: 'award' as const })),
].sort((a, b) => a.date.localeCompare(b.date));
