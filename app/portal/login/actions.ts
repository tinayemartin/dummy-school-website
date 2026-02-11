"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authenticate } from "../../../lib/auth";

type LoginState = { error?: string } | null;

export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const user = await authenticate(username, password);
  if (!user) return { error: "Invalid username or password" };

  const cookieStore = await cookies();
  cookieStore.set("session", JSON.stringify({ id: user.id, role: user.role }), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });

  // ✅ Always route through /portal so role-based redirects work
  redirect("/portal");
}
