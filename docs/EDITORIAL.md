# Editorial guide

How an idea becomes a feature on the site.

## Workflow

1. **Flatplan** — the editors keep a shared sheet with every slot of the issue:
   number, feature, format, writer, designer, developer, status.
2. **Open call → pitch → assignment** — pitches come in through `/contribute`
   (or the team's form while that page is not connected yet).
3. **Writing** — in Google Docs, in English.
4. **Editing and copy edit** — the copy editor approves the final English text.
5. **Design and motion** — in Figma: layout, scroll storyboard, assets
   (see `ASSET_GUIDELINES.md`).
6. **Build** — a developer (or the editor, for text-only changes) creates a
   branch and adds the feature file. Every push updates the branch preview.
7. **Review** — editors and designers check the preview on desktop and phone.
8. **Merge** — the feature goes live with the next deploy of `main`.

Track each feature with the "Feature / article" issue template on GitHub.

## Adding a feature

Create `src/content/features/<issue-id>/NN-short-name.mdx`:

```mdx
---
issue: 01-ily-enhypen # issue file name, without .yaml
order: 8 # position in the issue
number: '08' # printed number
title: Fan
titleEm: Projects # optional, shown in italic red
summary: One line for the table of contents.
anchor: fan-projects # used in links: /issues/01-ily-enhypen#fan-projects
theme: paper # paper | sand | night | crimson
inclusion: sticker-projects # optional, must exist in src/data/inclusions.ts
credits:
  - role: Words
    name: '@writer'
---

Plain paragraphs are written as normal Markdown.

<PullQuote cite="@someone">A line worth making huge.</PullQuote>
```

All blocks are listed in [`BLOCKS.md`](BLOCKS.md). If the build fails, the error
names the file and the field that is wrong (for example a missing `summary`).

## Starting a new issue

1. Add `src/content/issues/02-<short-name>.yaml` (copy issue 01 and edit it).
   Keep `status: draft` while you work: drafts appear only in previews.
2. Create the folder `src/content/features/02-<short-name>/`.
3. Add the issue's collectibles to `src/data/inclusions.ts`.
4. On launch day, set the new issue to `status: current` and the old one to
   `archived` in the same pull request.

## Credits and permissions

- Every image, quote, poem and artwork needs the creator's written permission
  and a credit. Fansite photos are never used without explicit permission.
- Credits go in each feature's frontmatter; the issue's credits list at the
  end is generated from them.
- Remove the `<Sample>` note once a feature contains real content.
