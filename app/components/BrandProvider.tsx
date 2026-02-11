"use client";

import { SCHOOL } from "@/config/school";
import type { CSSProperties, ReactNode } from "react";

type BrandStyle = CSSProperties & {
  ["--brand-green"]?: string;
  ["--brand-yellow"]?: string;
  ["--brand-background"]?: string;
  ["--brand-text"]?: string;
};

export default function BrandProvider({ children }: { children: ReactNode }) {
  const style: BrandStyle = {
    "--brand-green": SCHOOL.brandColors.green,
    "--brand-yellow": SCHOOL.brandColors.yellow,
    "--brand-background": SCHOOL.brandColors.background,
    "--brand-text": SCHOOL.brandColors.text,
  };

  return (
    <div style={style}>
      {children}
    </div>
  );
}
