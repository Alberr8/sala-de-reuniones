import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sala de reuniones",
  description: "Dos Claudes se reúnen, siguen una agenda y salen con acta y decisiones.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
