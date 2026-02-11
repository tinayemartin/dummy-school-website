"use client";

import { useEffect, useMemo, useState } from "react";

type Props = {
  images: string[];
  intervalMs?: number; // time each image stays before switching
};

export default function HeroCarousel({ images, intervalMs = 6000 }: Props) {
  const safeImages = useMemo(() => images.filter(Boolean), [images]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (safeImages.length <= 1) return;
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % safeImages.length);
    }, intervalMs);
    return () => clearInterval(t);
  }, [safeImages.length, intervalMs]);

  if (safeImages.length === 0) return null;

  return (
    <div className="absolute inset-0">
      {safeImages.map((src, i) => {
        const active = i === index;
        return (
          <div
            key={src}
            className={[
              "absolute inset-0 bg-center bg-cover will-change-transform",
              "transition-opacity duration-1000 ease-in-out",
              active ? "opacity-100" : "opacity-0",
              active ? "animate-kenburns" : "",
            ].join(" ")}
            style={{ backgroundImage: `url(${src})` }}
            aria-hidden="true"
          />
        );
      })}

      {/* Dark overlay for readability */}
      <div className="absolute inset-0 bg-black/45" />
      {/* Slight gradient for nicer contrast at bottom */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/40" />
    </div>
  );
}
