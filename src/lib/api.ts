/**
 * Where the site reaches the API (server/). In production and previews Caddy
 * forwards /api/* on the same domain to the API container; `npm run dev`
 * forwards it to a local API on :8787 (see astro.config.mjs).
 * PUBLIC_API_URL overrides it, e.g. to point a local build at another API.
 */
export const API_BASE = (import.meta.env.PUBLIC_API_URL ?? '/api').replace(/\/$/, '');

/** POST JSON to the API. Resolves with the parsed body, or throws an Error with a readable message. */
export async function postJSON<T = unknown>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Could not reach ENGENE TIMES. Check your connection and try again.');
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error ?? 'Something went wrong. Please try again later.');
  return data as T;
}

/** POST a form with files (multipart/form-data). Same results and errors as postJSON. */
export async function postForm<T = unknown>(path: string, form: FormData): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      credentials: 'same-origin',
      body: form,
    });
  } catch {
    throw new Error('Could not reach ENGENE TIMES. Check your connection and try again.');
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (res.status === 413) throw new Error(data.error ?? 'The files are too large.');
  if (!res.ok) throw new Error(data.error ?? 'Something went wrong. Please try again later.');
  return data as T;
}
