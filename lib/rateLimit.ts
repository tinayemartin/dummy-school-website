type Bucket = {
  hits: number[];
};

type ReadonlyHeaders = Headers;

const globalForRateLimit = globalThis as unknown as {
  __rateLimit?: Map<string, Bucket>;
};

const store: Map<string, Bucket> =
  globalForRateLimit.__rateLimit ?? new Map<string, Bucket>();

if (!globalForRateLimit.__rateLimit) globalForRateLimit.__rateLimit = store;

export function getClientIpFromHeaders(
  headers: Headers | ReadonlyHeaders
): string {
  // Prefer proxy headers; fallback to unknown
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    // x-forwarded-for can contain multiple IPs "client, proxy1, proxy2"
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  // In local dev these may be absent
  return "unknown";
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): { ok: true } | { ok: false; retryAfterSeconds: number } {
  const now = Date.now();
  const windowStart = now - windowMs;

  const bucket = store.get(key) ?? { hits: [] };
  // keep only hits within window
  bucket.hits = bucket.hits.filter((t) => t > windowStart);

  if (bucket.hits.length >= limit) {
    const oldest = bucket.hits[0] ?? now;
    const retryAfterMs = oldest + windowMs - now;
    const retryAfterSeconds = Math.max(1, Math.ceil(retryAfterMs / 1000));
    store.set(key, bucket);
    return { ok: false, retryAfterSeconds };
  }

  bucket.hits.push(now);
  store.set(key, bucket);

  // light cleanup to avoid unbounded growth
  if (store.size > 5000) {
    // remove random older entries (cheap heuristic)
    let removed = 0;
    for (const [k, b] of store.entries()) {
      if (removed > 500) break;
      if (b.hits.length === 0) {
        store.delete(k);
        removed++;
      }
    }
  }

  return { ok: true };
}
