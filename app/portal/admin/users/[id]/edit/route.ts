import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { prisma } from "../../../../../../lib/prisma";
import { requireAdminSession } from "../../../accounts/_auth";

type Body = {
  username?: unknown;
  password?: unknown;
};

export async function PATCH(
  req: Request,
  ctx: { params: { id: string } | Promise<{ id: string }> }
) {
  await requireAdminSession();

  const { id } = await Promise.resolve(ctx.params);

  let raw: unknown = null;
  try {
    raw = await req.json();
  } catch {
    // allow empty body
  }
  const body = (raw ?? {}) as Body;

  const usernameRaw = typeof body.username === "string" ? body.username.trim() : "";
  const passwordRaw = typeof body.password === "string" ? body.password : "";

  if (!id) {
    return NextResponse.json({ message: "Missing user id" }, { status: 400 });
  }

  if (!usernameRaw && !passwordRaw) {
    return NextResponse.json(
      { message: "Provide username and/or password" },
      { status: 400 }
    );
  }

  const data: { username?: string; passwordHash?: string } = {};

  if (usernameRaw) {
    if (usernameRaw.length < 3) {
      return NextResponse.json(
        { message: "Username must be at least 3 characters" },
        { status: 400 }
      );
    }

    // prevent duplicates
    const existing = await prisma.user.findUnique({
      where: { username: usernameRaw },
      select: { id: true },
    });
    if (existing && existing.id !== id) {
      return NextResponse.json({ message: "Username already taken" }, { status: 409 });
    }

    data.username = usernameRaw;
  }

  if (passwordRaw) {
    if (passwordRaw.length < 6) {
      return NextResponse.json(
        { message: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }
    data.passwordHash = await bcrypt.hash(passwordRaw, 10);
  }

  try {
    await prisma.user.update({
      where: { id },
      data,
    });
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (e) {
    console.error("Edit user failed:", e);
    return NextResponse.json({ message: "Failed to update user" }, { status: 500 });
  }
}
