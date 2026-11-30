/** Paths for ui/Icon.astro and islands/Icon.tsx (16×16 grid). */
export const ICONS = {
  right: { d: 'M2.5 8h11M9.5 4l4 4-4 4', fill: false },
  left: { d: 'M13.5 8h-11M6.5 4l-4 4 4 4', fill: false },
  up: { d: 'M8 13.5v-11M4 6.5l4-4 4 4', fill: false },
  down: { d: 'M8 2.5v11M4 9.5l4 4 4-4', fill: false },
  /** Opens elsewhere (a new tab). */
  out: { d: 'M4.5 11.5l7-7M6 4.5h5.5V10', fill: false },
  play: { d: 'M4.5 2.8v10.4L13 8z', fill: true },
  /** A four-point star (daesang). */
  star: { d: 'M8 1.2l1.7 5.1L14.8 8l-5.1 1.7L8 14.8l-1.7-5.1L1.2 8l5.1-1.7z', fill: true },
  /** Turn over (flip a card). */
  /** Close (a reader, a panel). */
  close: { d: 'M3.5 3.5l9 9M12.5 3.5l-9 9', fill: false },
  turn: { d: 'M13 8a5 5 0 1 1-1.6-3.7M13.2 2.6v3h-3', fill: false },
} as const;
export type IconName = keyof typeof ICONS;

/** The same icon as an SVG string, for markup passed through set:html. */
export const iconSvg = (name: IconName) => {
  const i = ICONS[name];
  const paint = i.fill
    ? 'fill="currentColor" stroke="none"'
    : 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  return `<svg class="icon" viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false" ${paint}><path d="${i.d}"/></svg>`;
};
