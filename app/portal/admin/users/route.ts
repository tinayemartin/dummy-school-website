export const runtime = "nodejs";

import bcrypt from "bcrypt";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma";
import { requireAdminSession } from "../accounts/_auth";
import { z } from "zod";
import { getClientIpFromHeaders, rateLimit } from "../../../../lib/rateLimit";

function jsonError(message: string, status = 400) {
  return NextResponse.json({ ok: false, message }, { status });
}

const roleParamSchema = z.enum(["ALL", "ADMIN", "SUPERVISOR", "TEACHER", "STUDENT"]);
const pageSchema = z.preprocess((v) => Number(v), z.number().int().min(1)).catch(1);
const pageSizeSchema = z.preprocess((v) => Number(v), z.number().int().min(1).max(100)).catch(25);

const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(50, "Username too long")
  .regex(/^[a-zA-Z0-9._-]+$/, "Username can only contain letters, numbers, dot, underscore, dash");

const passwordSchema = z.string().min(6, "Password too short (min 6)").max(100, "Password too long");

const postBodySchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("updateUsername"), userId: z.string().min(1), username: usernameSchema }),
  z.object({ op: z.literal("resetPassword"), userId: z.string().min(1), newPassword: passwordSchema }),
  z.object({ op: z.literal("deleteUser"), userId: z.string().min(1) }),
  z.object({ op: z.literal("bulkDelete"), userIds: z.array(z.string().min(1)).min(1, "No users selected") }),
  z.object({
    op: z.literal("bulkResetPassword"),
    userIds: z.array(z.string().min(1)).min(1, "No users selected"),
    newPassword: passwordSchema,
  }),
]);

async function isLastAdmin(userIdToDelete: string): Promise<boolean> {
  const admins = await prisma.user.count({ where: { role: "ADMIN" } });
  if (admins <= 1) {
    const isAdmin = await prisma.user.findUnique({
      where: { id: userIdToDelete },
      select: { role: true },
    });
    return isAdmin?.role === "ADMIN";
  }
  return false;
}

async function deleteUserWithProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!user) return;

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    if (user.role === "STUDENT") {
      await tx.student.deleteMany({ where: { userId } });
    } else if (user.role === "TEACHER") {
      await tx.teacher.deleteMany({ where: { userId } });
    } else if (user.role === "SUPERVISOR") {
      await tx.supervisor.deleteMany({ where: { userId } });
    }
    await tx.user.delete({ where: { id: userId } });
  });
}

export async function GET(req: Request) {
  await requireAdminSession();

  // Rate limit GET listing too (prevents scraping)
  const ip = getClientIpFromHeaders(req.headers);
  const rl = rateLimit(`admin:users:get:${ip}`, 120, 10 * 60 * 1000);
  if (!rl.ok) {
    return jsonError(`Too many requests. Try again in ${rl.retryAfterSeconds}s.`, 429);
  }

  const { searchParams } = new URL(req.url);

  const roleRaw = (searchParams.get("role") ?? "ALL").toUpperCase();
  const roleParsed = roleParamSchema.safeParse(roleRaw);
  if (!roleParsed.success) return jsonError("Invalid role parameter.", 400);

  const q = (searchParams.get("q") ?? "").trim().slice(0, 80);
  const page = pageSchema.parse(searchParams.get("page") ?? "1");
  const pageSize = pageSizeSchema.parse(searchParams.get("pageSize") ?? "25");
  const skip = (page - 1) * pageSize;

  const role = roleParsed.data;
  const roleFilter =
    role === "ALL"
      ? {}
      : {
          role: role as "ADMIN" | "SUPERVISOR" | "TEACHER" | "STUDENT",
        };

  const where =
    q.length === 0
      ? roleFilter
      : {
          ...roleFilter,
          OR: [
            { username: { contains: q, mode: "insensitive" as const } },
            { student: { uniqueId: { contains: q, mode: "insensitive" as const } } },
            { student: { firstName: { contains: q, mode: "insensitive" as const } } },
            { student: { lastName: { contains: q, mode: "insensitive" as const } } },
          ],
        };

  const total = await prisma.user.count({ where });

  const items = await prisma.user.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip,
    take: pageSize,
    select: {
      id: true,
      username: true,
      role: true,
      createdAt: true,
      student: {
        select: {
          uniqueId: true,
          studentId: true,
          firstName: true,
          lastName: true,
          grade: true,
          class: { select: { name: true } },
        },
      },
      teacher: {
        select: {
          fullName: true,
          class: { select: { name: true } },
        },
      },
      supervisor: {
        select: { fullName: true },
      },
    },
  });

  const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize);

  return NextResponse.json({ items, total, page, pageSize, totalPages });
}

export async function POST(req: Request) {
  const session = await requireAdminSession();

  // Rate limit mutations (important)
  const ip = getClientIpFromHeaders(req.headers);
  const rl = rateLimit(`admin:users:mutate:${ip}`, 60, 10 * 60 * 1000);
  if (!rl.ok) {
    return jsonError(`Too many requests. Try again in ${rl.retryAfterSeconds}s.`, 429);
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return jsonError("Invalid JSON body.");
  }

  const parsed = postBodySchema.safeParse(raw);
  if (!parsed.success) {
    return jsonError(parsed.error.issues.map((i) => i.message).join("; "));
  }

  const body = parsed.data;

  const isSelf = (userId: string) => userId === session.id;

  if (body.op === "updateUsername") {
    const exists = await prisma.user.findUnique({ where: { username: body.username }, select: { id: true } });
    if (exists && exists.id !== body.userId) return jsonError("Username already exists.");

    await prisma.user.update({
      where: { id: body.userId },
      data: { username: body.username },
    });

    return NextResponse.json({ ok: true });
  }

  if (body.op === "resetPassword") {
    const passwordHash = await bcrypt.hash(body.newPassword, 10);

    await prisma.user.update({
      where: { id: body.userId },
      data: { passwordHash },
    });

    return NextResponse.json({ ok: true });
  }

  if (body.op === "deleteUser") {
    if (isSelf(body.userId)) return jsonError("You cannot delete your own admin account.");
    if (await isLastAdmin(body.userId)) return jsonError("You cannot delete the last admin account.");

    await deleteUserWithProfile(body.userId);
    return NextResponse.json({ ok: true });
  }

  if (body.op === "bulkDelete") {
    const ids = Array.from(new Set(body.userIds)).filter(Boolean);

    if (ids.includes(session.id)) return jsonError("You cannot delete your own admin account.");
    for (const id of ids) {
      if (await isLastAdmin(id)) {
        return jsonError("Bulk delete includes the last admin. Remove that admin and try again.");
      }
    }

    for (const id of ids) {
      await deleteUserWithProfile(id);
    }

    return NextResponse.json({ ok: true });
  }

  if (body.op === "bulkResetPassword") {
    const ids = Array.from(new Set(body.userIds)).filter(Boolean);
    const passwordHash = await bcrypt.hash(body.newPassword, 10);

    await prisma.user.updateMany({
      where: { id: { in: ids } },
      data: { passwordHash },
    });

    return NextResponse.json({ ok: true });
  }

  return jsonError("Unknown operation.");
}
