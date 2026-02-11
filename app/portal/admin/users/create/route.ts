export const runtime = "nodejs";

import bcrypt from "bcrypt";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma";
import { requireAdminSession } from "../../accounts/_auth";

type Role = "STUDENT" | "TEACHER" | "SUPERVISOR" | "ADMIN";

type CreateUserBody = {
  role: Role;
  username: string;
  password: string;
  firstName?: string;
  lastName?: string;
  uniqueId?: string;
  grade?: number;
  classId?: string;
  homeAddressLine1?: string;
  homeAddressLine2?: string;
  cityOrVillage?: string;
  district?: string;
  province?: string;
  displayName?: string;
};

function jsonError(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

function safeTrim(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function isPrismaKnownError(err: unknown): err is Prisma.PrismaClientKnownRequestError {
  return err instanceof Prisma.PrismaClientKnownRequestError;
}

function uniqueErrorMessage(target: unknown): string {
  const fields = Array.isArray(target) ? target.map((t) => String(t)) : [];
  if (fields.includes("username")) return "Username already exists";
  if (fields.includes("uniqueId")) return "Unique ID already exists";
  if (fields.includes("studentId")) return "Student ID already exists";
  return "Unique constraint failed";
}

export async function POST(req: Request) {
  try {
    await requireAdminSession();
  } catch {
    return jsonError("Unauthorized", 401);
  }

  let bodyUnknown: unknown;
  try {
    bodyUnknown = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const body = bodyUnknown as Partial<CreateUserBody>;
  const role = body.role;
  if (role !== "STUDENT" && role !== "TEACHER" && role !== "SUPERVISOR" && role !== "ADMIN") {
    return jsonError("Invalid role", 400);
  }

  const username = safeTrim(body.username);
  const password = safeTrim(body.password);
  if (!username) return jsonError("Username is required", 400);
  if (password.length < 8) return jsonError("Password must be at least 8 characters", 400);

  const userExists = await prisma.user.findUnique({ where: { username }, select: { id: true } });
  if (userExists) return jsonError("Username already exists", 409);

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const user = await tx.user.create({
        data: { username, passwordHash, role },
        select: { id: true },
      });

      if (role === "STUDENT") {
        const firstName = safeTrim(body.firstName);
        const lastName = safeTrim(body.lastName);
        const uniqueId = safeTrim(body.uniqueId);
        const classId = safeTrim(body.classId);
        const homeAddressLine1 = safeTrim(body.homeAddressLine1);
        const homeAddressLine2 = safeTrim(body.homeAddressLine2);
        const cityOrVillage = safeTrim(body.cityOrVillage);
        const district = safeTrim(body.district);
        const province = safeTrim(body.province);
        const gradeNum = typeof body.grade === "number" ? body.grade : Number(body.grade);

        if (!firstName || !lastName || !uniqueId) {
          throw new Error("Missing required student fields");
        }
        if (!Number.isFinite(gradeNum) || gradeNum < 1 || gradeNum > 10) {
          throw new Error("Invalid grade");
        }
        if (!homeAddressLine1 || !cityOrVillage || !district || !province) {
          throw new Error("Missing required address fields");
        }
        if (!classId) {
          throw new Error("Class is required");
        }

        await tx.student.create({
          data: {
            userId: user.id,
            classId,
            studentId: uniqueId,
            uniqueId,
            firstName,
            lastName,
            grade: gradeNum,
            homeAddressLine1,
            homeAddressLine2: homeAddressLine2 || "",
            cityOrVillage,
            district,
            province,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        });
      } else if (role === "TEACHER") {
        const displayName = safeTrim(body.displayName);
        if (!displayName) throw new Error("Display name is required");
        await tx.teacher.create({ data: { userId: user.id, fullName: displayName } });
      } else if (role === "SUPERVISOR") {
        const displayName = safeTrim(body.displayName);
        if (!displayName) throw new Error("Display name is required");
        await tx.supervisor.create({ data: { userId: user.id, fullName: displayName } });
      }
    });
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "Missing required student fields") return jsonError(err.message, 400);
      if (err.message === "Invalid grade") return jsonError(err.message, 400);
      if (err.message === "Missing required address fields") return jsonError(err.message, 400);
      if (err.message === "Class is required") return jsonError(err.message, 400);
      if (err.message === "Display name is required") return jsonError(err.message, 400);
    }
    if (isPrismaKnownError(err) && err.code === "P2011") {
      const raw = err.meta?.target;
      const hint =
        typeof raw === "string" ? [raw] : Array.isArray(raw) ? raw.map((v) => String(v)) : [];
      if (hint.length > 0) {
        return NextResponse.json(
          { ok: false, message: "Missing required field(s)", hint },
          { status: 400 }
        );
      }
      console.error("Create user failed:", err);
      return NextResponse.json(
        { ok: false, message: "Missing required field(s)", code: err.code },
        { status: 400 }
      );
    }
    if (isPrismaKnownError(err) && err.code === "P2002") {
      return jsonError(uniqueErrorMessage(err.meta?.target), 409);
    }
    return jsonError("Failed to create account", 500);
  }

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
