"use client";

import { useEffect, useMemo, useState } from "react";

type Role = "ADMIN" | "SUPERVISOR" | "TEACHER" | "STUDENT";
type RoleFilter = "ALL" | Role;

type UserRow = {
  id: string;
  username: string;
  role: Role;
  createdAt: string;
  student: null | {
    uniqueId: string;
    studentId: string;
    firstName: string;
    lastName: string;
    grade: number;
    class: null | { name: string };
  };
  teacher: null | {
    fullName: string;
    class: null | { name: string };
  };
  supervisor: null | { fullName: string };
};

type ListResponseOk = {
  items: UserRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};
type ListResponseErr = { ok: false; message?: string };

type CreateRole = "STUDENT" | "TEACHER" | "SUPERVISOR";
type CreateResponse = { ok: true } | { ok: false; error: string };
type ClassRow = { id: string; name: string; grade: number };

async function apiGet(role: RoleFilter, q: string, page: number, pageSize: number): Promise<ListResponseOk> {
  const url = new URL("/portal/admin/users", window.location.origin);
  url.searchParams.set("role", role);
  if (q.trim()) url.searchParams.set("q", q.trim());
  url.searchParams.set("page", String(page));
  url.searchParams.set("pageSize", String(pageSize));

  const res = await fetch(url.toString(), { cache: "no-store" });
  const text = await res.text();
  const json = text ? (JSON.parse(text) as ListResponseOk | ListResponseErr) : null;
  if (!res.ok || !json || ("ok" in json && json.ok === false)) {
    throw new Error((json && "message" in json && json.message) || "Failed to load users");
  }
  return json as ListResponseOk;
}

async function apiPost(body: unknown): Promise<{ ok: boolean; message?: string }> {
  const res = await fetch("/portal/admin/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const json = (await res.json()) as { ok: boolean; message?: string };
  if (!res.ok) return { ok: false, message: json.message ?? "Request failed" };
  return json;
}

export default function AccountsCrudClient() {
  const [role, setRole] = useState<RoleFilter>("ALL");
  const [q, setQ] = useState<string>("");
  const [qInput, setQInput] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [error, setError] = useState<string>("");
  const [showCreate, setShowCreate] = useState<boolean>(false);
  const [createClasses, setCreateClasses] = useState<ClassRow[]>([]);
  const [createClassesError, setCreateClassesError] = useState<string>("");
  const [createRole, setCreateRole] = useState<CreateRole>("STUDENT");
  const [createUsername, setCreateUsername] = useState<string>("");
  const [createPassword, setCreatePassword] = useState<string>("");
  const [createFirstName, setCreateFirstName] = useState<string>("");
  const [createLastName, setCreateLastName] = useState<string>("");
  const [createUniqueId, setCreateUniqueId] = useState<string>("");
  const [createGrade, setCreateGrade] = useState<string>("1");
  const [createClassId, setCreateClassId] = useState<string>("");
  const [createHomeAddressLine1, setCreateHomeAddressLine1] = useState<string>("");
  const [createCityOrVillage, setCreateCityOrVillage] = useState<string>("");
  const [createDistrict, setCreateDistrict] = useState<string>("");
  const [createProvince, setCreateProvince] = useState<string>("");
  const [createDisplayName, setCreateDisplayName] = useState<string>("");
  const [createMsg, setCreateMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [createLoading, setCreateLoading] = useState<boolean>(false);

  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const selectedIds = useMemo(() => Object.entries(selected).filter(([, v]) => v).map(([k]) => k), [selected]);

  const [bulkPassword, setBulkPassword] = useState<string>("");
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [editModalUsername, setEditModalUsername] = useState<string>("");
  const [editModalPassword, setEditModalPassword] = useState<string>("");
  const [editModalConfirm, setEditModalConfirm] = useState<string>("");
  const [editModalMsg, setEditModalMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [editModalSaving, setEditModalSaving] = useState<boolean>(false);

  const hasPrev = page > 1;
  const hasNext = totalPages > 0 && page < totalPages;
  const displayPage = totalPages === 0 ? 0 : page;

  async function refresh(opts?: { role?: RoleFilter; q?: string; page?: number; pageSize?: number }) {
    const nextRole = opts?.role ?? role;
    const nextQ = opts?.q ?? q;
    const nextPage = opts?.page ?? page;
    const nextPageSize = opts?.pageSize ?? pageSize;

    setLoading(true);
    setError("");
    try {
      const data = await apiGet(nextRole, nextQ, nextPage, nextPageSize);
      setUsers(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
      setPage(data.page);
      setPageSize(data.pageSize);
      setSelected({});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }

  const refreshAfterDelete = async (deletedCount: number) => {
    const willEmptyPage = users.length > 0 && users.length <= deletedCount;
    const nextPage = willEmptyPage && page > 1 ? page - 1 : page;
    await refresh({ page: nextPage });
  };

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const next = qInput.trim();
    if (next === q) return;
    const id = setTimeout(() => {
      setPage(1);
      setQ(next);
      void refresh({ q: next, page: 1 });
    }, 300);
    return () => clearTimeout(id);
  }, [qInput, q]);

  const toggleAll = (v: boolean) => {
    const next: Record<string, boolean> = {};
    for (const u of users) next[u.id] = v;
    setSelected(next);
  };
  const displayName = (u: UserRow): string => {
    if (u.role === "STUDENT" && u.student) return `${u.student.firstName} ${u.student.lastName}`;
    if (u.role === "TEACHER" && u.teacher) return u.teacher.fullName;
    if (u.role === "SUPERVISOR" && u.supervisor) return u.supervisor.fullName;
    return u.username;
  };

  const extra = (u: UserRow): string => {
    if (u.role === "STUDENT" && u.student) {
      return `uniqueid: ${u.student.uniqueId} • studentid: ${u.student.studentId} • grade: ${u.student.grade} • class: ${
        u.student.class?.name ?? "-"
      }`;
    }
    if (u.role === "TEACHER" && u.teacher) return `class: ${u.teacher.class?.name ?? "-"}`;
    return "";
  };

  const openEditModal = (u: UserRow) => {
    setEditingUser(u);
    setEditModalUsername(u.username);
    setEditModalPassword("");
    setEditModalConfirm("");
    setEditModalMsg(null);
  };

  const closeEditModal = () => {
    setEditingUser(null);
    setEditModalMsg(null);
  };

  const saveChanges = async () => {
    setEditModalMsg(null);
    if (!editingUser) return;
    const username = editModalUsername.trim();
    if (!username) {
      setEditModalMsg({ type: "error", text: "Username is required." });
      return;
    }
    if (editModalPassword.trim().length > 0 && editModalPassword !== editModalConfirm) {
      setEditModalMsg({ type: "error", text: "Passwords do not match." });
      return;
    }
    const payload: { username?: string; password?: string } = {};
    if (username !== editingUser.username) {
      payload.username = username;
    }
    if (editModalPassword.trim().length > 0) {
      payload.password = editModalPassword;
    }
    if (!payload.username && !payload.password) {
      setEditModalMsg({ type: "error", text: "No changes to save." });
      return;
    }

    setEditModalSaving(true);
    try {
      const res = await fetch(`/portal/admin/users/${encodeURIComponent(editingUser.id)}/edit`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      const data = text ? (JSON.parse(text) as { ok?: boolean; message?: string }) : null;
      if (!res.ok || !data || data.ok !== true) {
        setEditModalMsg({ type: "error", text: data?.message ?? "Failed to save changes." });
        return;
      }

      closeEditModal();
      await refresh();
    } catch (e) {
      setEditModalMsg({ type: "error", text: e instanceof Error ? e.message : "Failed to save changes." });
    } finally {
      setEditModalSaving(false);
    }
  };

  const resetCreateForm = () => {
    setCreateRole("STUDENT");
    setCreateUsername("");
    setCreatePassword("");
    setCreateFirstName("");
    setCreateLastName("");
    setCreateUniqueId("");
    setCreateGrade("1");
    setCreateClassId("");
    setCreateHomeAddressLine1("");
    setCreateCityOrVillage("");
    setCreateDistrict("");
    setCreateProvince("");
    setCreateDisplayName("");
  };

  const slugify = (v: string): string => {
    return v
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 20);
  };

  const random3 = (): string => String(Math.floor(100 + Math.random() * 900));

  const generateUsername = () => {
    if (createRole === "STUDENT") {
      const unique = slugify(createUniqueId);
      if (unique) {
        setCreateUsername(unique);
        return;
      }
      const firstInitial = slugify(createFirstName).slice(0, 1);
      const last = slugify(createLastName);
      const base = `${firstInitial}${last}`;
      if (base) {
        setCreateUsername(`${base}${random3()}`);
        return;
      }
      setCreateUsername(`student${random3()}`);
      return;
    }

    const base = slugify(createDisplayName);
    if (base) {
      setCreateUsername(`${base}${random3()}`);
      return;
    }
    setCreateUsername(`${createRole.toLowerCase()}${random3()}`);
  };

  const loadClasses = async () => {
    setCreateClassesError("");
    try {
      const res = await fetch("/portal/admin/class-allocation/data", { cache: "no-store" });
      const text = await res.text();
      if (!res.ok) {
        setCreateClassesError("Failed to load classes");
        return;
      }
      const parsed = text ? (JSON.parse(text) as { classes?: ClassRow[] }) : {};
      const classes = Array.isArray(parsed.classes) ? parsed.classes : [];
      setCreateClasses(classes);
    } catch (e) {
      setCreateClassesError(e instanceof Error ? e.message : "Failed to load classes");
    }
  };

  async function submitCreate() {
    setCreateMsg(null);
    setCreateLoading(true);
    try {
      const payload =
        createRole === "STUDENT"
          ? {
              role: createRole,
              username: createUsername,
              password: createPassword,
              firstName: createFirstName,
              lastName: createLastName,
              uniqueId: createUniqueId,
              grade: Number(createGrade),
              classId: createClassId,
              homeAddressLine1: createHomeAddressLine1,
              cityOrVillage: createCityOrVillage,
              district: createDistrict,
              province: createProvince,
            }
          : {
              role: createRole,
              username: createUsername,
              password: createPassword,
              displayName: createDisplayName,
            };

      const res = await fetch("/portal/admin/users/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      let data: CreateResponse | null = null;
      if (text) {
        try {
          data = JSON.parse(text) as CreateResponse;
        } catch {
          data = null;
        }
      }
      if (!res.ok || !data || data.ok === false) {
        const errorText = data && "error" in data ? data.error : undefined;
        setCreateMsg({ type: "error", text: errorText ?? "Failed to create user" });
        return;
      }

      setCreateMsg({ type: "success", text: "Account created successfully." });
      resetCreateForm();
      await refresh();
    } catch (e) {
      setCreateMsg({ type: "error", text: e instanceof Error ? e.message : "Failed to create user" });
    } finally {
      setCreateLoading(false);
    }
  }

  return (
    <section className="rounded-3xl border bg-white p-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Accounts Management</h2>
          <p className="mt-1 text-slate-700">Edit usernames, reset passwords, delete accounts, and do bulk actions.</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            className="rounded-xl border px-3 py-2"
            value={role}
            onChange={(e) => {
              setRole(e.target.value as RoleFilter);
              setPage(1);
            }}
          >
            <option value="ALL">All roles</option>
            <option value="STUDENT">Students</option>
            <option value="TEACHER">Teachers</option>
            <option value="SUPERVISOR">Supervisors</option>
            <option value="ADMIN">Admins</option>
          </select>

          <input
            className="w-full rounded-xl border px-3 py-2 sm:w-[260px]"
            placeholder="Search name, username, uniqueId, class..."
            value={qInput}
            onChange={(e) => {
              setQInput(e.target.value);
            }}
          />

          <button
            onClick={() => {
              const next = qInput.trim();
              setPage(1);
              setQ(next);
              void refresh({ q: next, page: 1 });
            }}
            className="rounded-xl bg-[var(--brand-green)] px-5 py-2 font-semibold text-white hover:bg-[var(--brand-green)]/90"
          >
            Search
          </button>

          <button
            onClick={() => {
              setShowCreate((v) => !v);
              setCreateMsg(null);
              if (!showCreate) {
                void loadClasses();
              }
            }}
            className="rounded-xl border px-5 py-2 font-semibold text-[var(--brand-green)] hover:bg-[var(--brand-yellow)]/25"
          >
            {showCreate ? "Close" : "Add User"}
          </button>
        </div>
      </div>

      {error ? <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}

      {showCreate && (
        <div className="mt-6 rounded-2xl border bg-[var(--brand-yellow)]/10 p-4">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <h3 className="text-xl font-semibold">Create Account</h3>
              <p className="mt-1 text-sm text-slate-600">Manually add a student, teacher, or supervisor.</p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">Role</label>
              <select
                className="w-full rounded-xl border px-3 py-2"
                value={createRole}
                onChange={(e) => setCreateRole(e.target.value as CreateRole)}
              >
                <option value="STUDENT">Student</option>
                <option value="TEACHER">Teacher</option>
                <option value="SUPERVISOR">Supervisor</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">Username</label>
              <div className="flex gap-2">
                <input
                  className="w-full rounded-xl border px-3 py-2"
                  value={createUsername}
                  onChange={(e) => setCreateUsername(e.target.value)}
                  placeholder="username"
                />
                <button
                  type="button"
                  onClick={generateUsername}
                  className="whitespace-nowrap rounded-xl border px-3 py-2 text-sm font-semibold text-[var(--brand-green)] hover:bg-[var(--brand-yellow)]/25"
                >
                  Generate
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">Password</label>
              <input
                className="w-full rounded-xl border px-3 py-2"
                value={createPassword}
                onChange={(e) => setCreatePassword(e.target.value)}
                placeholder="password"
                type="password"
              />
            </div>
          </div>

          {createRole === "STUDENT" && (
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">First name</label>
                <input
                  className="w-full rounded-xl border px-3 py-2"
                  value={createFirstName}
                  onChange={(e) => setCreateFirstName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Last name</label>
                <input
                  className="w-full rounded-xl border px-3 py-2"
                  value={createLastName}
                  onChange={(e) => setCreateLastName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Unique ID</label>
                <input
                  className="w-full rounded-xl border px-3 py-2"
                  value={createUniqueId}
                  onChange={(e) => setCreateUniqueId(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Grade</label>
                <input
                  className="w-full rounded-xl border px-3 py-2"
                  value={createGrade}
                  onChange={(e) => setCreateGrade(e.target.value)}
                  type="number"
                  min={1}
                  max={10}
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-semibold text-slate-700">Class</label>
                <select
                  className="w-full rounded-xl border px-3 py-2"
                  value={createClassId}
                  onChange={(e) => setCreateClassId(e.target.value)}
                >
                  <option value="">Select a class...</option>
                  {createClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (Grade {c.grade})
                    </option>
                  ))}
                </select>
                {createClassesError ? (
                  <div className="mt-2 text-xs text-red-700">{createClassesError}</div>
                ) : null}
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-semibold text-slate-700">Home address</label>
                <input
                  className="w-full rounded-xl border px-3 py-2"
                  value={createHomeAddressLine1}
                  onChange={(e) => setCreateHomeAddressLine1(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">City/Village</label>
                <input
                  className="w-full rounded-xl border px-3 py-2"
                  value={createCityOrVillage}
                  onChange={(e) => setCreateCityOrVillage(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">District</label>
                <input
                  className="w-full rounded-xl border px-3 py-2"
                  value={createDistrict}
                  onChange={(e) => setCreateDistrict(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Province</label>
                <input
                  className="w-full rounded-xl border px-3 py-2"
                  value={createProvince}
                  onChange={(e) => setCreateProvince(e.target.value)}
                />
              </div>
            </div>
          )}

          {(createRole === "TEACHER" || createRole === "SUPERVISOR") && (
            <div className="mt-4">
              <label className="mb-1 block text-sm font-semibold text-slate-700">Display name</label>
              <input
                className="w-full rounded-xl border px-3 py-2"
                value={createDisplayName}
                onChange={(e) => setCreateDisplayName(e.target.value)}
                placeholder="Full name"
              />
            </div>
          )}

          {createMsg && (
            <div
              className={
                "mt-4 rounded-xl px-4 py-3 text-sm " +
                (createMsg.type === "success"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-700")
              }
            >
              {createMsg.text}
            </div>
          )}

          <div className="mt-4 flex items-center gap-2">
            <button
              onClick={() => void submitCreate()}
              disabled={createLoading}
              className="rounded-xl bg-[var(--brand-green)] px-5 py-2 font-semibold text-white disabled:opacity-60"
            >
              {createLoading ? "Creating..." : "Create Account"}
            </button>
            <button
              onClick={() => {
                resetCreateForm();
                setCreateMsg(null);
              }}
              type="button"
              className="rounded-xl border px-4 py-2 text-sm font-semibold text-[var(--brand-green)]"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-[var(--brand-yellow)]/15 p-4 md:flex-row md:items-center md:justify-between">
        <div className="text-sm text-slate-700">
          Selected: <span className="font-semibold">{selectedIds.length}</span>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            className="rounded-xl border px-3 py-2"
            placeholder="Bulk new password"
            value={bulkPassword}
            onChange={(e) => setBulkPassword(e.target.value)}
          />

          <button
            onClick={async () => {
              if (selectedIds.length === 0) return alert("Select users first.");
              const res = await apiPost({ op: "bulkResetPassword", userIds: selectedIds, newPassword: bulkPassword });
              if (!res.ok) return alert(res.message ?? "Failed");
              setBulkPassword("");
              await refresh();
              alert("Bulk password reset complete.");
            }}
            className="rounded-xl bg-[var(--brand-green)] px-4 py-2 font-semibold text-white hover:bg-[var(--brand-green)]/90"
          >
            Bulk Reset Password
          </button>

          <button
            onClick={async () => {
              if (selectedIds.length === 0) return alert("Select users first.");
              if (!confirm(`Delete ${selectedIds.length} account(s)? This cannot be undone.`)) return;
              const res = await apiPost({ op: "bulkDelete", userIds: selectedIds });
              if (!res.ok) return alert(res.message ?? "Failed");
              await refreshAfterDelete(selectedIds.length);
              alert("Bulk delete complete.");
            }}
            className="rounded-xl bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700"
          >
            Bulk Delete
          </button>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[1150px] border-collapse overflow-hidden rounded-2xl">
          <thead>
            <tr className="bg-[var(--brand-green)] text-white">
              <th className="px-4 py-3 text-left">
                <input
                  type="checkbox"
                  onChange={(e) => toggleAll(e.target.checked)}
                  checked={users.length > 0 && selectedIds.length === users.length}
                />
              </th>
              <th className="px-4 py-3 text-left">Role</th>
              <th className="px-4 py-3 text-left">Display Name</th>
              <th className="px-4 py-3 text-left">Username</th>
              <th className="px-4 py-3 text-left">Edit Username</th>
              <th className="px-4 py-3 text-left">Reset Password</th>
              <th className="px-4 py-3 text-left">Delete</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-slate-700">
                  Loading accounts...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-slate-700">
                  No accounts found.
                </td>
              </tr>
            ) : (
              users.map((u, idx) => (
                <tr key={u.id} className={idx % 2 === 0 ? "bg-[var(--brand-yellow)]/10" : "bg-white"}>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={Boolean(selected[u.id])}
                      onChange={(e) => setSelected((s) => ({ ...s, [u.id]: e.target.checked }))}
                    />
                  </td>

                  <td className="px-4 py-3 font-semibold">{u.role}</td>

                  <td className="px-4 py-3">
                    <div className="font-medium">{displayName(u)}</div>
                    <div className="text-xs text-slate-600">{extra(u)}</div>
                  </td>

                  <td className="px-4 py-3">{u.username}</td>

                  <td className="px-4 py-3">
                    <button
                      onClick={() => openEditModal(u)}
                      className="rounded-xl bg-[var(--brand-green)] px-3 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-green)]/90"
                    >
                      Edit
                    </button>
                  </td>

                  <td className="px-4 py-3">
                    <span className="text-sm text-slate-500">—</span>
                  </td>

                  <td className="px-4 py-3">
                    <button
                      onClick={async () => {
                        if (!confirm(`Delete ${displayName(u)} (${u.role})? This cannot be undone.`)) return;
                        const res = await apiPost({ op: "deleteUser", userId: u.id });
                        if (!res.ok) return alert(res.message ?? "Failed");
                        await refreshAfterDelete(1);
                      }}
                      className="rounded-xl bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="text-sm text-slate-700">
          Total: <span className="font-semibold">{total}</span>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="text-sm text-slate-700">
            Page <span className="font-semibold">{displayPage}</span> of{" "}
            <span className="font-semibold">{totalPages}</span>
          </div>

          <button
            onClick={() => void refresh({ page: page - 1 })}
            disabled={!hasPrev}
            className="rounded-xl border px-4 py-2 text-sm font-semibold text-[var(--brand-green)] disabled:opacity-50"
          >
            Previous
          </button>

          <button
            onClick={() => void refresh({ page: page + 1 })}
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
              setPage(1);
              setPageSize(next);
              void refresh({ page: 1, pageSize: next });
            }}
          >
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
            <option value={100}>100 / page</option>
          </select>
        </div>
      </div>

      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-semibold">Edit Account</h3>
                <p className="mt-1 text-sm text-slate-600">{editingUser.username}</p>
              </div>
              <button
                onClick={closeEditModal}
                className="rounded-full px-3 py-1 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Username</label>
                <input
                  className="w-full rounded-xl border px-3 py-2"
                  value={editModalUsername}
                  onChange={(e) => setEditModalUsername(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">New password (optional)</label>
                <input
                  className="w-full rounded-xl border px-3 py-2"
                  type="password"
                  value={editModalPassword}
                  onChange={(e) => setEditModalPassword(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Confirm new password</label>
                <input
                  className="w-full rounded-xl border px-3 py-2"
                  type="password"
                  value={editModalConfirm}
                  onChange={(e) => setEditModalConfirm(e.target.value)}
                />
              </div>

              {editModalMsg && (
                <div
                  className={
                    "rounded-xl px-4 py-3 text-sm " +
                    (editModalMsg.type === "success"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-red-700")
                  }
                >
                  {editModalMsg.text}
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center gap-2">
              <button
                onClick={() => void saveChanges()}
                disabled={editModalSaving}
                className="rounded-xl bg-[var(--brand-green)] px-5 py-2 font-semibold text-white"
              >
                {editModalSaving ? "Saving..." : "Save"}
              </button>
              <button
                onClick={closeEditModal}
                className="rounded-xl border px-4 py-2 text-sm font-semibold text-[var(--brand-green)]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

