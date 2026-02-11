import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "../accounts/_auth";
import { Subject } from "@/generated/prisma";

export const runtime = "nodejs";

// CSV header expected:
// uniqueid, maths, eng, ind, st, ss, pea, position, term

const RowSchema = z.object({
  uniqueid: z.string().min(1),
  maths: z.string().optional().default(""),
  eng: z.string().optional().default(""),
  ind: z.string().optional().default(""),
  st: z.string().optional().default(""),
  ss: z.string().optional().default(""),
  pea: z.string().optional().default(""),
  position: z.coerce.number().int().nonnegative().optional().default(0),
  term: z.coerce.number().int().min(1).max(3),
});

type ParsedRow = z.infer<typeof RowSchema>;
type SubjectKey = "maths" | "eng" | "ind" | "st" | "ss" | "pea";

const SUBJECT_MAP: Record<SubjectKey, Subject> = {
  maths: Subject.MATHEMATICS,
  eng: Subject.ENGLISH_LANGUAGE,
  ind: Subject.INDIGENOUS_LANGUAGE,
  st: Subject.SCIENCE_AND_TECHNOLOGY,
  ss: Subject.SOCIAL_SCIENCE,
  pea: Subject.PHYSICAL_EDUCATION_AND_ARTS,
};

// --- Minimal CSV parser
function parseCsv(text: string): Array<Record<string, string>> {
  const lines = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase());

  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = (cells[i] ?? "").trim();
    });
    return obj;
  });
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];

    if (ch === '"' && (i === 0 || line[i - 1] !== "\\")) {
      inQuotes = !inQuotes;
      continue;
    }
    if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  out.push(cur);

  return out.map((s) => s.replace(/\\"/g, '"').trim());
}

function cleanMark(v: string): string {
  const s = String(v ?? "").trim();
  if (s === "") return "";
  const n = Number(s);
  if (!Number.isFinite(n)) return "";
  const bounded = Math.max(0, Math.min(100, Math.round(n)));
  return String(bounded);
}

type TermPatch =
  | { term1: string; term1Position: number }
  | { term2: string; term2Position: number }
  | { term3: string; term3Position: number };

function termPatch(term: 1 | 2 | 3, mark: string, position: number): TermPatch {
  const m = cleanMark(mark);

  if (term === 1) return { term1: m, term1Position: position };
  if (term === 2) return { term2: m, term2Position: position };
  return { term3: m, term3Position: position };
}

function baseCreate(studentId: string, subject: Subject) {
  return {
    studentId,
    subject,
    term1: "",
    term2: "",
    term3: "",
    term1Position: 0,
    term2Position: 0,
    term3Position: 0,
  };
}

export async function POST(request: Request) {
  await requireAdminSession();

  const form = await request.formData();
  const file = form.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { ok: false, message: "Missing CSV file (field name must be 'file')" },
      { status: 400 }
    );
  }

  const csvText = await file.text();
  const rawRows = parseCsv(csvText);

  if (rawRows.length === 0) {
    return NextResponse.json(
      { ok: false, message: "CSV appears empty (no data rows found)" },
      { status: 400 }
    );
  }

  const parsedRows: ParsedRow[] = [];
  const errors: Array<{ row: number; message: string }> = [];

  for (let i = 0; i < rawRows.length; i++) {
    const rowNo = i + 2; // header is line 1
    const parsed = RowSchema.safeParse(rawRows[i]);
    if (!parsed.success) {
      errors.push({
        row: rowNo,
        message: parsed.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; "),
      });
      continue;
    }
    parsedRows.push(parsed.data);
  }

  if (parsedRows.length === 0) {
    return NextResponse.json({ ok: false, message: "No valid rows found.", errors }, { status: 400 });
  }

  const term = parsedRows[0].term as 1 | 2 | 3;

  // Enforce same term per upload
  for (const r of parsedRows) {
    if (r.term !== term) {
      return NextResponse.json(
        { ok: false, message: "All rows must have the same 'term' in one upload.", errors },
        { status: 400 }
      );
    }
  }

  // Batch lookup students by uniqueId -> Student.id
  const uniqueIds = Array.from(new Set(parsedRows.map((r) => r.uniqueid.trim()).filter(Boolean)));

  const students = await prisma.student.findMany({
    where: { uniqueId: { in: uniqueIds } },
    select: { id: true, uniqueId: true },
  });

  const idByUnique = new Map<string, string>(students.map((s) => [s.uniqueId, s.id]));

  const ops: Array<ReturnType<typeof prisma.resultRow.upsert>> = [];

  for (let i = 0; i < parsedRows.length; i++) {
    const rowNo = i + 2;
    const r = parsedRows[i];

    const uniqueId = r.uniqueid.trim();
    const studentId = idByUnique.get(uniqueId);

    if (!studentId) {
      errors.push({ row: rowNo, message: `Student not found for uniqueid "${uniqueId}"` });
      continue;
    }

    const position = r.position ?? 0;

    const keys = Object.keys(SUBJECT_MAP) as SubjectKey[];
    for (const k of keys) {
      const subject = SUBJECT_MAP[k];
      const mark = (r[k] ?? "").trim();

      ops.push(
        prisma.resultRow.upsert({
          where: {
            studentId_subject: {
              studentId,
              subject,
            },
          },
          update: termPatch(term, mark, position),
          create: {
            ...baseCreate(studentId, subject),
            ...termPatch(term, mark, position),
          },
        })
      );
    }
  }

  if (ops.length > 0) {
    await prisma.$transaction(ops);
  }

  return NextResponse.json(
    {
      ok: true,
      term,
      processedRows: parsedRows.length,
      writtenSubjects: ops.length,
      errors,
    },
    { status: 200 }
  );
}
