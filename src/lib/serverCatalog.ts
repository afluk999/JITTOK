import { cache } from "react";
import { getPublicProducts } from "@/lib/productService";
import { getHomeContent, defaultHomeContent } from "@/lib/contentService";

// One catalogue read per request, shared by metadata and every section.
export const getServerProducts = cache(getPublicProducts);
export const getServerProduct = cache(async (slug: string) =>
  (await getServerProducts()).find((product) => product.slug === slug) ?? null);
export const getServerHome = cache(async () => ({
  content: await getHomeContent().catch(() => defaultHomeContent),
  renderedAt: Date.now(),
}));
