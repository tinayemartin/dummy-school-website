"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { loginAction } from "./actions";
import { SCHOOL } from "@/config/school";

type Role = "ADMIN" | "SUPERVISOR" | "TEACHER" | "STUDENT";
type LoginState = { error?: string; role?: Role } | null;

export default function LoginPage() {
  const router = useRouter();

  const [state, formAction] = React.useActionState<LoginState, FormData>(
    loginAction,
    null
  );

  useEffect(() => {
    const role = state?.role;
    if (!role) return;

    if (role === "ADMIN") router.push("/portal/admin");
    else if (role === "SUPERVISOR") router.push("/portal/supervisor");
    else if (role === "TEACHER") router.push("/portal/teacher");
    else router.push("/portal/student");
  }, [state?.role, router]);

  return (
    <div className="mx-auto max-w-md p-8">
      <h1 className="text-3xl font-semibold mb-6">{SCHOOL.shortName} Portal Login</h1>

      <form action={formAction} className="space-y-4">
        <input
          name="username"
          placeholder="Username"
          className="w-full rounded border p-3"
          required
        />
        <input
          name="password"
          type="password"
          placeholder="Password"
          className="w-full rounded border p-3"
          required
        />

        {state?.error && <p className="text-red-600 text-sm">{state.error}</p>}

        <button className="w-full rounded bg-[var(--brand-green)] p-3 text-white">
          Login
        </button>
      </form>
    </div>
  );
}
