"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { SCHOOL } from "@/config/school";

const links = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/academics", label: "Academics" },
  { href: "/admissions", label: "Admissions" },
  { href: "/news", label: "News" },
  { href: "/gallery", label: "Gallery" },
  { href: "/contact", label: "Contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b bg-[var(--brand-yellow)]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Logo + name */}
        <Link href="/" className="flex min-w-0 items-center gap-3" onClick={close}>
          <img
            src={SCHOOL.logoPath}
            alt={`${SCHOOL.schoolName} Logo`}
            className="h-12 w-auto sm:h-14 md:h-16"
          />

          <div className="hidden min-w-0 sm:block leading-tight">
            <div className="truncate text-lg font-semibold text-[var(--brand-green)]">
              {SCHOOL.schoolName}
            </div>
            <div className="truncate text-sm text-[var(--brand-green)]">
              {SCHOOL.tagline}
            </div>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-6 md:flex">
          {links.map((l) => {
            const active = isActive(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`text-sm font-medium text-[var(--brand-green)] ${
                  active ? "underline underline-offset-4" : "hover:opacity-80"
                }`}
              >
                {l.label}
              </Link>
            );
          })}

          <Link
            href="/portal"
            className="rounded-xl bg-[var(--brand-green)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            Portal
          </Link>
        </nav>

        {/* Mobile actions */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/portal"
            className="rounded-xl bg-[var(--brand-green)] px-3 py-2 text-sm font-semibold text-white hover:opacity-90"
            onClick={close}
          >
            Portal
          </Link>

          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-white/70 text-[var(--brand-green)]"
          >
            <span className="text-xl leading-none">{open ? "✕" : "☰"}</span>
          </button>
        </div>
      </div>

      {/* Mobile menu (no setState-in-effect; closes on click) */}
      {open && (
        <div className="md:hidden">
          <button
            aria-label="Close menu"
            className="fixed inset-0 z-40 bg-black/30"
            onClick={close}
          />

          <div className="relative z-50 border-t bg-[var(--brand-yellow)]">
            <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
              <div className="grid gap-2">
                {links.map((l) => {
                  const active = isActive(l.href);
                  return (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={close}
                      className={`rounded-xl px-3 py-2 text-sm font-semibold text-[var(--brand-green)] ${
                        active ? "bg-white/70" : "bg-white/30 hover:bg-white/60"
                      }`}
                    >
                      {l.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
