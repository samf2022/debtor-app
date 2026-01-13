import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cobros - Sistema de Gestión de Cobranzas",
  description: "Sistema de gestión de cobros bimonetario para negocios en Venezuela",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
