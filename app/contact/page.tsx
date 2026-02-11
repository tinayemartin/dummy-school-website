"use client";

import { useState } from "react";
import { SCHOOL } from "@/config/school";

type FormState = {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
};

const initialForm: FormState = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
};

export default function ContactPage() {
  const [form, setForm] = useState<FormState>(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const onChange = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          subject: form.subject,
          message: form.message,
        }),
      });

      const text = await res.text();
      const data = text ? (JSON.parse(text) as { ok?: boolean; error?: string }) : null;
      if (!res.ok || !data || data.ok !== true) {
        setStatus({ type: "error", text: data?.error ?? "Failed to send message." });
        return;
      }

      setStatus({ type: "success", text: "Message sent successfully." });
      setForm(initialForm);
    } catch (err) {
      setStatus({ type: "error", text: err instanceof Error ? err.message : "Failed to send message." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className="rounded-3xl border bg-white p-8 shadow-sm">
        <h2 className="text-2xl font-semibold">Contact Us</h2>
        <p className="mt-3 text-gray-600">
          Reach out to {SCHOOL.schoolName}. We’re happy to assist.
        </p>

        <div className="mt-6 grid gap-3 text-sm text-gray-700">
          <div className="rounded-2xl border bg-gray-50 p-4">
            <div className="text-xs text-gray-500">Phone</div>
            <div className="font-medium">{SCHOOL.contact.phone}</div>
          </div>
          <div className="rounded-2xl border bg-gray-50 p-4">
            <div className="text-xs text-gray-500">Email</div>
            <div className="font-medium">{SCHOOL.contact.email}</div>
          </div>
          <div className="rounded-2xl border bg-gray-50 p-4">
            <div className="text-xs text-gray-500">Office Hours</div>
            <div className="font-medium">Mon–Fri, 08:00–16:00</div>
          </div>
          <div className="rounded-2xl border bg-gray-50 p-4">
            <div className="text-xs text-gray-500">Address</div>
            <div className="font-medium">{SCHOOL.contact.address}</div>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border bg-white p-8 shadow-sm">
        <h3 className="text-xl font-semibold">Send a Message</h3>
        <p className="mt-2 text-sm text-gray-600">
        </p>

        <form className="mt-6 grid gap-4" onSubmit={onSubmit}>
          <div>
            <label className="text-sm font-medium">Full Name</label>
            <input
              className="mt-1 w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-black/10"
              placeholder="Your name"
              value={form.name}
              onChange={onChange("name")}
              required
            />
          </div>
          <div>
            <label className="text-sm font-medium">Email</label>
            <input
              type="email"
              className="mt-1 w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-black/10"
              placeholder="you@email.com"
              value={form.email}
              onChange={onChange("email")}
              required
            />
          </div>
          <div>
            <label className="text-sm font-medium">Phone (optional)</label>
            <input
              className="mt-1 w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-black/10"
              placeholder={SCHOOL.contact.phone}
              value={form.phone}
              onChange={onChange("phone")}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Subject</label>
            <input
              className="mt-1 w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-black/10"
              placeholder="Subject"
              value={form.subject}
              onChange={onChange("subject")}
              required
            />
          </div>
          <div>
            <label className="text-sm font-medium">Message</label>
            <textarea
              className="mt-1 min-h-[120px] w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-black/10"
              placeholder="Write your message..."
              value={form.message}
              onChange={onChange("message")}
              required
            />
          </div>

          {status && (
            <div
              className={
                "rounded-xl px-4 py-3 text-sm " +
                (status.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700")
              }
            >
              {status.text}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-black px-5 py-3 text-sm text-white hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? "Sending..." : "Send Message"}
          </button>
        </form>
      </section>
    </div>
  );
}

