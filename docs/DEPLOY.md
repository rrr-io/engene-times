# Deploy

The site is static. GitHub Actions builds it and copies the files to the server
with `rsync` over SSH; Caddy (running in Docker on the shared `web` network)
serves them, like the other sites on the server.

| Push to…         | Workflow                | Server folder                                      | URL                                                       |
| ---------------- | ----------------------- | -------------------------------------------------- | --------------------------------------------------------- |
| `main`           | `deploy-production.yml` | `/srv/engene-times/site`                           | `https://engenetimes.com`                        |
| any other branch | `deploy-preview.yml`    | `/srv/engene-times-previews/<branch-slug>`         | `https://preview.engenetimes.com/<branch-slug>/` |
| branch deleted   | `cleanup-preview.yml`   | removes `/srv/engene-times-previews/<branch-slug>` | —                                                         |

The domains above are defaults. Change them with repository variables (below)
and in the Caddyfile.

## How previews work

- The branch name becomes a slug: `feature/Members-Spotlight` → `feature-members-spotlight`
  (`.github/scripts/branch-slug.sh`; only `a-z 0-9 -` survive).
- The preview is built with `BASE_PATH=/<slug>/`, so every link and asset stays
  inside that folder. This is why all internal links must use `url()` from
  `src/lib/url.ts`.
- Preview builds also set `PUBLIC_PREVIEW_BRANCH` and `PUBLIC_PREVIEW_SHA`:
  the site shows a red "Preview of branch …" banner, adds `noindex`, and
  includes `draft` issues so unreleased issues can be reviewed.
- The preview root (`https://preview.engenetimes.com/`) lists every
  live preview folder.
- A new push to the same branch cancels the running build and replaces the preview.

## One-time setup

### 1. DNS

Point these hostnames at the server (A/AAAA records): `engenetimes.com`,
`www.engenetimes.com` (redirects to the main domain) and `preview.engenetimes.com`.
Caddy gets the HTTPS certificates automatically.

### 2. Server folders

```bash
ssh ubuntu@<server>
sudo mkdir -p /srv/engene-times/site /srv/engene-times-previews
sudo chown -R ubuntu:ubuntu /srv/engene-times /srv/engene-times-previews
```

### 3. Caddy

Append the two blocks from [`deploy/Caddyfile.example`](../deploy/Caddyfile.example)
to `/srv/caddy/Caddyfile`, then reload Caddy the same way as for the other sites, e.g.:

```bash
docker exec caddy caddy reload --config /etc/caddy/Caddyfile
```

(Use the config path your `caddy` container is started with.)

To password-protect previews, uncomment the `basic_auth` block and paste a hash
from `docker exec caddy caddy hash-password`.

### 4. Deploy key

Create a key used only by GitHub Actions:

```bash
ssh-keygen -t ed25519 -C "engene-times deploy" -f engene_times_deploy -N ""
# on the server, allow it for the deploy user:
cat engene_times_deploy.pub >> ~/.ssh/authorized_keys
```

### 5. GitHub repository settings

**Settings → Secrets and variables → Actions**

| Name              | Type     | Value                                           |
| ----------------- | -------- | ----------------------------------------------- |
| `SSH_HOST`        | secret   | Server hostname or IP                           |
| `SSH_USER`        | secret   | `ubuntu`                                        |
| `SSH_PRIVATE_KEY` | secret   | Contents of `engene_times_deploy` (private key) |
| `SSH_PORT`        | variable | Only if SSH is not on port 22                   |
| `PROD_DOMAIN`     | variable | e.g. `engenetimes.com`                 |
| `PREVIEW_DOMAIN`  | variable | e.g. `preview.engenetimes.com`         |

If your other repositories use different secret names, rename them here and in
`.github/workflows/*.yml` + `.github/actions/setup-ssh/action.yml`.

**Settings → Environments**: the workflows create `production` and `preview`
automatically. Optionally add protection rules to `production`
(e.g. required reviewers).

**Settings → Branches**: protect `main` (require a pull request and the
"Deploy preview" check to pass) so nothing reaches the live site without a
reviewed preview.

## Resource notes

- Builds run on GitHub's runners, not on the server. The server only receives
  static files, so previews cost disk space (a few MB each) but no CPU or RAM.
- Previews are removed when their branch is deleted. Enable
  **Settings → General → Automatically delete head branches** so merged
  branches clean up after themselves.

## Manual deploy / rollback

- Re-run the latest successful "Deploy production" workflow, or use
  **Actions → Deploy production → Run workflow** on any commit of `main`.
- To roll back, revert the bad commit on `main`; the deploy runs again.
