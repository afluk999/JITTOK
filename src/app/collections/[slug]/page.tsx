import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Footer from "@/components/Footer";
import ProductBrowser from "@/components/ProductBrowser";
import { resolveCollectionSlug } from "@/lib/contentService";
import { getServerHome, getServerProducts } from "@/lib/serverCatalog";
import { productBelongsToCollection, type FirebaseProduct } from "@/lib/productService";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

async function findCollection(slug: string) {
  const { content } = await getServerHome();
  return content.collectionsList.find((item) => item.slug === resolveCollectionSlug(slug)) ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = await findCollection((await params).slug);
  if (!collection) return { title: "Collection not found", robots: { index: false, follow: false } };
  return {
    title: `${collection.name} T-Shirts`,
    description: `Shop the JITTOK ${collection.name} collection. Free shipping on prepaid orders and cash on delivery across India.`,
    alternates: { canonical: `https://jittok.in/collections/${collection.slug}` },
  };
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const collection = await findCollection(slug);
  if (!collection) notFound();
  if (collection.slug !== slug) redirect(`/collections/${collection.slug}`);

  const products = collection.status === "live"
    ? (await getServerProducts()).filter((product) => productBelongsToCollection(product, collection.slug))
      .sort((a, b) => (a.collectionOrder ?? 999) - (b.collectionOrder ?? 999))
    : [];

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
