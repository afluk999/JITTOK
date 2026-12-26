import HomeSections from "@/components/HomeSections";
import Footer from "@/components/Footer";
import JittokStructuredData from "@/components/JittokStructuredData";
import { type HomeContent } from "@/lib/contentService";
import { getServerHome, getServerProducts } from "@/lib/serverCatalog";
import type { FirebaseProduct } from "@/lib/productService";

export const dynamic = "force-dynamic";
export const metadata = { alternates: { canonical: "https://jittok.in" } };

export default async function Home() {
  const [{ content, renderedAt }, products] = await Promise.all([
    getServerHome(),
    getServerProducts().catch(() => [] as FirebaseProduct[]),
  ]);
  const plain = JSON.parse(JSON.stringify({ content, products })) as { content: HomeContent; products: FirebaseProduct[] };
  return <>
    <main>
      <JittokStructuredData content={content} />
      <HomeSections content={plain.content} products={plain.products} now={renderedAt} />
    </main>
    <Footer />
  </>;
}
