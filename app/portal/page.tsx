import { cookies } from "next/headers";
import { redirect } from "next/navigation";

type Role = "ADMIN" | "SUPERVISOR" | "TEACHER" | "STUDENT";

function safeRole(raw: string | undefined): Role | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { role?: Role };
    return parsed?.role ?? null;
  } catch {
    return null;
  }
}

export default async function PortalIndex() {
  const cookieStore = await cookies();
  const role = safeRole(cookieStore.get("session")?.value);

  if (!role) redirect("/portal/login");

  if (role === "ADMIN") redirect("/portal/admin");
  if (role === "SUPERVISOR") redirect("/portal/supervisor");
  if (role === "TEACHER") redirect("/portal/teacher");
  if (role === "STUDENT") redirect("/portal/student");

  redirect("/portal/login");
}
