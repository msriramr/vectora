import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vectora - Academic Optimizer",
  description: "Scenario-based academic planning and admissions strategy for families"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
