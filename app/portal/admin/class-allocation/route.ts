export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { getClientIpFromHeaders, rateLimit } from "../../../../lib/rateLimit";

type Role = "ADMIN" | "SUPERVISOR" | "TEACHER" | "STUDENT";

function getRole(raw: string | undefined): Role | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { role?: Role };
    return parsed.role ?? null;
  } catch {
    return null;
  }
}

const actionSchema = z.enum(["createClass", "deleteClass", "assignTeacher", "assignStudent"]);

const createClassSchema = z.object({
  name: z.string().min(1, "Class name is required").max(64, "Class name is too long"),
  grade: z.preprocess(
    (v) => Number(v),
    z.number().int("Grade must be a whole number").min(1).max(10)
  ),
});

const deleteClassSchema = z.object({
  classId: z.string().min(1, "classId is required"),
});

const assignTeacherSchema = z.object({
  teacherId: z.string().min(1, "teacherId is required"),
  classId: z.union([z.string().min(1), z.null()]),
});

const assignStudentSchema = z.object({
  studentId: z.string().min(1, "studentId is required"),
  classId: z.union([z.string().min(1), z.null()]),
});

export async function POST(req: Request) {
  const jar = await cookies();
  const role = getRole(jar.get("session")?.value);
  if (role !== "ADMIN") return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  // Rate limit for mutation endpoint
  const ip = getClientIpFromHeaders(req.headers);
  const rl = rateLimit(`admin:class-allocation:${ip}`, 60, 10 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const url = new URL(req.url);
  const actionRaw = url.searchParams.get("action");
  const actionParsed = actionSchema.safeParse(actionRaw);
  if (!actionParsed.success) {
    return NextResponse.json({ ok: false, error: "Missing or invalid action" }, { status: 400 });
  }
  const action = actionParsed.data;

  let bodyUnknown: unknown;
  try {
    bodyUnknown = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  // CREATE CLASS
  if (action === "createClass") {
    const parsed = createClassSchema.safeParse(bodyUnknown);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") },
        { status: 400 }
      );
    }

    const { name, grade } = parsed.data;

    try {
      const created = await prisma.class.create({
        data: { name: name.trim(), grade },
        select: { id: true, name: true, grade: true },
      });
      return NextResponse.json({ ok: true, created });
    } catch {
      return NextResponse.json({ ok: false, error: `Class name "${name}" already exists.` }, { status: 400 });
    }
  }

  // DELETE CLASS
  if (action === "deleteClass") {
    const parsed = deleteClassSchema.safeParse(bodyUnknown);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") },
        { status: 400 }
      );
    }

    const { classId } = parsed.data;

    const exists = await prisma.class.findUnique({ where: { id: classId }, select: { id: true } });
    if (!exists) return NextResponse.json({ ok: false, error: "Class not found" }, { status: 404 });

    await prisma.class.delete({ where: { id: classId } });
    return NextResponse.json({ ok: true });
  }

  // ASSIGN TEACHER -> CLASS (or unassign with null)
  if (action === "assignTeacher") {
    const parsed = assignTeacherSchema.safeParse(bodyUnknown);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") },
        { status: 400 }
      );
    }

    const { teacherId, classId } = parsed.data;

    await prisma.teacher.update({
      where: { id: teacherId },
      data: { classId },
    });

    return NextResponse.json({ ok: true });
  }

  // ASSIGN STUDENT -> CLASS (or unassign with null)
  if (action === "assignStudent") {
    const parsed = assignStudentSchema.safeParse(bodyUnknown);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") },
        { status: 400 }
      );
    }

    const { studentId, classId } = parsed.data;

    await prisma.student.update({
      where: { id: studentId },
      data: { classId },
    });

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
}
