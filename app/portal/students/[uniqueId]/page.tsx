import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Subject } from "@/generated/prisma";

type Role = "ADMIN" | "SUPERVISOR" | "TEACHER" | "STUDENT";

function safeSession(raw: string | undefined): { id: string; role: Role } | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { id?: string; role?: Role };
    if (!parsed?.id || !parsed?.role) return null;
    return { id: parsed.id, role: parsed.role };
  } catch {
    return null;
  }
}

const SUBJECT_ORDER: Subject[] = [
  "MATHEMATICS",
  "ENGLISH_LANGUAGE",
  "INDIGENOUS_LANGUAGE",
  "SCIENCE_AND_TECHNOLOGY",
  "SOCIAL_SCIENCE",
  "PHYSICAL_EDUCATION_AND_ARTS",
];

const SUBJECT_LABELS: Record<Subject, string> = {
  MATHEMATICS: "Mathematics",
  ENGLISH_LANGUAGE: "English Language",
  INDIGENOUS_LANGUAGE: "Indigenous Language",
  SCIENCE_AND_TECHNOLOGY: "Science and Technology",
  SOCIAL_SCIENCE: "Social Science",
  PHYSICAL_EDUCATION_AND_ARTS: "Physical Education and Arts",
};

// easy-to-change grading scale:
function gradeFromMark(mark: number): number {
  if (mark >= 90) return 1;
  if (mark >= 80) return 2;
  if (mark >= 70) return 3;
  if (mark >= 60) return 4;
  if (mark >= 50) return 5;
  return 6;
}

function markWithGrade(v: string | null): string {
  if (!v) return "-";
  const n = Number(v);
  if (!Number.isFinite(n)) return v;
  return `${n}-${gradeFromMark(n)}`;
}

function totalGradePoints(
  rowsBySubject: Map<Subject, { term1: string | null; term2: string | null; term3: string | null }>,
  term: 1 | 2 | 3
): string {
  let total = 0;
  let seen = 0;

  for (const s of SUBJECT_ORDER) {
    const row = rowsBySubject.get(s);
    const v = term === 1 ? row?.term1 : term === 2 ? row?.term2 : row?.term3;
    if (!v) continue;
    const n = Number(v);
    if (!Number.isFinite(n)) continue;
    total += gradeFromMark(n);
    seen += 1;
  }

  return seen === 0 ? "-" : String(total);
}

export default async function StudentDetailsPage({
  params,
}: {
  params: Promise<{ uniqueId: string }>;
}) {
  const { uniqueId } = await params;

  const cookieStore = await cookies();
  const session = safeSession(cookieStore.get("session")?.value);

  if (!session) redirect("/portal/login");

  const student = await prisma.student.findUnique({
    where: { uniqueId },
    include: {
      user: true,
      class: { include: { teachers: true } },
      results: true,
    },
  });

  if (!student) notFound();

  // Access control:
  if (session.role === "STUDENT") {
    if (student.userId !== session.id) redirect("/portal/student");
  }

  if (session.role === "TEACHER") {
    const teacher = await prisma.teacher.findUnique({
      where: { userId: session.id },
      select: { classId: true },
    });
    if (!teacher?.classId || teacher.classId !== student.classId) redirect("/portal/teacher");
  }

  // SUPERVISOR & ADMIN can view any student

  const rowsBySubject = new Map<
    Subject,
    {
      term1: string | null;
      term2: string | null;
      term3: string | null;
      term1Position: number | null;
      term2Position: number | null;
      term3Position: number | null;
    }
  >(
    student.results.map((r) => [
      r.subject,
      {
        term1: r.term1,
        term2: r.term2,
        term3: r.term3,
        term1Position: r.term1Position,
        term2Position: r.term2Position,
        term3Position: r.term3Position,
      },
    ])
  );

  // pick first non-null position for each term
  const pos1 = student.results.find((r) => r.term1Position !== null)?.term1Position ?? null;
  const pos2 = student.results.find((r) => r.term2Position !== null)?.term2Position ?? null;
  const pos3 = student.results.find((r) => r.term3Position !== null)?.term3Position ?? null;

  const teacherName = student.class?.teachers?.[0]?.fullName ?? "-";

  return (
    <div className="space-y-10 p-6 md:p-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Student Details</h1>
          <p className="mt-1 text-slate-700">
            {student.firstName} {student.lastName} • {student.uniqueId}
          </p>
        </div>

        <form action="/portal/logout" method="post">
          <button className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700">Logout</button>
        </form>
      </header>

      {/* Details */}
      <section className="rounded-3xl border bg-white p-6">
        <h2 className="text-2xl font-semibold">Details</h2>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-[var(--brand-yellow)]/15 p-4">
            <div className="text-sm text-slate-600">Student name</div>
            <div className="font-semibold">
              {student.firstName} {student.lastName}
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--brand-yellow)]/15 p-4">
            <div className="text-sm text-slate-600">Student ID</div>
            <div className="font-semibold">{student.studentId}</div>
          </div>

          <div className="rounded-2xl bg-[var(--brand-yellow)]/15 p-4">
            <div className="text-sm text-slate-600">Grade</div>
            <div className="font-semibold">{student.grade}</div>
          </div>

          <div className="rounded-2xl bg-[var(--brand-yellow)]/15 p-4">
            <div className="text-sm text-slate-600">Teacher</div>
            <div className="font-semibold">{teacherName}</div>
          </div>

          <div className="rounded-2xl bg-[var(--brand-yellow)]/15 p-4 md:col-span-2">
            <div className="text-sm text-slate-600">Unique ID</div>
            <div className="font-semibold">{student.uniqueId}</div>
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="rounded-3xl border bg-white p-6">
        <h2 className="text-2xl font-semibold">Results</h2>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-[900px] w-full border-collapse overflow-hidden rounded-2xl">
            <thead>
              <tr className="bg-[var(--brand-green)] text-white">
                <th className="px-4 py-3 text-left">Subject</th>
                <th className="px-4 py-3 text-left">Term 1</th>
                <th className="px-4 py-3 text-left">Term 2</th>
                <th className="px-4 py-3 text-left">Term 3</th>
              </tr>
            </thead>
            <tbody>
              {SUBJECT_ORDER.map((sub, idx) => {
                const r = rowsBySubject.get(sub);
                return (
                  <tr key={sub} className={idx % 2 === 0 ? "bg-[var(--brand-yellow)]/15" : "bg-white"}>
                    <td className="px-4 py-3 font-medium">{SUBJECT_LABELS[sub]}</td>
                    <td className="px-4 py-3">{markWithGrade(r?.term1 ?? null)}</td>
                    <td className="px-4 py-3">{markWithGrade(r?.term2 ?? null)}</td>
                    <td className="px-4 py-3">{markWithGrade(r?.term3 ?? null)}</td>
                  </tr>
                );
              })}

              <tr className="bg-[var(--brand-yellow)]/25">
                <td className="px-4 py-3 font-semibold">Total Grade Points</td>
                <td className="px-4 py-3 font-semibold">{totalGradePoints(rowsBySubject, 1)}</td>
                <td className="px-4 py-3 font-semibold">{totalGradePoints(rowsBySubject, 2)}</td>
                <td className="px-4 py-3 font-semibold">{totalGradePoints(rowsBySubject, 3)}</td>
              </tr>

              <tr className="bg-[var(--brand-yellow)]/25">
                <td className="px-4 py-3 font-semibold">Class Position</td>
                <td className="px-4 py-3 font-semibold">{pos1 ?? "-"}</td>
                <td className="px-4 py-3 font-semibold">{pos2 ?? "-"}</td>
                <td className="px-4 py-3 font-semibold">{pos3 ?? "-"}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-xs text-slate-600">
          Grade scale is defined in <span className="font-semibold">gradeFromMark()</span> in this file and can be edited anytime.
        </p>
      </section>
    </div>
  );
}
