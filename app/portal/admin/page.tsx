import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import AccountsUploadClient from "./AccountsUploadClient.tsx";
import ResultsUploadClient from "./ResultsUploadClient";
import ClassAllocationClient from "./ClassAllocationClient";
import AccountsCrudClient from "./AccountsCrudClient";
import ChangePasswordForm from "@/components/portal/ChangePasswordForm";

import { prisma } from "@/lib/prisma";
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

function getString(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
}

/* -------------------- SERVER ACTIONS (CRUD) -------------------- */

async function createNews(formData: FormData) {
  "use server";
  const cookieStore = await cookies();
  const session = safeSession(cookieStore.get("session")?.value);
  if (!session || session.role !== "ADMIN") redirect("/portal/login");

  const title = getString(formData, "title");
  const body = getString(formData, "body");
  if (!title || !body) redirect("/portal/admin?tab=news&error=missing");

  await prisma.news.create({
    data: { title, body, createdById: session.id },
  });

  revalidatePath("/portal/admin");
  revalidatePath("/news");
  redirect("/portal/admin?tab=news");
}

async function updateNews(id: string, formData: FormData) {
  "use server";
  const cookieStore = await cookies();
  const session = safeSession(cookieStore.get("session")?.value);
  if (!session || session.role !== "ADMIN") redirect("/portal/login");

  const title = getString(formData, "title");
  const body = getString(formData, "body");
  if (!title || !body) redirect(`/portal/admin?tab=news&editNewsId=${encodeURIComponent(id)}&error=missing`);

  await prisma.news.update({ where: { id }, data: { title, body } });

  revalidatePath("/portal/admin");
  revalidatePath("/news");
  redirect("/portal/admin?tab=news");
}

async function deleteNews(id: string) {
  "use server";
  const cookieStore = await cookies();
  const session = safeSession(cookieStore.get("session")?.value);
  if (!session || session.role !== "ADMIN") redirect("/portal/login");

  await prisma.news.delete({ where: { id } });

  revalidatePath("/portal/admin");
  revalidatePath("/news");
  redirect("/portal/admin?tab=news");
}

async function createAnnouncement(formData: FormData) {
  "use server";
  const cookieStore = await cookies();
  const session = safeSession(cookieStore.get("session")?.value);
  if (!session || session.role !== "ADMIN") redirect("/portal/login");

  const title = getString(formData, "title");
  const body = getString(formData, "body");
  if (!title || !body) redirect("/portal/admin?tab=announcements&error=missing");

  await prisma.announcement.create({
    data: { title, body, createdById: session.id },
  });

  revalidatePath("/portal/admin");
  revalidatePath("/news");
  redirect("/portal/admin?tab=announcements");
}

async function updateAnnouncement(id: string, formData: FormData) {
  "use server";
  const cookieStore = await cookies();
  const session = safeSession(cookieStore.get("session")?.value);
  if (!session || session.role !== "ADMIN") redirect("/portal/login");

  const title = getString(formData, "title");
  const body = getString(formData, "body");
  if (!title || !body)
    redirect(`/portal/admin?tab=announcements&editAnnouncementId=${encodeURIComponent(id)}&error=missing`);

  await prisma.announcement.update({ where: { id }, data: { title, body } });

  revalidatePath("/portal/admin");
  revalidatePath("/news");
  redirect("/portal/admin?tab=announcements");
}

async function deleteAnnouncement(id: string) {
  "use server";
  const cookieStore = await cookies();
  const session = safeSession(cookieStore.get("session")?.value);
  if (!session || session.role !== "ADMIN") redirect("/portal/login");

  await prisma.announcement.delete({ where: { id } });

  revalidatePath("/portal/admin");
  revalidatePath("/news");
  redirect("/portal/admin?tab=announcements");
}

async function updateMessageStatus(formData: FormData) {
  "use server";
  const cookieStore = await cookies();
  const session = safeSession(cookieStore.get("session")?.value);
  if (!session || session.role !== "ADMIN") redirect("/portal/login");

  const id = getString(formData, "id");
  const status = getString(formData, "status");
  const page = getString(formData, "page");
  if (!id || !status) redirect("/portal/admin?tab=messages");

  if (status !== "READ" && status !== "ARCHIVED") redirect("/portal/admin?tab=messages");

  await prisma.contactMessage.update({
    where: { id },
    data: { status: status as "READ" | "ARCHIVED" },
  });

  revalidatePath("/portal/admin");
  const pageParam = page ? `&page=${encodeURIComponent(page)}` : "";
  redirect(`/portal/admin?tab=messages${pageParam}`);
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  const session = safeSession(cookieStore.get("session")?.value);

  if (!session) redirect("/portal/login");
  if (session.role !== "ADMIN") redirect("/portal");

  const sp = (await searchParams) ?? {};
  const tabRaw = sp.tab;
  const tab = (Array.isArray(tabRaw) ? tabRaw[0] : tabRaw) ?? "accounts";

  const editNewsIdRaw = sp.editNewsId;
  const editNewsId = (Array.isArray(editNewsIdRaw) ? editNewsIdRaw[0] : editNewsIdRaw) ?? "";

  const editAnnouncementIdRaw = sp.editAnnouncementId;
  const editAnnouncementId =
    (Array.isArray(editAnnouncementIdRaw) ? editAnnouncementIdRaw[0] : editAnnouncementIdRaw) ?? "";

  const showAccounts = tab === "accounts";
  const showResults = tab === "results";
  const showClassAllocation = tab === "class-allocation";
  const showAnnouncements = tab === "announcements";
  const showNews = tab === "news";
  const showMessages = tab === "messages";

  const pageRaw = sp.page;
  const page = Math.max(1, Number(Array.isArray(pageRaw) ? pageRaw[0] : pageRaw ?? "1") || 1);
  const pageSize = 25;
  const skip = (page - 1) * pageSize;

  const [news, announcements, messageTotal, messages] = await Promise.all([
    prisma.news.findMany({ orderBy: { publishedAt: "desc" }, take: 50 }),
    prisma.announcement.findMany({ orderBy: { publishedAt: "desc" }, take: 50 }),
    prisma.contactMessage.count({ where: { status: { not: "ARCHIVED" } } }),
    prisma.contactMessage.findMany({
      where: { status: { not: "ARCHIVED" } },
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
    }),
  ]);
  const messageTotalPages = messageTotal === 0 ? 0 : Math.ceil(messageTotal / pageSize);
  const prevPage = page > 1 ? page - 1 : 1;
  const nextPage = page < messageTotalPages ? page + 1 : page;

  return (
    <div className="space-y-10 p-6 md:p-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold">{SCHOOL.shortName} Admin Portal</h1>
          <p className="mt-1 text-slate-700">Accounts, results uploads, class allocation, and website updates.</p>
        </div>

        <form action="/portal/logout" method="post">
          <button className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700">Logout</button>
        </form>
      </header>

      <div className="flex flex-wrap gap-2">
        <a
          href="/portal/admin?tab=accounts"
          className={
            "rounded-full px-4 py-2 text-sm font-semibold " +
            (showAccounts
              ? "bg-[var(--brand-green)] text-white"
              : "bg-[var(--brand-yellow)]/25 text-[var(--brand-green)] hover:bg-[var(--brand-yellow)]/35")
          }
        >
          Accounts
        </a>

        <a
          href="/portal/admin?tab=results"
          className={
            "rounded-full px-4 py-2 text-sm font-semibold " +
            (showResults
              ? "bg-[var(--brand-green)] text-white"
              : "bg-[var(--brand-yellow)]/25 text-[var(--brand-green)] hover:bg-[var(--brand-yellow)]/35")
          }
        >
          Results
        </a>

        <a
          href="/portal/admin?tab=class-allocation"
          className={
            "rounded-full px-4 py-2 text-sm font-semibold " +
            (showClassAllocation
              ? "bg-[var(--brand-green)] text-white"
              : "bg-[var(--brand-yellow)]/25 text-[var(--brand-green)] hover:bg-[var(--brand-yellow)]/35")
          }
        >
          Class Allocation
        </a>

        <a
          href="/portal/admin?tab=announcements"
          className={
            "rounded-full px-4 py-2 text-sm font-semibold " +
            (showAnnouncements
              ? "bg-[var(--brand-green)] text-white"
              : "bg-[var(--brand-yellow)]/25 text-[var(--brand-green)] hover:bg-[var(--brand-yellow)]/35")
          }
        >
          Announcements
        </a>

        <a
          href="/portal/admin?tab=news"
          className={
            "rounded-full px-4 py-2 text-sm font-semibold " +
            (showNews
              ? "bg-[var(--brand-green)] text-white"
              : "bg-[var(--brand-yellow)]/25 text-[var(--brand-green)] hover:bg-[var(--brand-yellow)]/35")
          }
        >
          News
        </a>

        <a
          href="/portal/admin?tab=messages"
          className={
            "rounded-full px-4 py-2 text-sm font-semibold " +
            (showMessages
              ? "bg-[var(--brand-green)] text-white"
              : "bg-[var(--brand-yellow)]/25 text-[var(--brand-green)] hover:bg-[var(--brand-yellow)]/35")
          }
        >
          Messages
        </a>
      </div>

      {showAccounts && (
        <>
          <AccountsUploadClient />
          <AccountsCrudClient />
        </>
      )}

      {showResults && <ResultsUploadClient />}
      {showClassAllocation && <ClassAllocationClient />}

      {/* CONTACT MESSAGES */}
      {showMessages && (
        <section className="rounded-3xl border bg-white p-6">
          <h2 className="text-2xl font-semibold">Contact Messages</h2>
          <p className="mt-1 text-sm text-slate-600">Showing messages that are not archived.</p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[1100px] border-collapse overflow-hidden rounded-2xl">
              <thead>
                <tr className="bg-[var(--brand-green)] text-white">
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Email</th>
                  <th className="px-4 py-3 text-left">Subject</th>
                  <th className="px-4 py-3 text-left">Created</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((m, idx) => (
                  <tr key={m.id} className={idx % 2 === 0 ? "bg-[var(--brand-yellow)]/15" : "bg-white"}>
                    <td className="px-4 py-3 font-medium">{m.name}</td>
                    <td className="px-4 py-3">{m.email}</td>
                    <td className="px-4 py-3">{m.subject}</td>
                    <td className="px-4 py-3 text-sm text-slate-700">
                      {new Date(m.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold">{m.status}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {m.status !== "READ" && (
                          <form action={updateMessageStatus}>
                            <input type="hidden" name="id" value={m.id} />
                            <input type="hidden" name="status" value="READ" />
                            <input type="hidden" name="page" value={String(page)} />
                            <button className="rounded-xl bg-[var(--brand-green)] px-3 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-green)]/90">
                              Mark READ
                            </button>
                          </form>
                        )}
                        <form action={updateMessageStatus}>
                          <input type="hidden" name="id" value={m.id} />
                          <input type="hidden" name="status" value="ARCHIVED" />
                          <input type="hidden" name="page" value={String(page)} />
                          <button className="rounded-xl bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700">
                            Archive
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}

                {messages.length === 0 && (
                  <tr>
                    <td className="px-4 py-6 text-slate-600" colSpan={6}>
                      No messages found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="text-sm text-slate-700">
              Total: <span className="font-semibold">{messageTotal}</span>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="text-sm text-slate-700">
                Page <span className="font-semibold">{messageTotalPages === 0 ? 0 : page}</span> of{" "}
                <span className="font-semibold">{messageTotalPages}</span>
              </div>

              <a
                href={`/portal/admin?tab=messages&page=${prevPage}`}
                className={`rounded-xl border px-4 py-2 text-sm font-semibold text-[var(--brand-green)] ${
                  page <= 1 ? "pointer-events-none opacity-50" : ""
                }`}
              >
                Previous
              </a>
              <a
                href={`/portal/admin?tab=messages&page=${nextPage}`}
                className={`rounded-xl border px-4 py-2 text-sm font-semibold text-[var(--brand-green)] ${
                  page >= messageTotalPages || messageTotalPages === 0 ? "pointer-events-none opacity-50" : ""
                }`}
              >
                Next
              </a>
            </div>
          </div>
        </section>
      )}

      {/* ANNOUNCEMENTS CRUD */}
      {showAnnouncements && (
        <>
          <section className="rounded-3xl border bg-white p-6">
            <h2 className="text-2xl font-semibold">Create Announcement</h2>
            <form action={createAnnouncement} className="mt-4 space-y-3">
              <input name="title" className="w-full rounded-xl border px-4 py-3" placeholder="Title" />
              <textarea name="body" className="w-full rounded-xl border px-4 py-3" placeholder="Body" rows={4} />
              <button className="rounded-xl bg-[var(--brand-green)] px-5 py-3 font-semibold text-white">
                Publish
              </button>
            </form>
          </section>

          <section className="rounded-3xl border bg-white p-6">
            <h2 className="text-2xl font-semibold">All Announcements</h2>

            <div className="mt-4 space-y-4">
              {announcements.map((a) => {
                const isEditing = editAnnouncementId === a.id;

                return (
                  <div key={a.id} className="rounded-2xl bg-[var(--brand-yellow)]/15 p-4">
                    {isEditing ? (
                      <form action={updateAnnouncement.bind(null, a.id)} className="space-y-3">
                        <input
                          name="title"
                          defaultValue={a.title}
                          className="w-full rounded-xl border px-4 py-3"
                        />
                        <textarea
                          name="body"
                          defaultValue={a.body}
                          className="w-full rounded-xl border px-4 py-3"
                          rows={4}
                        />
                        <div className="flex gap-2">
                          <button className="rounded-xl bg-[var(--brand-green)] px-4 py-2 font-semibold text-white">
                            Save
                          </button>
                          <a
                            className="rounded-xl bg-white px-4 py-2 font-semibold text-[var(--brand-green)]"
                            href="/portal/admin?tab=announcements"
                          >
                            Cancel
                          </a>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="text-lg font-semibold">{a.title}</div>
                            <div className="mt-1 text-sm text-slate-700">{a.body}</div>
                          </div>

                          <div className="flex gap-2">
                            <a
                              className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[var(--brand-green)]"
                              href={`/portal/admin?tab=announcements&editAnnouncementId=${encodeURIComponent(a.id)}`}
                            >
                              Edit
                            </a>
                            <form action={deleteAnnouncement.bind(null, a.id)}>
                              <button className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700">
                                Delete
                              </button>
                            </form>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* NEWS CRUD */}
      {showNews && (
        <>
          <section className="rounded-3xl border bg-white p-6">
            <h2 className="text-2xl font-semibold">Create News</h2>
            <form action={createNews} className="mt-4 space-y-3">
              <input name="title" className="w-full rounded-xl border px-4 py-3" placeholder="Title" />
              <textarea name="body" className="w-full rounded-xl border px-4 py-3" placeholder="Body" rows={4} />
              <button className="rounded-xl bg-[var(--brand-green)] px-5 py-3 font-semibold text-white">
                Publish
              </button>
            </form>
          </section>

          <section className="rounded-3xl border bg-white p-6">
            <h2 className="text-2xl font-semibold">All News</h2>

            <div className="mt-4 space-y-4">
              {news.map((n) => {
                const isEditing = editNewsId === n.id;

                return (
                  <div key={n.id} className="rounded-2xl bg-[var(--brand-yellow)]/15 p-4">
                    {isEditing ? (
                      <form action={updateNews.bind(null, n.id)} className="space-y-3">
                        <input name="title" defaultValue={n.title} className="w-full rounded-xl border px-4 py-3" />
                        <textarea
                          name="body"
                          defaultValue={n.body}
                          className="w-full rounded-xl border px-4 py-3"
                          rows={4}
                        />
                        <div className="flex gap-2">
                          <button className="rounded-xl bg-[var(--brand-green)] px-4 py-2 font-semibold text-white">
                            Save
                          </button>
                          <a
                            className="rounded-xl bg-white px-4 py-2 font-semibold text-[var(--brand-green)]"
                            href="/portal/admin?tab=news"
                          >
                            Cancel
                          </a>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="text-lg font-semibold">{n.title}</div>
                            <div className="mt-1 text-sm text-slate-700">{n.body}</div>
                          </div>

                          <div className="flex gap-2">
                            <a
                              className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[var(--brand-green)]"
                              href={`/portal/admin?tab=news&editNewsId=${encodeURIComponent(n.id)}`}
                            >
                              Edit
                            </a>
                            <form action={deleteNews.bind(null, n.id)}>
                              <button className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700">
                                Delete
                              </button>
                            </form>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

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
