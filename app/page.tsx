import Link from "next/link";
import HeroCarousel from "../components/HeroCarousel";
import { SCHOOL } from "@/config/school";

export default function HomePage() {
  return (
    <div className="space-y-12">
      {/* HERO with carousel background */}
      <section className="relative overflow-hidden rounded-3xl border border-black/10">
        <div className="relative h-[360px] sm:h-[420px] md:h-[520px]">
          <HeroCarousel
            images={[
              "/hero/1.jpg",
              "/hero/2.jpg",
              "/hero/3.jpg",
              "/hero/4.jpg",
              "/hero/5.jpg",
            ]}
            intervalMs={6500}
          />

          <div className="relative z-10 flex h-full items-center">
            <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
              <span className="inline-block rounded-full bg-white/85 px-4 py-1 text-sm text-black">
                Official School Website
              </span>

              <h1 className="mt-4 text-4xl font-cloister text-white sm:text-5xl md:text-7xl lg:text-8xl">
                {SCHOOL.schoolName}
              </h1>

              <p className="mt-3 max-w-2xl text-white/90">
                This is the welcome message.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:gap-4">
                <Link
                  href="/admissions"
                  className="rounded-xl bg-white px-6 py-3 text-sm font-medium text-black hover:opacity-90"
                >
                  Admissions
                </Link>

                <Link
                  href="/contact"
                  className="rounded-xl border border-white/70 px-6 py-3 text-sm font-medium text-white hover:bg-white/15"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Existing sections can remain below */}
    </div>
  );
}
