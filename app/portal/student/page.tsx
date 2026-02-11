import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ChangePasswordForm from "@/components/portal/ChangePasswordForm";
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

export default async function StudentDashboard() {
  const cookieStore = await cookies();
  const session = safeSession(cookieStore.get("session")?.value);

  if (!session) redirect("/portal/login");
  if (session.role !== "STUDENT") redirect("/portal");

  const [student, news, announcements] = await Promise.all([
    prisma.student.findUnique({
      where: { userId: session.id },
      include: {
        class: { include: { teachers: true } },
      },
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

  if (!student) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-semibold">{SCHOOL.shortName} Student Portal</h1>
        <p className="mt-2 text-slate-700">
          Your student profile was not found. Please contact the school admin.
        </p>

        <form action="/portal/logout" method="post" className="mt-6">
          <button className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700">Logout</button>
        </form>
      </div>
    );
  }

  const teacherName = student.class?.teachers?.[0]?.fullName ?? "-";
  const className = student.class?.name ?? "-";

  return (
    <div className="space-y-10 p-6 md:p-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold">{SCHOOL.shortName} Student Portal</h1>
          <p className="mt-1 text-slate-700">
            Welcome, {student.firstName} {student.lastName}
          </p>
        </div>

        <form action="/portal/logout" method="post">
          <button className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700">Logout</button>
        </form>
      </header>

      {/* My details */}
      <section className="rounded-3xl border bg-white p-6">
        <h2 className="text-2xl font-semibold">My Details</h2>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-[var(--brand-yellow)]/15 p-4">
            <div className="text-sm text-slate-600">Student name</div>
            <div className="font-semibold">
              {student.firstName} {student.lastName}
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--brand-yellow)]/15 p-4">
            <div className="text-sm text-slate-600">Unique ID</div>
            <div className="font-semibold">{student.uniqueId}</div>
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
            <div className="text-sm text-slate-600">Class</div>
            <div className="font-semibold">{className}</div>
          </div>

          <div className="rounded-2xl bg-[var(--brand-yellow)]/15 p-4">
            <div className="text-sm text-slate-600">Teacher</div>
            <div className="font-semibold">{teacherName}</div>
          </div>
        </div>

        <div className="mt-5">
          <Link
            href={`/portal/students/${encodeURIComponent(student.uniqueId)}`}
            className="inline-flex items-center justify-center rounded-full bg-[var(--brand-green)] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--brand-green)]/90"
          >
            View Full Details / Results
          </Link>
        </div>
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

      <ChangePasswordForm />
    </div>
  );
}
