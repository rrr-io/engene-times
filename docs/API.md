# API and admin panel

Readers send **letters** (ILY wall) and **pitches** (Contribute page). They go
to a small API on the server and wait in the editors' **admin panel** at
`https://engenetimes.com/admin`. Approved letters appear on the issue's wall
for everyone; pitches are never public.

```
reader ── POST /api/submissions/letter ──► API (server/) ──► SQLite
                                              ▲
editor ── /admin (login, approve) ────────────┘
wall   ── GET /api/letters?issue=… ── approved letters only
```

## How it is built

| Part             | Where                                     | Notes                                                        |
| ---------------- | ----------------------------------------- | ------------------------------------------------------------ |
| API              | `server/src/app.ts`                       | [Hono](https://hono.dev) on Node 22, TypeScript run directly |
| Database         | `server/src/db.ts`                        | Built-in `node:sqlite`, one file on a Docker volume          |
| Forms and limits | `server/src/kinds.ts`                     | Letters: name 40, message 280 characters                     |
| Editor accounts  | `server/src/auth.ts`, `server/src/cli.ts` | scrypt passwords, HttpOnly session cookie                    |
| Admin panel      | `src/pages/admin.astro`, `AdminPanel.tsx` | Part of the static site, calls the API                       |
| Deploy           | `server/compose.yml`, `deploy-api.yml`    | Container `engene-api` on the `web` network                  |

Protection built in: requests that change data must come from the allowed
sites (`ALLOWED_ORIGINS`), 5 submissions per form per visitor every 10
minutes, a hidden honeypot field for bots, 16 KB body limit, 8 login attempts
per 15 minutes. Visitor IPs are never stored, only a salted hash.

## Reading stats

The admin panel has a **Stats** view: how many readers opened each issue,
reached and finished each feature, saw each ad and found its easter egg,
unlocked and saved each Collection item, and the Now hiring funnel (found
HIRE NOW, opened Contribute, pitches sent), for the last 7 days, 30 days or
all time.

The site sends anonymous counters to `POST /api/events` (`src/lib/stats.ts`,
`src/scripts/reading-stats.ts`). Each event (e.g. `unlock` ·
`sticker-familiar`) is sent once per browser; the API only adds 1 to that
day's total. No cookies, no reader ids, no IPs. Nothing is sent from previews,
from `npm run dev`, or when the browser has Do Not Track or Global Privacy
Control on. The events the API accepts are listed in `EVENTS` in `app.ts`;
to count something new, add it there and call `count(event, target)`.

## Attachments

Pitches can carry up to 5 files (JPG, PNG, WEBP, GIF, PDF, MP4, WEBM; 20 MB
each, 40 MB in total) and a link (e.g. a Google Drive folder). The type is
checked from the file's content, not its name. Files are stored with random
names in `/srv/engene-times/api-data/uploads` and only logged-in editors can
open them: in the admin panel images show as thumbnails, PDFs and videos open
in a new tab. Deleting a pitch deletes its files. When attachments reach
`UPLOADS_MAX_TOTAL_MB` in total (default 3000), new files are refused and
readers are asked to share a link instead.

## One-time server setup

```bash
ssh ubuntu@<server>

# 1. Folders: code (filled by the workflow) and database (never touched by deploys).
#    The container runs as uid 1000, so the database folder must belong to it.
sudo mkdir -p /srv/engene-times/api /srv/engene-times/api-data
sudo chown ubuntu:ubuntu /srv/engene-times/api
sudo chown 1000:1000 /srv/engene-times/api-data

# 2. Settings
nano /srv/engene-times/api/.env      # paste server/.env.example and fill IP_HASH_SALT
#    (openssl rand -hex 32 gives a good value)
```

3. **Caddy**: add the two `handle /api/* { reverse_proxy engene-api:8787 }`
   blocks from [`deploy/Caddyfile.example`](../deploy/Caddyfile.example) to the
   `engenetimes.com` and `preview.engenetimes.com` blocks in
   `/srv/caddy/Caddyfile` (before `file_server`), then reload Caddy:
   `docker exec caddy caddy reload --config /etc/caddy/Caddyfile`.
4. **First deploy**: push to `main` (or run _Deploy API_ from the Actions tab).
   The workflow uses the same secrets as the site deploy. The deploy user needs
   to run `docker` without sudo (it is in the `docker` group) and the server
   needs the `docker compose` plugin.
5. **Create the editor accounts** (asks for the password, minimum 12 characters):

   ```bash
   docker exec -it engene-api node src/cli.ts add-editor rio
   docker exec -it engene-api node src/cli.ts list-editors
   docker exec -it engene-api node src/cli.ts remove-editor <username>
   ```

   Running `add-editor` again for an existing name changes the password.

Check it works: `curl https://engenetimes.com/api/health` → `{"ok":true}`.

## Backups

```bash
docker exec engene-api node src/cli.ts backup
# → /srv/engene-times/api-data/engene-times-backup-YYYY-MM-DD.db

# Attachments are plain files: copy the folder too.
sudo tar czf ~/engene-uploads-$(date +%F).tgz -C /srv/engene-times/api-data uploads
```

## Previews

Preview pages call the same API, so a letter sent from a preview lands in the
real inbox, marked **sent from a preview**. Reject or delete those.

## Local development

```bash
cd server && npm install
cp .env.example .env    # then use the "local development" values at the bottom
npm run dev             # API on http://localhost:8787
npm test                # end-to-end tests with an in-memory database
npm run editor -- add-editor rio
```

In another terminal, `npm run dev` at the repository root: the site forwards
`/api` to the local API, so the wall, the Contribute form and `/admin` all work.

## Adding a new reader form

1. Add the kind (fields, limits, labels) in `server/src/kinds.ts`.
2. On the site, POST the form as JSON to `/api/submissions/<kind>` with
   `postJSON()` from `src/lib/api.ts`.

The admin panel shows the new tab on its own.
