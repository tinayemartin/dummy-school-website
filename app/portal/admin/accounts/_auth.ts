import { cookies } from "next/headers";
import { redirect } from "next/navigation";

type Role = "ADMIN" | "SUPERVISOR" | "TEACHER" | "STUDENT";

function safeSession(raw: string | undefined): { id: string; role: Role } | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { id?: string; role?: Role };
    if (!parsed?.id || !parsed?.role) return null;
    return { id: parsed.id, role: parsed.role };
  } catch {
    return null;
  }
}

export async function requireAdminSession(): Promise<{ id: string; role: Role }> {
  const jar = await cookies();
  const session = safeSession(jar.get("session")?.value);
  if (!session) redirect("/portal/login");
  if (session.role !== "ADMIN") redirect("/portal");
  return session;
}
