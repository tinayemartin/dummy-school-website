"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

type Props = {
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
};

export default function PaginationControls({
  page,
  totalPages,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const hasPrev = page > 1;
  const hasNext = totalPages > 0 && page < totalPages;
  const displayPage = totalPages === 0 ? 0 : page;

  const updateParams = (next: { page?: number; pageSize?: number }) => {
    const params = new URLSearchParams(searchParams.toString());
    if (typeof next.page === "number") params.set("page", String(next.page));
    if (typeof next.pageSize === "number") params.set("pageSize", String(next.pageSize));
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="text-sm text-slate-700">
        Page <span className="font-semibold">{displayPage}</span> of{" "}
        <span className="font-semibold">{totalPages}</span>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => {
            const next = page - 1;
            if (onPageChange) return onPageChange(next);
            updateParams({ page: next });
          }}
          disabled={!hasPrev}
          className="rounded-xl border px-4 py-2 text-sm font-semibold text-[var(--brand-green)] disabled:opacity-50"
        >
          Previous
        </button>

        <button
          type="button"
          onClick={() => {
            const next = page + 1;
            if (onPageChange) return onPageChange(next);
            updateParams({ page: next });
          }}
          disabled={!hasNext}
          className="rounded-xl border px-4 py-2 text-sm font-semibold text-[var(--brand-green)] disabled:opacity-50"
        >
          Next
        </button>

        <select
          className="rounded-xl border px-3 py-2 text-sm"
          value={pageSize}
          onChange={(e) => {
            const next = Number(e.target.value);
            if (onPageSizeChange) return onPageSizeChange(next);
            updateParams({ page: 1, pageSize: next });
          }}
        >
          <option value={25}>25 / page</option>
          <option value={50}>50 / page</option>
          <option value={100}>100 / page</option>
        </select>
      </div>
    </div>
  );
}
