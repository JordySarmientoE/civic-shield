import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CivicShield",
  description: "Cobertura electoral trazable con señales de riesgo informacional explicables."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
