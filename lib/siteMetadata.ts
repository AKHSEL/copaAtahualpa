import type { Metadata } from "next";

export const SITE_NAME = "Copa Atahualpa";

// Named here because a page with its own openGraph drops the inherited image.
const previewImage = { url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Escudo de la Copa Atahualpa" };

/** Title and preview text for a page. */
export function pageMetadata(title: string, description: string): Metadata {
  return { title, description, openGraph: { title: `${title} · ${SITE_NAME}`, description, siteName: SITE_NAME, locale: "es_PE", type: "website", images: [previewImage] } };
}

/** SITE_URL wins; on Vercel the production domain is known at build time. */
export function siteUrl(): URL {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return new URL(process.env.SITE_URL || (host ? `https://${host}` : "http://localhost:3000"));
}
