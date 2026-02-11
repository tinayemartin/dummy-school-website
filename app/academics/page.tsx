import Link from "next/link";

const activities: { name: string; tone: "green" | "yellow" }[] = [
  { name: "Chess", tone: "green" },
  { name: "Football", tone: "yellow" },
  { name: "Basketball", tone: "green" },
  { name: "Netball", tone: "yellow" },
  { name: "Handball", tone: "green" },
  { name: "Discus and Javelin", tone: "yellow" },
  { name: "Mass Displays", tone: "green" },
  { name: "Drum Majorettes", tone: "yellow" },
];

function ToneCard({ name, tone }: { name: string; tone: "green" | "yellow" }) {
  const bg =
    tone === "green"
      ? "bg-[var(--brand-green)]/25"
      : "bg-[var(--brand-yellow)]/25";

  return (
    <div className={`rounded-2xl ${bg} px-4 py-3`}>
      <div className="font-medium">{name}</div>
    </div>
  );
}

export default function AcademicsPage() {
  return (
    <div className="space-y-12">
      <section>
        <h1 className="text-3xl font-semibold">Academics</h1>
        <p className="mt-3 max-w-3xl">
          Our academic programme is designed to build strong foundations in literacy,
          numeracy, and critical thinking, while supporting every learner to reach
          their potential.
        </p>
      </section>

      {/* Curriculum / Assessment / Learner Support (yellow 25%) */}
      <section className="rounded-3xl bg-[var(--brand-yellow)]/25 p-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <h2 className="text-xl font-semibold">Curriculum</h2>
            <p className="mt-2">
              [Curriculum overview to be added: subjects offered by grade, key learning
              areas, and teaching approach.]
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold">Assessment</h2>
            <p className="mt-2">
              [Assessment approach to be added: continuous assessment, tests, projects,
              and end-of-term examinations.]
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold">Learner Support</h2>
            <p className="mt-2">
              [Learner support to be added: remedial support, guidance, enrichment, and
              inclusive learning support.]
            </p>
          </div>
        </div>
      </section>

      {/* Sport & Extra-Curricular */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">
              Sport and Extra-Curricular Activities
            </h2>
            <p className="mt-2 max-w-3xl">
              We encourage learners to participate in sport and cultural activities that
              develop teamwork, discipline, confidence, and leadership.
            </p>
          </div>

          <Link
            href="/contact"
            className="hidden rounded-xl border border-current px-4 py-2 text-sm hover:bg-[var(--brand-yellow)]/20 md:inline-block"
          >
            Enquire
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {activities.map((a) => (
            <ToneCard key={a.name} name={a.name} tone={a.tone} />
          ))}
        </div>
      </section>
    </div>
  );
}
