import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getHomeContent, resolveCollectionSlug } from "@/lib/contentService";
import { getProductsByCollection, type FirebaseProduct } from "@/lib/productService";
import { pageMetadata } from "@/lib/seo";
import CollectionPage from "./collection-client";

export const revalidate = 60;
// Build each collection page on its first visit, then refresh it every minute.
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

// A failed read throws, so an outage is never shown (or cached) as "not found".
const getCollection = cache(async (slug: string) => {
  const { collectionsList } = await getHomeContent();
  return collectionsList.find((item) => item.slug === resolveCollectionSlug(slug)) ?? null;
});
const getCollectionProducts = cache((slug: string) =>
  getProductsByCollection(slug).catch((error) => {
    console.error("COLLECTION PRODUCT LOAD ERROR:", error);
    return null;
  }),
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = await getCollection((await params).slug);
  if (!collection) return { title: "Collection not found", robots: { index: false, follow: false } };
  const live = collection.status === "live";
  const products = live ? await getCollectionProducts(collection.slug) : null;
  return pageMetadata({
    title: `${collection.name} T-Shirts`,
    description: `Shop ${collection.name} T-shirts from JITTOK: premium streetwear fits in limited drops, with delivery across India.`,
    path: `/collections/${encodeURIComponent(collection.slug)}`,
    image: products?.[0]?.images?.[0],
    // Empty collections come back to Google once they have products.
    index: live && products?.length !== 0,
  });
}

export default async function Page({ params }: Props) {
  const collection = await getCollection((await params).slug);
  if (!collection) notFound();
  const products = collection.status === "live" ? await getCollectionProducts(collection.slug) : null;
  return (
    <CollectionPage
      key={collection.slug}
      meta={collection}
      initialProducts={JSON.parse(JSON.stringify(products)) as FirebaseProduct[] | null}
    />
  );
}
