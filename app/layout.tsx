import "./globals.css";
import type { Metadata, Viewport } from "next";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { SCHOOL } from "@/config/school";
import BrandProvider from "./components/BrandProvider";

// Ensures proper rendering on smaller devices.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: SCHOOL.schoolName,
  description: `Official website of ${SCHOOL.schoolName}`,
  icons: {
    icon: SCHOOL.faviconPath,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-white text-slate-900">
        <BrandProvider>
          <Navbar />
          <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            {children}
          </main>
          <Footer />
        </BrandProvider>
      </body>
    </html>
  );
}
