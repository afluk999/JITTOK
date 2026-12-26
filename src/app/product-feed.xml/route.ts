import { getServerHome, getServerProducts } from "@/lib/serverCatalog";
import { buildProductFeed } from "@/lib/productFeed";

export const dynamic = "force-dynamic";

// If the catalogue cannot be read this fails with a 500, so shopping sites keep
// the last good list instead of removing every product.
export async function GET() {
  const [products, { content }] = await Promise.all([getServerProducts(), getServerHome()]);
  return new Response(buildProductFeed(products, content.checkout), {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" },
  });
}
