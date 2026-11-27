/**
 * Build an internal URL that respects the base path.
 *
 * In production BASE_URL is "/", in a branch preview it is "/<branch-slug>/".
 * Always use this helper for internal links and public assets instead of
 * hard-coding "/something", or the link will escape the preview folder.
 *
 *   url()                 -> "/"            or "/my-branch/"
 *   url('collection')     -> "/collection"  or "/my-branch/collection"
 *   url('issues/01#x')    -> "/issues/01#x" or "/my-branch/issues/01#x"
 */
export function url(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
  const clean = path.replace(/^\/+/, '');
  return clean ? `${base}/${clean}` : `${base}/`;
}

/** Preview info injected by the preview workflow at build time (undefined in production). */
export const preview = {
  branch: import.meta.env.PUBLIC_PREVIEW_BRANCH as string | undefined,
  sha: import.meta.env.PUBLIC_PREVIEW_SHA as string | undefined,
};
