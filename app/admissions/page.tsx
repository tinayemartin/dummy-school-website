import Link from "next/link";
import { SCHOOL } from "@/config/school";

const steps = [
  {
    title: "Step 1: Enquiry",
    tone: "yellow" as const,
    text:
      "Parents and guardians are encouraged to visit the school or contact the office to enquire about available places and admission requirements.",
  },
  {
    title: "Step 2: Application",
    tone: "yellow" as const,
    text:
      "Complete the official application form and submit it together with the required documents, including birth certificate and previous school records.",
  },
  {
    title: "Step 3: Placement",
    tone: "yellow" as const,
    text:
      "Successful applicants will be informed and guided through the placement and enrolment process by the school administration.",
  },
];

function StepCard({
  title,
  text,
  tone,
}: {
  title: string;
  text: string;
  tone: "neutral" | "yellow";
}) {
  const cls =
    tone === "yellow"
      ? "bg-[var(--brand-yellow)]/25"
      : "bg-white border";

  return (
    <div className={`rounded-2xl ${cls} p-5`}>
      <div className="text-sm font-semibold">{title}</div>
      <p className="mt-2 text-sm text-slate-700">{text}</p>
    </div>
  );
}

export default function AdmissionsPage() {
  return (
    <div className="space-y-12">
      {/* Intro */}
      <section>
        <h1 className="text-3xl font-semibold">Admissions</h1>
        <p className="mt-3 max-w-3xl text-slate-700">
          We welcome applications from parents and guardians who wish to enrol their
          children at {SCHOOL.schoolName}.
        </p>
      </section>

      {/* Steps (side-by-side on desktop) */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">How to Apply</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {steps.map((s) => (
            <StepCard key={s.title} title={s.title} text={s.text} tone={s.tone} />
          ))}
        </div>
      </section>

      {/* Restored-style extra section (requirements / documents) */}
      <section className="rounded-3xl border p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-3xl">
            <h2 className="text-2xl font-semibold">Requirements & Documents</h2>
            <p className="mt-2 text-slate-700">
              Please prepare the following documents for submission with the application.
              (We can update this list once you confirm the school’s exact requirements.)
            </p>

            <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700">
              <li>Copy of learner’s birth certificate (or equivalent).</li>
              <li>Previous school report / transfer record (if applicable).</li>
              <li>Parent/Guardian ID copy.</li>
              <li>Proof of residence (placeholder).</li>
              <li>Passport-size photos (placeholder).</li>
            </ul>
          </div>

          <Link
            href="/contact"
            className="inline-flex h-fit items-center justify-center rounded-xl bg-[var(--brand-green)] px-5 py-3 text-sm text-white hover:opacity-90"
          >
            Contact Admissions
          </Link>
        </div>
      </section>
    </div>
  );
}
