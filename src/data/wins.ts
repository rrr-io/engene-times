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
