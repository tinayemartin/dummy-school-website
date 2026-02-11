import bcrypt from "bcrypt";
import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getClientIpFromHeaders, rateLimit } from "@/lib/rateLimit";

type Role = "ADMIN" | "SUPERVISOR" | "TEACHER" | "STUDENT";
type Session = { id: string; role: Role };

type ChangePasswordBody = {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
};

function safeSession(raw: string | undefined): Session | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { id?: string; role?: Role };
    if (!parsed?.id || !parsed?.role) return null;
    return { id: parsed.id, role: parsed.role };
  } catch {
    return null;
  }
}

function jsonError(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

function isDevOrLocal(ip: string): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return ip === "unknown" || ip === "127.0.0.1" || ip === "::1";
}

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const session = safeSession(cookieStore.get("session")?.value);
  if (!session) return jsonError("Unauthorized", 401);

  const h = await headers();
  const ip = getClientIpFromHeaders(h);
  if (!isDevOrLocal(ip)) {
    const rl = rateLimit(`change-password:${ip}:${session.id}`, 10, 10 * 60 * 1000);
    if (!rl.ok) {
      return jsonError(`Too many requests. Try again in ${rl.retryAfterSeconds}s.`, 429);
    }
  }

  let bodyUnknown: unknown;
  try {
    bodyUnknown = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const body = bodyUnknown as Partial<ChangePasswordBody>;
  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  const confirmNewPassword =
    typeof body.confirmNewPassword === "string" ? body.confirmNewPassword : "";

  if (!currentPassword || !newPassword || !confirmNewPassword) {
    return jsonError("All password fields are required", 400);
  }
  if (newPassword.length < 8) {
    return jsonError("New password must be at least 8 characters", 400);
  }
  if (newPassword !== confirmNewPassword) {
    return jsonError("Passwords do not match", 400);
  }

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { id: true, passwordHash: true },
  });
  if (!user) return jsonError("Invalid credentials", 401);

  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) return jsonError("Invalid credentials", 401);

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });

  return NextResponse.json({ ok: true });
}

export async function GET() {
  return jsonError("Method Not Allowed", 405);
}

export async function PUT() {
  return jsonError("Method Not Allowed", 405);
}

export async function DELETE() {
  return jsonError("Method Not Allowed", 405);
}
