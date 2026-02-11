export function getClientIp(req: Request): string {
  // In production behind a proxy, x-forwarded-for may contain a list.
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim();
  // Fallback - Request does not expose socket IP in Next route handlers.
  return "unknown";
}

/**
 * Basic same-origin guard for POST/PUT/PATCH/DELETE.
 * If Origin is absent (some clients), we allow.
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;

  const host = req.headers.get("host");
  if (!host) return true;

  try {
    const originUrl = new URL(origin);
    return originUrl.host === host;
  } catch {
    return false;
  }
}
