import type { Metadata } from "next";

export const SITE_URL = "https://jittok.in";
const DEFAULT_IMAGE = "/hero/jittok-hero-desktop.jpg";

type PageSeo = {
  title: string;
  description: string;
  path: string;
  image?: string;
  // Set to false for pages that should stay out of Google.
  index?: boolean;
};

// The root layout adds "| JITTOK Store" to the title.
export function pageMetadata({ title, description, path, image, index = true }: PageSeo): Metadata {
  const url = SITE_URL + path;
  const images = [image || DEFAULT_IMAGE];
  return {
    title,
    description,
    alternates: { canonical: url },
    ...(index ? {} : { robots: { index: false, follow: true } }),
    openGraph: { type: "website", locale: "en_IN", siteName: "JITTOK", title, description, url, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
