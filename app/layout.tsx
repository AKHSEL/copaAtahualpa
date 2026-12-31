import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_NAME, siteUrl } from "@/lib/siteMetadata";

const description = "Partidos, resultados y tabla de posiciones de la Copa Atahualpa, categorías Master y Libre.";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description,
  openGraph: { title: SITE_NAME, description, siteName: SITE_NAME, locale: "es_PE", type: "website" },
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-[var(--bg)] text-[var(--text)] antialiased">
        {children}
      </body>
    </html>
  );
}

