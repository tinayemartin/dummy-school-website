export const runtime = "nodejs";

import { getClientIpFromHeaders, rateLimit } from "../../../../../lib/rateLimit";
import bcrypt from "bcrypt";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma";
import { requireAdminSession } from "../_auth";
import {
  CsvError,
  getRequiredIndexMap,
  parseCsv,
  mustGet,
  optGet,
  assertRowHasEnoughColumns
} from "../_csv";

type Report = {
  fileName: string;
  totalRows: number;
  created: number;
  skipped: number;
  errors: CsvError[];
};

const REQUIRED = [
  "uniqueid",
  "studentid",
  "firstname",
  "lastname",
  "grade",
  "classname",
  "homeaddressline1",
  "homeaddressline2",
  "cityorvillage",
  "district",
  "province",
  "username",
  "password"
] as const;

// Hard limits (safe + non-breaking)
const MAX_FILES = 10;
const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2MB per CSV
const MAX_ROWS_PER_FILE = 5000;

export async function POST(req: Request) {
  await requireAdminSession();
  const ip = getClientIpFromHeaders(req.headers);
  const rl = rateLimit(`admin:upload:students:${ip}`, 20, 10 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, error: `Too many uploads. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File);

  if (files.length === 0) {
    return NextResponse.json(
      { ok: false, error: "No files uploaded. Field name must be 'files'." },
      { status: 400 }
    );
  }

  if (files.length > MAX_FILES) {
    return NextResponse.json(
      { ok: false, error: `Too many files. Max ${MAX_FILES} files at a time.` },
      { status: 400 }
    );
  }

  const reports: Report[] = [];

  for (const file of files) {
    const rep: Report = {
      fileName: file.name,
      totalRows: 0,
      created: 0,
      skipped: 0,
      errors: []
    };

    if (file.size > MAX_FILE_BYTES) {
      rep.errors.push({
        row: 1,
        message: `File too large (${Math.ceil(file.size / 1024)}KB). Max allowed is ${Math.ceil(
          MAX_FILE_BYTES / 1024
        )}KB.`
      });
      reports.push(rep);
      continue;
    }

    const text = await file.text();
    const { header, rows } = parseCsv(text);

    rep.totalRows = rows.length;

    if (header.length === 0 || rows.length === 0) {
      rep.errors.push({ row: 1, message: "Empty CSV or missing rows." });
      reports.push(rep);
      continue;
    }

    if (rows.length > MAX_ROWS_PER_FILE) {
      rep.errors.push({
        row: 1,
        message: `Too many rows (${rows.length}). Max allowed per file is ${MAX_ROWS_PER_FILE}.`
      });
      reports.push(rep);
      continue;
    }

    const idx = getRequiredIndexMap(header, REQUIRED as unknown as string[]);
    const missingHeaders = Object.entries(idx)
      .filter(([, v]) => v < 0)
      .map(([k]) => k);

    if (missingHeaders.length > 0) {
      rep.errors.push({
        row: 1,
        message: `Missing headers: ${missingHeaders.join(", ")}. Use the template download.`
      });
      reports.push(rep);
      continue;
    }

    // header is row 1, first data row is row 2
    for (let i = 0; i < rows.length; i++) {
      const rowNum = i + 2;
      const row = rows[i];

      try {
        assertRowHasEnoughColumns(row, header.length, rowNum);

        const uniqueId = mustGet(row, idx.uniqueid, "uniqueid");
        const studentId = mustGet(row, idx.studentid, "studentid");
        const firstName = mustGet(row, idx.firstname, "firstname");
        const lastName = mustGet(row, idx.lastname, "lastname");
        const gradeStr = mustGet(row, idx.grade, "grade");
        const className = mustGet(row, idx.classname, "classname");
        const homeAddressLine1 = mustGet(row, idx.homeaddressline1, "homeaddressline1");
        const homeAddressLine2 = optGet(row, idx.homeaddressline2) || null;
        const cityOrVillage = mustGet(row, idx.cityorvillage, "cityorvillage");
        const district = mustGet(row, idx.district, "district");
        const province = mustGet(row, idx.province, "province");
        const username = mustGet(row, idx.username, "username");
        const password = mustGet(row, idx.password, "password");

        const grade = Number(gradeStr);
        if (!Number.isFinite(grade) || grade < 1 || grade > 10) {
          throw new Error(`Invalid grade '${gradeStr}'. Expected a number like 1..10.`);
        }

        // Prevent duplicates early
        const [userExists, studentUniqueExists, studentIdExists] = await Promise.all([
          prisma.user.findUnique({ where: { username }, select: { id: true } }),
          prisma.student.findUnique({ where: { uniqueId }, select: { id: true } }),
          prisma.student.findUnique({ where: { studentId }, select: { id: true } })
        ]);

        if (userExists) throw new Error(`Username '${username}' already exists.`);
        if (studentUniqueExists) throw new Error(`uniqueid '${uniqueId}' already exists.`);
        if (studentIdExists) throw new Error(`studentid '${studentId}' already exists.`);

        // Class must exist or be created
        const existingClass = await prisma.class.findUnique({
          where: { name: className },
          select: { id: true, grade: true }
        });

        let classId: string;

        if (!existingClass) {
          const createdClass = await prisma.class.create({
            data: { name: className, grade },
            select: { id: true }
          });
          classId = createdClass.id;
        } else {
          if (existingClass.grade !== grade) {
            throw new Error(
              `Class '${className}' exists with grade ${existingClass.grade}, but CSV says ${grade}.`
            );
          }
          classId = existingClass.id;
        }

        const passwordHash = await bcrypt.hash(password, 10);

        await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
          const user = await tx.user.create({
            data: { username, passwordHash, role: "STUDENT" },
            select: { id: true }
          });

          await tx.student.create({
            data: {
              userId: user.id,
              classId,
              grade,
              studentId,
              uniqueId,
              firstName,
              lastName,
              homeAddressLine1,
              homeAddressLine2,
              cityOrVillage,
              district,
              province
            }
          });
        });

        rep.created += 1;
      } catch (e) {
        rep.errors.push({
          row: rowNum,
          message: e instanceof Error ? e.message : "Unknown error"
        });
        rep.skipped += 1;
      }
    }

    reports.push(rep);
  }

  return NextResponse.json({ ok: true, reports });
}
