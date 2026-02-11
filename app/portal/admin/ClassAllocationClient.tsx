"use client";

import { useEffect, useMemo, useState } from "react";

type ClassRow = { id: string; name: string; grade: number };

type TeacherRow = {
  id: string;
  fullName: string;
  classId: string | null;
  class: ClassRow | null;
};

type StudentRow = {
  id: string;
  uniqueId: string;
  studentId: string;
  firstName: string;
  lastName: string;
  grade: number;
  classId: string | null;
  class: ClassRow | null;
};

type DataResponse = {
  ok: boolean;
  classes: ClassRow[];
  teachers: TeacherRow[];
  students: StudentRow[];
};

type ApiResult = { ok?: boolean; error?: string };

export default function ClassAllocationClient() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string>("");

  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [teachers, setTeachers] = useState<TeacherRow[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);

  const [newClassName, setNewClassName] = useState("");
  const [newClassGrade, setNewClassGrade] = useState<number>(1);

  const [teacherId, setTeacherId] = useState("");
  const [teacherClassId, setTeacherClassId] = useState<string>("");

  const [studentSearch, setStudentSearch] = useState("");
  const [studentId, setStudentId] = useState("");
  const [studentClassId, setStudentClassId] = useState<string>("");

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/portal/admin/class-allocation/data", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load class allocation data.");
      const json = (await res.json()) as DataResponse;
      setClasses(json.classes);
      setTeachers(json.teachers);
      setStudents(json.students);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students.slice(0, 100);
    return students
      .filter((s) => {
        const name = `${s.firstName} ${s.lastName}`.toLowerCase();
        return (
          s.uniqueId.toLowerCase().includes(q) ||
          s.studentId.toLowerCase().includes(q) ||
          name.includes(q)
        );
      })
      .slice(0, 150);
  }, [students, studentSearch]);

  const classCounts = useMemo(() => {
    const studentCountByClass = new Map<string, number>();
    const teacherCountByClass = new Map<string, number>();

    for (const s of students) {
      if (!s.classId) continue;
      studentCountByClass.set(s.classId, (studentCountByClass.get(s.classId) ?? 0) + 1);
    }
    for (const t of teachers) {
      if (!t.classId) continue;
      teacherCountByClass.set(t.classId, (teacherCountByClass.get(t.classId) ?? 0) + 1);
    }

    return { studentCountByClass, teacherCountByClass };
  }, [students, teachers]);

  async function postAction(action: string, body: unknown, savingKey?: string) {
    const key = savingKey ?? action;
    setSaving(key);
    setError("");
    try {
      const res = await fetch(`/portal/admin/class-allocation?action=${encodeURIComponent(action)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const json = (await res.json()) as ApiResult;
      if (!res.ok || !json.ok) throw new Error(json.error ?? "Request failed.");

      // small UX: clear fields after creating class
      if (action === "createClass") {
        setNewClassName("");
        setNewClassGrade(1);
      }

      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setSaving(null);
    }
  }

  async function deleteClass(classId: string, className: string) {
    const ok = window.confirm(
      `Delete class "${className}"?\n\nStudents and teachers assigned to it will be unassigned automatically.`
    );
    if (!ok) return;

    await postAction("deleteClass", { classId }, `deleteClass:${classId}`);
  }

  if (loading) {
    return (
      <section className="rounded-3xl border bg-white p-6">
        <h2 className="text-2xl font-semibold">Class Allocation</h2>
        <p className="mt-2 text-slate-600">Loading…</p>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border bg-white p-6">
        <h2 className="text-2xl font-semibold">Class Allocation</h2>
        <p className="mt-2 text-slate-700">Create classes, then assign teachers and students to classes.</p>

        {error && (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}
      </section>

      {/* Create class + list */}
      <section className="rounded-3xl border bg-white p-6">
        <h3 className="text-xl font-semibold">Create a Class</h3>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm font-semibold text-slate-700">Class Name</label>
            <input
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              className="w-full rounded-xl border px-4 py-3"
              placeholder='e.g. "Grade 5A"'
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Grade</label>
            <input
              value={newClassGrade}
              onChange={(e) => setNewClassGrade(Number(e.target.value))}
              type="number"
              min={1}
              max={10}
              className="w-full rounded-xl border px-4 py-3"
            />
          </div>
        </div>

        <button
          onClick={() => postAction("createClass", { name: newClassName, grade: newClassGrade })}
          disabled={saving !== null}
          className="mt-4 inline-flex items-center justify-center rounded-full bg-[var(--brand-green)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--brand-green)]/90 disabled:opacity-60"
        >
          {saving === "createClass" ? "Creating…" : "Create Class"}
        </button>

        <div className="mt-6">
          <div className="flex items-baseline justify-between">
            <div className="text-sm text-slate-600">
              Existing classes: <span className="font-semibold">{classes.length}</span>
            </div>
            <button
              onClick={() => void refresh()}
              className="rounded-full bg-[var(--brand-yellow)]/25 px-4 py-2 text-sm font-semibold text-[var(--brand-green)] hover:bg-[var(--brand-yellow)]/35"
              disabled={saving !== null}
            >
              Refresh
            </button>
          </div>

          <div className="mt-3 overflow-x-auto rounded-2xl border">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-[var(--brand-yellow)]/20">
                <tr>
                  <th className="px-4 py-3 font-semibold text-[var(--brand-green)]">Class</th>
                  <th className="px-4 py-3 font-semibold text-[var(--brand-green)]">Grade</th>
                  <th className="px-4 py-3 font-semibold text-[var(--brand-green)]">Teachers</th>
                  <th className="px-4 py-3 font-semibold text-[var(--brand-green)]">Students</th>
                  <th className="px-4 py-3 font-semibold text-[var(--brand-green)]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((c) => {
                  const tCount = classCounts.teacherCountByClass.get(c.id) ?? 0;
                  const sCount = classCounts.studentCountByClass.get(c.id) ?? 0;

                  return (
                    <tr key={c.id} className="border-t">
                      <td className="px-4 py-3 font-semibold text-slate-800">{c.name}</td>
                      <td className="px-4 py-3 text-slate-700">{c.grade}</td>
                      <td className="px-4 py-3 text-slate-700">{tCount}</td>
                      <td className="px-4 py-3 text-slate-700">{sCount}</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => void deleteClass(c.id, c.name)}
                          disabled={saving !== null}
                          className="inline-flex items-center justify-center rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                        >
                          {saving === `deleteClass:${c.id}` ? "Deleting…" : "Delete"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {classes.length === 0 && (
                  <tr>
                    <td className="px-4 py-4 text-slate-600" colSpan={5}>
                      No classes yet. Create your first class above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <p className="mt-2 text-xs text-slate-500">
            Deleting a class will unassign any teachers/students linked to it (because classId is nullable).
          </p>
        </div>
      </section>

      {/* Assign teacher */}
      <section className="rounded-3xl border bg-white p-6">
        <h3 className="text-xl font-semibold">Assign Teacher → Class</h3>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Teacher</label>
            <select
              value={teacherId}
              onChange={(e) => {
                const id = e.target.value;
                setTeacherId(id);
                const t = teachers.find((x) => x.id === id);
                setTeacherClassId(t?.classId ?? "");
              }}
              className="w-full rounded-xl border px-4 py-3"
            >
              <option value="">Select a teacher…</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName} {t.class ? `— ${t.class.name}` : "— (unassigned)"}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Class</label>
            <select
              value={teacherClassId}
              onChange={(e) => setTeacherClassId(e.target.value)}
              className="w-full rounded-xl border px-4 py-3"
              disabled={!teacherId}
            >
              <option value="">(unassign)</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (Grade {c.grade})
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={() =>
            postAction("assignTeacher", {
              teacherId,
              classId: teacherClassId ? teacherClassId : null,
            })
          }
          disabled={!teacherId || saving !== null}
          className="mt-4 inline-flex items-center justify-center rounded-full bg-[var(--brand-green)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--brand-green)]/90 disabled:opacity-60"
        >
          {saving === "assignTeacher" ? "Saving…" : "Save Teacher Allocation"}
        </button>
      </section>

      {/* Assign student */}
      <section className="rounded-3xl border bg-white p-6">
        <h3 className="text-xl font-semibold">Assign Student → Class</h3>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="md:col-span-1">
            <label className="mb-1 block text-sm font-semibold text-slate-700">Search</label>
            <input
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              className="w-full rounded-xl border px-4 py-3"
              placeholder="Name / uniqueId / studentId"
            />
          </div>

          <div className="md:col-span-1">
            <label className="mb-1 block text-sm font-semibold text-slate-700">Student</label>
            <select
              value={studentId}
              onChange={(e) => {
                const id = e.target.value;
                setStudentId(id);
                const s = students.find((x) => x.id === id);
                setStudentClassId(s?.classId ?? "");
              }}
              className="w-full rounded-xl border px-4 py-3"
            >
              <option value="">Select a student…</option>
              {filteredStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.lastName} {s.firstName} — {s.uniqueId}{" "}
                  {s.class ? `— ${s.class.name}` : "— (unassigned)"}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1">
            <label className="mb-1 block text-sm font-semibold text-slate-700">Class</label>
            <select
              value={studentClassId}
              onChange={(e) => setStudentClassId(e.target.value)}
              className="w-full rounded-xl border px-4 py-3"
              disabled={!studentId}
            >
              <option value="">(unassign)</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (Grade {c.grade})
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={() =>
            postAction("assignStudent", {
              studentId,
              classId: studentClassId ? studentClassId : null,
            })
          }
          disabled={!studentId || saving !== null}
          className="mt-4 inline-flex items-center justify-center rounded-full bg-[var(--brand-green)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--brand-green)]/90 disabled:opacity-60"
        >
          {saving === "assignStudent" ? "Saving…" : "Save Student Allocation"}
        </button>

        <p className="mt-3 text-xs text-slate-500">
          Tip: this shows up to 150 matching students. Narrow it down with search if your list is long.
        </p>
      </section>
    </div>
  );
}
