#!/usr/bin/env bash
# Turns a branch name into a safe folder / URL segment.
#   feature/Members-Spotlight  ->  feature-members-spotlight
# Only [a-z0-9-] survive, so the result can never escape the previews folder.
set -euo pipefail
branch="${1:?usage: branch-slug.sh <branch>}"
slug="$(printf '%s' "$branch" \
  | tr '[:upper:]' '[:lower:]' \
  | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//' \
  | cut -c1-48 \
  | sed -E 's/-+$//')"
printf '%s\n' "${slug:-branch}"
