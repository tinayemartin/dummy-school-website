"use client";

import React from "react";

const STUDENTS_TEMPLATE = `uniqueid,studentid,firstname,lastname,grade,classname,homeaddressline1,homeaddressline2,cityorvillage,district,province,username,password
MMPS-0001,S-0001,Tinaye,Learner,5,Grade 5A,123 Main St,,Village A,District A,Province A,student1,Student@12345
`;

const TEACHERS_TEMPLATE = `fullname,classname,username,password
Mr. Test Teacher,Grade 5A,teacher1,Teacher@12345
`;

const SUPERVISORS_TEMPLATE = `fullname,username,password
Mrs. Supervisor,supervisor1,Supervisor@12345
`;

type Endpoint = "students" | "teachers" | "supervisors";

const TEMPLATE_MAP: Record<Endpoint, string> = {
  students: STUDENTS_TEMPLATE,
  teachers: TEACHERS_TEMPLATE,
  supervisors: SUPERVISORS_TEMPLATE,
};

const ENDPOINT_OPTIONS: Array<{ value: Endpoint; label: string }> = [
  { value: "students", label: "Students" },
  { value: "teachers", label: "Teachers" },
  { value: "supervisors", label: "Supervisors" },
];

export default function AccountsUploadClient() {
  const [files, setFiles] = React.useState<File[]>([]);
  const [endpoint, setEndpoint] = React.useState<Endpoint>("students");
  const [msg, setMsg] = React.useState<string>("");

  function downloadTemplate() {
    const blob = new Blob([TEMPLATE_MAP[endpoint]], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `${endpoint}-template.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();

    URL.revokeObjectURL(url);
  }

  function onEndpointChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const v = e.target.value;
    if (v === "students" || v === "teachers" || v === "supervisors") {
      setEndpoint(v);
      setMsg("");
      setFiles([]);
    }
  }

  async function upload() {
    setMsg("");
    if (files.length === 0) {
      setMsg("Choose at least one CSV file.");
      return;
    }

    const fd = new FormData();
    for (const f of files) fd.append("files", f);

    try {
      const res = await fetch(`/portal/admin/accounts/${endpoint}`, {
        method: "POST",
        body: fd,
      });

      const data = (await res.json()) as { error?: string };

      if (!res.ok) {
        setMsg(data.error ?? "Upload failed");
        return;
      }

      setMsg("Upload complete");
      setFiles([]);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Upload failed");
    }
  }

  return (
    <div className="rounded-3xl border bg-white p-6 space-y-4">
      <h2 className="text-2xl font-semibold">Accounts CSV Upload</h2>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="text-sm font-semibold">Account type</label>

        <select value={endpoint} onChange={onEndpointChange} className="border rounded p-2">
          {ENDPOINT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <button onClick={downloadTemplate} className="underline text-sm" type="button">
          Download Template
        </button>
      </div>

      <input
        type="file"
        multiple
        accept=".csv,text/csv"
        onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
        className="block w-full rounded border p-3"
      />

      <button
        onClick={upload}
        className="inline-flex w-fit rounded bg-[var(--brand-green)] px-4 py-2 font-semibold text-white"
        type="button"
      >
        Upload CSV
      </button>

      {msg && <div className="text-sm">{msg}</div>}
    </div>
  );
}
