/**
 * "Through the years": one ENniversary profile photo per member per year.
 *
 * Photos live in public/features/01-ily-enhypen/years/<slug>-<year>.webp and
 * are made with tools/years.mjs (faces lined up by the eyes).
 * To add a member: align their six photos with the tool, then add their slug
 * to WITH_PHOTOS. Members not listed show as "coming soon".
 */
export const YEARS = [2021, 2022, 2023, 2024, 2025, 2026] as const;

/** Members whose six photos are ready (slugs, see memberSlug in members.ts). */
export const WITH_PHOTOS: string[] = ['jungwon', 'jay', 'jake', 'sunghoon', 'sunoo', 'niki'];

export const yearPhoto = (slug: string, year: number) =>
  `features/01-ily-enhypen/years/${slug}-${year}.webp`;
