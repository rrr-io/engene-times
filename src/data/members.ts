/**
 * Current ENHYPEN members, in the order used across the site
 * (Members Spotlight panels, photocards in the Collection).
 *
 * Update this list if the line-up changes: photocards and spotlight panels are
 * generated from it.
 */
export const MEMBERS = ['Jungwon', 'Jay', 'Jake', 'Sunghoon', 'Sunoo', 'Ni-ki'] as const;

export type Member = (typeof MEMBERS)[number];

/** URL- and id-safe version of a member name: "Ni-ki" -> "niki". */
export const memberSlug = (name: string) => name.toLowerCase().replace(/[^a-z]/g, '');
