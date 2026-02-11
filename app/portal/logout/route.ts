import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const cookieStore = await cookies();

  // Delete the session cookie
  cookieStore.delete("session");

  // Redirect back to login (use current request URL as base)
  return NextResponse.redirect(new URL("/portal/login", request.url));
}
