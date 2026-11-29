/**
 * Content collections.
 *
 * Editors mostly touch two places:
 *   src/content/issues/<issue-id>.yaml          one file per issue (cover, dates)
 *   src/content/features/<issue-id>/<n>-*.mdx   one file per feature (article)
 *
 * The schemas below validate every file at build time, so a missing title or a
 * typo in an inclusion id fails the build (and the branch preview) instead of
 * breaking the live site.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const issues = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/issues' }),
  schema: z.object({
    /** Issue number as printed on the cover, e.g. "01". */
    number: z.string(),
    /** Main title. Use "\n" to force line breaks on the cover. */
    title: z.string(),
    /** Italic line under the title, e.g. "Our home." */
    subtitle: z.string(),
    /** Short edition label, e.g. "6th anniversary edition". */
    edition: z.string(),
    /** Display month, e.g. "November 2026". */
    month: z.string(),
    /** One or two sentences used on the home page and in link previews. */
    standfirst: z.string(),
    /**
     * Photo cover. When set, the issue opens on this photo with magazine cover
     * lines instead of the envelope cover. `wide` is used on landscape screens,
     * `tall` on portrait ones: paths without the "-<width>.webp" ending.
     */
    cover: z
      .object({
        wide: z.string(),
        tall: z.string(),
        alt: z.string(),
        credit: z.string().optional(),
        /** Who made the cover; listed first in the issue credits. */
        by: z.string().optional(),
        lines: z
          .array(
            z.object({
              kick: z.string(),
              text: z.string(),
              /** Shorter text for the vertical covers (home card, phones). */
              short: z.string().optional(),
              /** Anchor of the feature the line links to (full-screen cover). */
              to: z.string().optional(),
            }),
          )
          .default([]),
      })
      .optional(),
    /** Inclusion unlocked when the reader reaches the very end of the issue. */
    finale: z.string().optional(),
    /** Only one issue should be "current"; it is featured on the home page. */
    status: z.enum(['draft', 'current', 'archived']).default('draft'),
  }),
});

const credit = z.object({
  role: z.string(),
  name: z.string(),
});

const features = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/features' }),
  schema: z.object({
    /** Id of the issue this feature belongs to (file name of the issue yaml). */
    issue: z.string(),
    /** Position in the issue. Features are rendered in ascending order. */
    order: z.number().int(),
    /** Printed number, e.g. "01". */
    number: z.string(),
    /** Title. The part in `titleEm` is appended in italic red. */
    title: z.string(),
    titleEm: z.string().optional(),
    /** One line for the table of contents. */
    summary: z.string(),
    /** Anchor id used in URLs and the table of contents, e.g. "voice-of-engenes". */
    anchor: z.string(),
    /** Background of the whole feature section. */
    theme: z.enum(['paper', 'sand', 'night', 'crimson']).default('paper'),
    /** Hide the default chapter heading (when a block draws its own, like the ILY hero). */
    hideHead: z.boolean().default(false),
    /** Inclusion unlocked when the reader reaches the end of this feature. */
    inclusion: z.string().optional(),
    /** People credited on the issue's credits list. */
    credits: z.array(credit).default([]),
  }),
});

export const collections = { issues, features };
