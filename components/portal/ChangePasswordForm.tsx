"use client";

import React from "react";

type ChangePasswordResponse = { ok: true } | { ok: false; error?: string };

export default function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [message, setMessage] = React.useState<{ type: "success" | "error"; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setLoading(true);

    try {
      const res = await fetch("/portal/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmNewPassword }),
      });

      const text = await res.text();
      const data: ChangePasswordResponse | null = text ? (JSON.parse(text) as ChangePasswordResponse) : null;

      if (!res.ok || !data || data.ok === false) {
        setMessage({
          type: "error",
          text: !data || data.ok ? "Failed to change password" : data.error ?? "Failed to change password",
        });
        return;
      }

      setMessage({ type: "success", text: "Password changed successfully." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Failed to change password" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-3xl border bg-white p-6">
      <h2 className="text-2xl font-semibold">Change Password</h2>
      <p className="mt-1 text-sm text-slate-600">Update your password for this account.</p>

      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <input
          type="password"
          name="currentPassword"
          placeholder="Current password"
          className="w-full rounded-xl border px-4 py-3"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
        />
        <input
          type="password"
          name="newPassword"
          placeholder="New password"
          className="w-full rounded-xl border px-4 py-3"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          minLength={8}
          required
        />
        <input
          type="password"
          name="confirmNewPassword"
          placeholder="Confirm new password"
          className="w-full rounded-xl border px-4 py-3"
          value={confirmNewPassword}
          onChange={(e) => setConfirmNewPassword(e.target.value)}
          minLength={8}
          required
        />

        {message && (
          <div
            className={
              "rounded-xl px-4 py-3 text-sm " +
              (message.type === "success"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-700")
            }
          >
            {message.text}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[var(--brand-green)] px-5 py-3 font-semibold text-white disabled:opacity-60"
        >
          {loading ? "Saving..." : "Change Password"}
        </button>
      </form>
    </section>
  );
}
