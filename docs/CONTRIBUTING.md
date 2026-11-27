# Contributing (developers)

## Branches

- `main` is always live. Never push to it directly; use pull requests.
- One branch per piece of work, named by type:
  - `feature/<name>` — a new feature/article or block (`feature/voice-of-engenes`)
  - `fix/<name>` — a bug fix (`fix/spotlight-safari`)
  - `content/<name>` — copy or asset updates only (`content/letters-batch-2`)
  - `chore/<name>` — tooling, dependencies, CI
- Every push to your branch publishes a preview at
  `https://preview.engenetimes.com/<branch-slug>/`.

## Pull requests

1. Open the PR early (draft is fine) so reviewers can follow the preview.
2. Fill in the template checklist, including the reduced-motion check.
3. Changes to `src/components/`, `src/scripts/`, `src/layouts/` or `.github/`
   need a review from a code owner (see `.github/CODEOWNERS`).
4. Squash-merge, then delete the branch (its preview is removed automatically).

## Where things go

| You want to…                    | Edit                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------- |
| Add or edit a feature           | `src/content/features/<issue-id>/NN-name.mdx`                                               |
| Start a new issue               | `src/content/issues/<issue-id>.yaml` + a features folder                                    |
| Add a collectible               | `src/data/inclusions.ts`                                                                    |
| Change the line-up              | `src/data/members.ts`                                                                       |
| Create a reusable block         | `src/components/blocks/` + export it in `blocks/index.ts` + document it in `docs/BLOCKS.md` |
| Add a new scroll animation type | `src/scripts/motion.ts` (document it in the header comment)                                 |
| Change colours or fonts         | `src/styles/tokens.css`                                                                     |

Features are isolated in their own files, so several people can work on
different features at the same time without merge conflicts. Shared blocks are
where conflicts happen: keep block changes in their own small PRs.

## Code rules

- **Links and assets:** always use `url('path')` from `src/lib/url.ts`, never a
  hard-coded `/path`. Otherwise links break inside branch previews.
- **Motion:** blocks do not import GSAP. Add a `data-motion="…"` attribute and,
  if needed, a new handler in `src/scripts/motion.ts`. Every animation must
  start from the final readable state (use `gsap.from`), so content is visible
  without JavaScript and with reduced motion.
- **Islands:** use React only for real state. Hydrate as late as possible
  (`client:visible` or `client:idle`). Wrap islands in an `.astro` block so MDX
  authors don't need hydration directives.
- **Reader input:** render it as text (React does this by default; in Astro use
  `{value}`, never `set:html`).
- **Accessibility:** real `<button>`/`<a>` elements, visible focus, 44px touch
  targets, alt text on artwork, colour contrast from `tokens.css`.
- **Comments and copy in English.**
- Run `npm run check` and `npm run build` before pushing; the preview workflow
  runs both and fails if content doesn't match the schemas.

## Commits

Short, imperative messages: `Add letters wall island`, `Fix cover on iOS Safari`.
