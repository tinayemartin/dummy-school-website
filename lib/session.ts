import crypto from "crypto";

export type Role = "ADMIN" | "SUPERVISOR" | "TEACHER" | "STUDENT";

export type SessionPayload = {
  id: string;
  role: Role;
  /** unix epoch seconds */
  exp: number;
};

function getSecret(): string {
  // Dev-friendly default so the app runs locally without extra setup.
  // IMPORTANT: Set SESSION_SECRET in production.
  return process.env.SESSION_SECRET || "dev-secret-change-me";
}

function base64urlEncode(input: Buffer | string): string {
  const b = Buffer.isBuffer(input) ? input : Buffer.from(input, "utf8");
  return b
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64urlDecode(input: string): string {
  const b64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
  return Buffer.from(b64 + pad, "base64").toString("utf8");
}

function hmacSha256(data: string): string {
  return crypto.createHmac("sha256", getSecret()).update(data).digest("hex");
}

/**
 * Encode a signed session token that can be stored in a cookie.
 * Format: base64url(json).hexsig
 */
export function encodeSession(payload: SessionPayload): string {
  const json = JSON.stringify(payload);
  const b64 = base64urlEncode(json);
  const sig = hmacSha256(b64);
  return `${b64}.${sig}`;
}

export function safeDecodeSession(raw: string | undefined): SessionPayload | null {
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  if (!b64 || !sig) return null;

  const expected = hmacSha256(b64);
  // constant-time compare
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(base64urlDecode(b64)) as Partial<SessionPayload>;
    if (!parsed.id || !parsed.role || !parsed.exp) return null;
    if (typeof parsed.id !== "string") return null;
    if (typeof parsed.exp !== "number") return null;
    if (parsed.exp <= Math.floor(Date.now() / 1000)) return null;
    if (!["ADMIN", "SUPERVISOR", "TEACHER", "STUDENT"].includes(parsed.role)) return null;
    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

export function safeSession(raw: string | undefined): { id: string; role: Role } | null {
  const decoded = safeDecodeSession(raw);
  if (!decoded) return null;
  return { id: decoded.id, role: decoded.role };
}

export function safeRole(raw: string | undefined): Role | null {
  const decoded = safeDecodeSession(raw);
  return decoded?.role ?? null;
}
