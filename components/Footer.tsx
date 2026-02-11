import Link from "next/link";
import { SCHOOL } from "@/config/school";

export default function Footer() {
  return (
    <footer className="border-t bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="font-semibold">{SCHOOL.schoolName}</div>
            <p className="mt-2 text-sm text-gray-600">
              {SCHOOL.tagline}
            </p>
          </div>

          <div>
            <div className="font-semibold">Quick Links</div>
            <div className="mt-2 grid gap-2 text-sm">
              <Link className="text-gray-700 hover:text-black" href="/admissions">
                Admissions
              </Link>
              <Link className="text-gray-700 hover:text-black" href="/academics">
                Academics
              </Link>
              <Link className="text-gray-700 hover:text-black" href="/news">
                News & Announcements
              </Link>
              <Link className="text-gray-700 hover:text-black" href="/portal">
                Student Portal
              </Link>
            </div>
          </div>

          <div>
            <div className="font-semibold">Contact</div>
            <div className="mt-2 text-sm text-gray-600">
              <div>Phone: {SCHOOL.contact.phone}</div>
              <div>Email: {SCHOOL.contact.email}</div>
              <div>Hours: Mon–Fri, 08:00–16:00</div>
            </div>
          </div>
        </div>

        <div className="mt-10 text-xs text-gray-500">
          © {new Date().getFullYear()} {SCHOOL.schoolName}. All rights
          reserved.
        </div>
      </div>
    </footer>
  );
}

