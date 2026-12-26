import { cache } from "react";
import { unstable_cache } from "next/cache";
import { getPublicProducts } from "@/lib/productService";
import { getHomeContent, defaultHomeContent } from "@/lib/contentService";

/*
 * The database is read at most about once a minute, however many people visit.
 * Saving in admin clears this straight away (see /api/refresh). The cart and
 * checkout do not use it: they always check the latest price and stock.
 */
export const SHOP_TAG = "shop";
const kept = { revalidate: 60, tags: [SHOP_TAG] };
const readProducts = unstable_cache(getPublicProducts, ["shop-products"], kept);
const readContent = unstable_cache(getHomeContent, ["shop-content"], kept);

// One catalogue read per request, shared by metadata and every section.
export const getServerProducts = cache(readProducts);
export const getServerProduct = cache(async (slug: string) =>
  (await getServerProducts()).find((product) => product.slug === slug) ?? null);
export const getServerHome = cache(async () => ({
  content: await readContent().catch(() => defaultHomeContent),
  renderedAt: Date.now(),
}));
