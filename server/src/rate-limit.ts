/**
 * Tiny in-memory rate limiter (one API process, so memory is enough).
 * `hit(key)` returns false once `max` hits happened within `windowMs`.
 */
export function rateLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return {
    hit(key: string): boolean {
      const t = Date.now();
      const recent = (hits.get(key) ?? []).filter((at) => t - at < windowMs);
      recent.push(t);
      hits.set(key, recent);
      if (hits.size > 10_000) {
        // Forget idle keys so the map cannot grow forever.
        for (const [k, v] of hits) if (t - v[v.length - 1]! >= windowMs) hits.delete(k);
      }
      return recent.length <= max;
    },
  };
}
