import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Subject } from "@/generated/prisma";
import ChangePasswordForm from "@/components/portal/ChangePasswordForm";
import PaginationControls from "@/components/portal/PaginationControls";
import { SCHOOL } from "@/config/school";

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

export default async function SupervisorDashboard({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  const session = safeSession(cookieStore.get("session")?.value);

  if (!session) redirect("/portal/login");
  if (session.role !== "SUPERVISOR") redirect("/portal");

  const sp = (await searchParams) ?? {};
  const qRaw = sp.q;
  const q = (Array.isArray(qRaw) ? qRaw[0] : qRaw ?? "").trim();
  const pageRaw = sp.page;
  const pageSizeRaw = sp.pageSize;
  const page = Math.max(1, Number(Array.isArray(pageRaw) ? pageRaw[0] : pageRaw ?? "1") || 1);
  const pageSize = Math.min(100, Math.max(1, Number(Array.isArray(pageSizeRaw) ? pageSizeRaw[0] : pageSizeRaw ?? "25") || 25));
  const skip = (page - 1) * pageSize;

  const where =
    q.length === 0
      ? {}
      : {
          OR: [
            { uniqueId: { contains: q, mode: "insensitive" as const } },
            { studentId: { contains: q, mode: "insensitive" as const } },
            { firstName: { contains: q, mode: "insensitive" as const } },
            { lastName: { contains: q, mode: "insensitive" as const } },
            { class: { name: { contains: q, mode: "insensitive" as const } } },
          ],
        };

  const [total, students, news, announcements] = await Promise.all([
    prisma.student.count({ where }),
    prisma.student.findMany({
      where,
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      skip,
      take: pageSize,
      include: { class: true, results: true },
    }),
    prisma.news.findMany({
      orderBy: { publishedAt: "desc" },
      take: 5,
      select: { id: true, title: true, body: true, publishedAt: true },
    }),
    prisma.announcement.findMany({
      orderBy: { publishedAt: "desc" },
      take: 5,
      select: { id: true, title: true, body: true, publishedAt: true },
    }),
  ]);
  const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize);

  return (
    <div className="space-y-10 p-6 md:p-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold">{SCHOOL.shortName} Supervisor Portal</h1>
          <p className="mt-1 text-slate-700">Read-only access to all learners.</p>
        </div>

        <form action="/portal/logout" method="post">
          <button className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700">
            Logout
          </button>
        </form>
      </header>

      {/* Search */}
      <section className="rounded-3xl border bg-white p-6">
        <h2 className="text-2xl font-semibold">Search Students</h2>

        <form className="mt-4 flex flex-col gap-3 sm:flex-row" action="/portal/supervisor" method="get">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search by name, uniqueId, studentId, class..."
            className="w-full rounded-xl border px-4 py-3"
          />
          <input type="hidden" name="page" value="1" />
          <input type="hidden" name="pageSize" value={pageSize} />
          <button className="rounded-xl bg-[var(--brand-green)] px-5 py-3 font-semibold text-white">
            Search
          </button>
        </form>

        <div className="mt-4 text-sm text-slate-700">
          Total: <span className="font-semibold">{total}</span>
        </div>
        <PaginationControls page={page} totalPages={totalPages} pageSize={pageSize} />

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[1100px] border-collapse overflow-hidden rounded-2xl">
            <thead>
              <tr className="bg-[var(--brand-green)] text-white">
                <th className="px-4 py-3 text-left">Student</th>
                <th className="px-4 py-3 text-left">Unique ID</th>
                <th className="px-4 py-3 text-left">Student ID</th>
                <th className="px-4 py-3 text-left">Class</th>
                <th className="px-4 py-3 text-left">Term 1 Snapshot</th>
                <th className="px-4 py-3 text-left">Action</th>
              </tr>
            </thead>

            <tbody>
              {students.map((s, idx) => {
                const bySubject = new Map<Subject, (typeof s.results)[number]>(
                  s.results.map((r) => [r.subject, r])
                );

                const t1 = SUBJECT_ORDER.map((sub) => {
                  const r = bySubject.get(sub);
                  return `${SUBJECT_LABELS[sub]}: ${r?.term1 ?? "-"}`;
                }).join(" • ");

                return (
                  <tr key={s.id} className={idx % 2 === 0 ? "bg-[var(--brand-yellow)]/15" : "bg-white"}>
                    <td className="px-4 py-3 font-medium">
                      {s.firstName} {s.lastName}
                    </td>
                    <td className="px-4 py-3">{s.uniqueId}</td>
                    <td className="px-4 py-3">{s.studentId}</td>
                    <td className="px-4 py-3">{s.class?.name ?? "-"}</td>
                    <td className="px-4 py-3 text-sm text-slate-700">{t1}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/portal/students/${encodeURIComponent(s.uniqueId)}`}
                        className="inline-flex min-w-[130px] items-center justify-center rounded-full bg-emerald-800/90 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                );
              })}

              {students.length === 0 && (
                <tr>
                  <td className="px-4 py-6 text-slate-600" colSpan={6}>
                    No students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 text-sm text-slate-700">
          Total: <span className="font-semibold">{total}</span>
        </div>
        <PaginationControls page={page} totalPages={totalPages} pageSize={pageSize} />
      </section>

      {/* News & Announcements */}
      <section className="rounded-3xl border bg-white p-6">
        <h2 className="text-2xl font-semibold">News & Announcements</h2>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="text-xl font-semibold">Announcements</h3>
            <div className="mt-3 space-y-3">
              {announcements.length === 0 ? (
                <p className="text-slate-600">No announcements yet.</p>
              ) : (
                announcements.map((a) => (
                  <div key={a.id} className="rounded-2xl bg-[var(--brand-yellow)]/20 p-4">
                    <div className="font-semibold">{a.title}</div>
                    <div className="mt-1 text-sm text-slate-700">{a.body}</div>
                    <div className="mt-2 text-xs text-slate-500">
                      {new Date(a.publishedAt).toLocaleDateString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold">News</h3>
            <div className="mt-3 space-y-3">
              {news.length === 0 ? (
                <p className="text-slate-600">No news yet.</p>
              ) : (
                news.map((n) => (
                  <div key={n.id} className="rounded-2xl bg-[var(--brand-yellow)]/20 p-4">
                    <div className="font-semibold">{n.title}</div>
                    <div className="mt-1 text-sm text-slate-700">{n.body}</div>
                    <div className="mt-2 text-xs text-slate-500">
                      {new Date(n.publishedAt).toLocaleDateString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border bg-white p-6">
        <h2 className="text-2xl font-semibold">Security</h2>
        <p className="mt-1 text-sm text-slate-600">Update your account password.</p>
        <div className="mt-4">
          <ChangePasswordForm />
        </div>
      </section>
    </div>
  );
}
