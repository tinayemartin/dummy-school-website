"use client";

import React from "react";

const TEMPLATE = `uniqueid,maths,eng,ind,st,ss,pea,position,term
MMPS-0001,70,68,80,74,77,88,5,1
MMPS-0002,55,60,57,58,61,63,12,1
`;

type Report = {
  fileName: string;
  totalRows: number;
  createdOrUpdatedSubjects: number;
  errors: Array<{ row: number; message: string }>;
};

export default function ResultsUploadClient() {
  const [files, setFiles] = React.useState<File[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [reports, setReports] = React.useState<Report[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  function downloadTemplate() {
    const blob = new Blob([TEMPLATE], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "results-template-friendly.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function upload() {
    setError(null);
    setReports(null);

    if (files.length === 0) {
      setError("Please choose at least one CSV file.");
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      for (const f of files) fd.append("files", f);

      const res = await fetch("/portal/admin/results-upload", {
        method: "POST",
        body: fd,
      });

      const data = (await res.json()) as
        | { ok: true; reports: Report[] }
        | { error: string };

      if (!res.ok) {
        setError("error" in data ? data.error : "Upload failed");
      } else {
        setReports((data as { ok: true; reports: Report[] }).reports);
        setFiles([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold">Results CSV Upload</h2>
            <p className="mt-1 text-sm text-slate-600">
              Friendly format: <span className="font-semibold">uniqueid, maths, eng, ind, st, ss, pea, position, term</span>.
              Upload one CSV per class (or multiple at once). Re-uploads update existing data.
            </p>
          </div>

          <button
            onClick={downloadTemplate}
            className="rounded-xl bg-[var(--brand-yellow)]/40 px-4 py-2 text-sm font-semibold hover:bg-[var(--brand-yellow)]/55"
            type="button"
          >
            Download Template
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <input
            type="file"
            accept=".csv,text/csv"
            multiple
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
            className="block w-full rounded-xl border p-3"
          />

          {files.length > 0 && (
            <div className="rounded-2xl bg-[var(--brand-yellow)]/15 p-4 text-sm">
              <div className="font-semibold">Selected files:</div>
              <ul className="mt-2 list-disc pl-5">
                {files.map((f) => (
                  <li key={f.name}>
                    {f.name} <span className="text-slate-500">({Math.round(f.size / 1024)} KB)</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {error && <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}

          <button
            onClick={upload}
            disabled={loading}
            className="rounded-xl bg-[var(--brand-green)] px-5 py-3 text-white font-semibold disabled:opacity-60"
            type="button"
          >
            {loading ? "Uploading..." : "Upload CSV(s)"}
          </button>

          <div className="text-xs text-slate-600">
            <div className="font-semibold">Term values allowed:</div>
            <div>1 / 2 / 3 (also accepts: Term 1, Term 2, Term 3)</div>
          </div>
        </div>
      </div>

      {reports && (
        <div className="rounded-3xl border bg-white p-6">
          <h3 className="text-xl font-semibold">Upload Report</h3>
          <div className="mt-4 space-y-4">
            {reports.map((r) => (
              <div key={r.fileName} className="rounded-2xl bg-[var(--brand-yellow)]/15 p-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <div className="font-semibold">{r.fileName}</div>
                  <div className="text-sm text-slate-700">
                    Rows: {r.totalRows} • Subject updates: {r.createdOrUpdatedSubjects} • Errors: {r.errors.length}
                  </div>
                </div>

                {r.errors.length > 0 && (
                  <div className="mt-3 rounded-xl bg-white p-3 text-sm">
                    <div className="font-semibold mb-2">Errors:</div>
                    <ul className="list-disc pl-5 space-y-1">
                      {r.errors.slice(0, 20).map((e, idx) => (
                        <li key={idx}>
                          Row {e.row}: {e.message}
                        </li>
                      ))}
                    </ul>
                    {r.errors.length > 20 && (
                      <div className="mt-2 text-xs text-slate-500">Showing first 20 errors only.</div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
