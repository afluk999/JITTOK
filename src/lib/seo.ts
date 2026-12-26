import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import type { FirebaseProduct } from "@/lib/productService";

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

export function absoluteUrl(pathOrUrl: string) {
  return new URL(pathOrUrl, SITE_URL).href;
}

export function productUrl(product: Pick<FirebaseProduct, "slug">) {
  return `${SITE_URL}/product/${encodeURIComponent(product.slug)}`;
}

/*
 * The product name in the words people search with. The site shows the short
 * name ("Camo Raglan"); Google gets "Camo Raglan Long Sleeve T-Shirt".
 */
export function getSearchName(product: Pick<FirebaseProduct, "name" | "slug" | "category">) {
  let name = product.name.trim();
  if (product.slug.includes("long-sleeve") && !/long[ -]sleeve/i.test(name)) name += " Long Sleeve";
  if (product.category === "T-Shirts" && !/shirt|\btee\b/i.test(name)) name += " T-Shirt";
  return name;
}
