import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Footer from "@/components/Footer";
import ProductBrowser from "@/components/ProductBrowser";
import { resolveCollectionSlug, type CollectionDefinition } from "@/lib/contentService";
import { getServerHome, getServerProducts } from "@/lib/serverCatalog";
import { productBelongsToCollection, type FirebaseProduct } from "@/lib/productService";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateStaticParams() {
  return (await getServerHome()).content.collectionsList.map(({ slug }) => ({ slug }));
}
type Props = { params: Promise<{ slug: string }> };

async function findCollection(slug: string) {
  const { content } = await getServerHome();
  return content.collectionsList.find((item) => item.slug === resolveCollectionSlug(slug)) ?? null;
}

async function getCollectionProducts(collection: CollectionDefinition) {
  if (collection.status !== "live") return [];
  return (await getServerProducts()).filter((product) => productBelongsToCollection(product, collection.slug))
    .sort((a, b) => (a.collectionOrder ?? 999) - (b.collectionOrder ?? 999));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = await findCollection((await params).slug);
  if (!collection) return { title: "Collection not found", robots: { index: false, follow: false } };
  const products = await getCollectionProducts(collection);
  return pageMetadata({
    title: `${collection.name} T-Shirts`,
    description: `Shop the JITTOK ${collection.name} collection. Free shipping on prepaid orders and cash on delivery across India.`,
    path: `/collections/${collection.slug}`,
    image: products[0]?.images[0],
    // Joins Google by itself once the collection has a product.
    index: products.length > 0,
  });
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const collection = await findCollection(slug);
  if (!collection) notFound();
  if (collection.slug !== slug) redirect(`/collections/${collection.slug}`);

  const products = await getCollectionProducts(collection);

  return <>
    <main className="jt jt-page"><div className="jt-wrap">
      <nav className="jt-crumbs" aria-label="Breadcrumb"><Link href="/collections">Collection</Link><span aria-hidden="true">/</span><span>{collection.name}</span></nav>
      <div className="jt-head"><h1 className="jt-title">{collection.name}</h1></div>
      <ProductBrowser products={JSON.parse(JSON.stringify(products)) as FirebaseProduct[]}
        empty={{ title: `${collection.name} is coming soon`, text: "We are still working on this one. Follow @jittok.in on Instagram to see it first." }} />
    </div></main>
    <Footer />
  </>;
}
