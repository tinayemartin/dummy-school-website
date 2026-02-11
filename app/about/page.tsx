import Image from "next/image";
import { SCHOOL } from "@/config/school";

export default function AboutPage() {
  return (
    <div className="space-y-16">
      {/* ABOUT INTRO */}
      <section>
        <h1 className="text-3xl font-semibold mb-4">About Our School</h1>
        <p className="max-w-3xl">
          {SCHOOL.schoolName} is committed to providing quality
          education built on discipline, excellence, and holistic learner
          development.
        </p>
      </section>

      {/* VISION / MISSION / VALUES */}
      <section className="rounded-3xl bg-[var(--brand-yellow)]/25 p-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <h3 className="text-xl font-semibold">Our Vision</h3>
            <p className="mt-2">
              To provide the best quality education to our children as we prepare them for secondary education.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-semibold">Our Mission</h3>
            <p className="mt-2">
              To provide high quality relevant primary education to all children through the development of intellectual, physical, social and cultural aspects by means of formal education.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-semibold">Our Values</h3>
            <p className="mt-2">
              We are committed to high quality standards and honest dealings. We appreciate and recognise high flyers. We adhere to highest standard of integrity. We trust and respect one another. We abhore bad practice.
            </p>
          </div>
        </div>
      </section>

      {/* STAFF SECTION */}
      <section>
        <h2 className="text-2xl font-semibold mb-8">Our Staff</h2>

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {SCHOOL.staff.map((member) => (
            <div
              key={member.name}
              className="rounded-2xl border p-6 text-center bg-white"
            >
              <div className="mx-auto mb-4 h-32 w-32 overflow-hidden rounded-full bg-gray-200">
                <Image
                  src={member.photoPath}
                  alt={member.name}
                  width={128}
                  height={128}
                  className="h-full w-full object-cover"
                />
              </div>

              <h3 className="font-semibold">{member.name}</h3>
              <p className="text-sm">{member.title}</p>
              <p className="mt-2 text-xs text-slate-600">
                {member.qualificationsPlaceholder}
              </p>

            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
