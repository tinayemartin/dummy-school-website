import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";

export async function authenticate(username: string, password: string) {
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) return null;

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return null;

  return { id: user.id, role: user.role, username: user.username };
}
