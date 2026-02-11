import { prisma } from "@/lib/prisma";
import { SCHOOL } from "@/config/school";

type Item = {
  id: string;
  type: "Announcement" | "News";
  title: string;
  body: string;
  publishedAt: Date;
};

function formatDate(d: Date): string {
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export default async function NewsPage() {
  const [news, announcements] = await Promise.all([
    prisma.news.findMany({
      orderBy: { publishedAt: "desc" },
      take: 20,
      select: { id: true, title: true, body: true, publishedAt: true },
    }),
    prisma.announcement.findMany({
      orderBy: { publishedAt: "desc" },
      take: 20,
      select: { id: true, title: true, body: true, publishedAt: true },
    }),
  ]);

  // Combine into one feed, newest first
  const feed: Item[] = [
    ...announcements.map((a) => ({
      id: a.id,
      type: "Announcement" as const,
      title: a.title,
      body: a.body,
      publishedAt: a.publishedAt,
    })),
    ...news.map((n) => ({
      id: n.id,
      type: "News" as const,
      title: n.title,
      body: n.body,
      publishedAt: n.publishedAt,
    })),
  ].sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());

  return (
    <div className="rounded-3xl border bg-white p-8 shadow-sm">
      <h2 className="text-2xl font-semibold">News & Announcements</h2>
      <p className="mt-3 text-gray-600">
        Updates, notices, and events from {SCHOOL.schoolName}.
      </p>

      <div className="mt-6 grid gap-4">
        {feed.length === 0 ? (
          <article className="rounded-2xl border bg-[var(--brand-yellow)]/25 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">No updates yet</h3>
              <span className="text-xs text-gray-500">Date TBA</span>
            </div>
            <p className="mt-2 text-sm text-gray-600">
              Please watch this space for announcements and news updates.
            </p>
          </article>
        ) : (
          feed.map((n) => (
            <article
              key={`${n.type}-${n.id}`}
              className="rounded-2xl border bg-[var(--brand-yellow)]/25 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">
                  <span className="mr-2 rounded-full bg-[var(--brand-green)]/10 px-2 py-1 text-xs font-semibold text-[var(--brand-green)]">
                    {n.type}
                  </span>
                  {n.title}
                </h3>
                <span className="text-xs text-gray-500">{formatDate(n.publishedAt)}</span>
              </div>

              <p className="mt-2 text-sm text-gray-600 whitespace-pre-wrap">{n.body}</p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
