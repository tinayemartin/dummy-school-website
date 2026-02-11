export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getClientIpFromHeaders, rateLimit } from "@/lib/rateLimit";

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name is too long"),
  email: z.string().trim().email("Invalid email").max(200, "Email is too long"),
  phone: z
    .preprocess(
      (v) => {
        if (typeof v !== "string") return undefined;
        const trimmed = v.trim();
        return trimmed.length === 0 ? undefined : trimmed;
      },
      z.string().max(30, "Phone is too long")
    )
    .optional(),
  subject: z
    .string()
    .trim()
    .min(1, "Subject is required")
    .max(200, "Subject is too long"),
  message: z
    .string()
    .trim()
    .min(1, "Message is required")
    .max(5000, "Message is too long"),
});

function jsonError(error: string, status = 400) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function POST(req: Request) {
  const ip = getClientIpFromHeaders(req.headers);
  const rl = rateLimit(`contact:post:${ip}`, 10, 10 * 60 * 1000);
  if (!rl.ok) {
    return jsonError(`Too many requests. Try again in ${rl.retryAfterSeconds}s.`, 429);
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return jsonError("Invalid JSON body.");
  }

  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) {
    return jsonError(parsed.error.issues.map((i) => i.message).join("; "));
  }

  const { name, email, phone, subject, message } = parsed.data;

  try {
    await prisma.contactMessage.create({
      data: {
        name,
        email,
        phone,
        subject,
        message,
      },
    });
  } catch {
    return jsonError("Failed to save message.", 500);
  }

  return NextResponse.json({ ok: true });
}
