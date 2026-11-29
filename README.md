# ENGENE TIMES

A digital multimedia fanzine for the ENHYPEN fandom, made by ENGENEs for ENGENEs.
Each issue is one long, scroll-driven "motion editorial". Readers collect digital
photocards, stickers and wallpapers ("inclusions") as they read.

**Issue 01 — _ILY, ENHYPEN. Our home._** (6th anniversary edition)

> Fan-made and non-profit. Not affiliated with BELIFT LAB or HYBE.

---

## Quick start

```bash
nvm use            # Node 22 (see .nvmrc)
npm install
npm run dev        # http://localhost:4321
```

| Command           | What it does                                   |
| ----------------- | ---------------------------------------------- |
| `npm run dev`     | Local dev server with hot reload               |
| `npm run build`   | Static build into `dist/`                      |
| `npm run preview` | Serve the built `dist/` locally                |
| `npm run check`   | Type-check components and validate all content |
| `npm run format`  | Format everything with Prettier                |

## How the site works

- **Astro** builds a fully static site: Caddy on the server only serves files.
- **MDX** for features: editors write Markdown and drop in ready-made blocks
  (`<PullQuote>`, `<Gallery>`, `<MemberSpotlight>`…) without importing anything.
- **React islands** only where state is needed (letters wall, collection binder).
- **GSAP ScrollTrigger** drives every scroll animation from one file,
  `src/scripts/motion.ts`. Blocks just declare `data-motion="…"`.
- **Reduced motion** is respected everywhere: with it on (or without JavaScript)
  every page is static and fully readable.
- **Progress** (unlocked inclusions) is stored in the reader's browser.
  No reader accounts, no tracking.
- **Photocard viewer** (`PhotocardViewer.tsx`, `scripts/card3d.ts`): the
  unlocked photocards in 3D with [three.js](https://threejs.org) (MIT), loaded
  only when the viewer opens. Drag to turn, flip, browse; each card has its own
  finish (`effect` in `src/data/inclusions.ts`) and can have raised print on
  the back (`embossBack`). Lighting, relief maps and the foil shader are ported
  from the EMGP26 certificates in rrr-io/e1-social-race.
- **A small API** (`server/`, Hono + SQLite in Docker) receives letters and
  pitches; editors approve them in the admin panel at `/admin`. See
  [`docs/API.md`](docs/API.md).

## Repository layout

```
.github/
  workflows/
    deploy-production.yml   push to main  → live site
    deploy-preview.yml      push to any other branch → preview sandbox
    cleanup-preview.yml     branch deleted → preview removed
    deploy-api.yml          server/ changed on main → API container rebuilt
  actions/setup-ssh/        shared SSH setup for the workflows
  scripts/branch-slug.sh    branch name → safe preview folder name
  CODEOWNERS, PULL_REQUEST_TEMPLATE.md, ISSUE_TEMPLATE/
deploy/
  Caddyfile.example         server blocks for production and previews
docs/                       guides for developers, editors and designers
server/                     API: reader submissions + admin panel backend
public/                     static files copied as-is (favicon, artwork)
src/
  content.config.ts         schemas that validate every issue and feature
  content/
    issues/                 one YAML file per issue (cover, dates, status)
    features/<issue-id>/    one MDX file per feature, numbered in order
  data/
    members.ts              current ENHYPEN line-up
    inclusions.ts           every collectible and where it is hidden
  components/
    blocks/                 building blocks used inside features (+ index.ts)
    islands/                React components that run in the browser
    ui/                     header, footer, preview banner, icons
    FeatureSection.astro    renders one feature with its theme and heading
  layouts/                  BaseLayout (every page), IssueLayout (issues)
  lib/                      url() helper (base-path aware), issue queries
  pages/                    routes: /, /issues/[issue], /collection, /contribute
  scripts/
    motion.ts               the motion editorial engine (GSAP)
    unlocks.ts              unlocks inclusions as features scroll past
    store.ts                localStorage helpers
  styles/                   tokens.css (palette, fonts) and global.css
```

## Working together

1. Create a branch from `main` — one branch per feature or fix
   (`feature/members-spotlight`, `fix/cover-mobile`).
2. Push. GitHub Actions builds a **preview** of your branch at
   `https://preview.engenetimes.com/<branch-slug>/`
   (the link is in the workflow summary and on the pull request).
3. Open a pull request, share the preview link for review.
4. Merge into `main` → the live site updates automatically.
5. Delete the branch → its preview is removed from the server.

Details: [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md).

## Documentation

| Guide                                                  | For                                        |
| ------------------------------------------------------ | ------------------------------------------ |
| [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md)         | Developers: branches, previews, code rules |
| [`docs/EDITORIAL.md`](docs/EDITORIAL.md)               | Editors: adding an issue or a feature      |
| [`docs/BLOCKS.md`](docs/BLOCKS.md)                     | Everyone: every block you can use in MDX   |
| [`docs/ASSET_GUIDELINES.md`](docs/ASSET_GUIDELINES.md) | Designers: formats for images and motion   |
| [`docs/DEPLOY.md`](docs/DEPLOY.md)                     | Maintainers: server setup, secrets, Caddy  |
| [`docs/API.md`](docs/API.md)                           | Maintainers: API, admin panel, editors     |
| [`docs/ROADMAP.md`](docs/ROADMAP.md)                   | What is placeholder and what comes next    |

## Content status

All copy marked with a `<Sample>` note (quotes, letters, Q&A answers, artwork)
is placeholder text for the prototype. Replace it with real contributor
submissions and remove the note.
