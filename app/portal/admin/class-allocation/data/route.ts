export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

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

export async function GET() {
  const jar = await cookies();
  const role = getRole(jar.get("session")?.value);

  if (role !== "ADMIN") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [classes, teachers, students] = await Promise.all([
    prisma.class.findMany({
      orderBy: [{ grade: "asc" }, { name: "asc" }],
      select: { id: true, name: true, grade: true },
    }),
    prisma.teacher.findMany({
      orderBy: { fullName: "asc" },
      select: {
        id: true,
        fullName: true,
        classId: true,
        class: { select: { id: true, name: true, grade: true } },
      },
    }),
    prisma.student.findMany({
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      take: 2000,
      select: {
        id: true,
        uniqueId: true,
        studentId: true,
        firstName: true,
        lastName: true,
        grade: true,
        classId: true,
        class: { select: { id: true, name: true, grade: true } },
      },
    }),
  ]);

  return NextResponse.json({ ok: true, classes, teachers, students });
}
