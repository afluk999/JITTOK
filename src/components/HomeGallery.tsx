import Link from "next/link";
import ProductImage from "@/components/ProductImage";
import type { GalleryItem } from "@/lib/contentService";
import { mixProducts } from "@/lib/shopLines";
import { getProductImage, type FirebaseProduct } from "@/lib/productService";

// Six tall photos with one Shop now button in the centre.
export default function HomeGallery({ items, products }: { items: GalleryItem[]; products: FirebaseProduct[] }) {
  const fill = mixProducts(products, 12).slice(-6);
  const tiles = Array.from({ length: 6 }, (_, index) => {
    if (items[index]?.image) return { image: items[index].image, link: items[index].link || "/collections", name: "Shop the collection" };
    const product = fill[index];
    const photo = product && (getProductImage(product, "back") ?? getProductImage(product, "front"));
    return photo ? { image: photo.url, link: `/product/${product.slug}`, name: product.name } : null;
  }).filter((tile) => tile !== null);
  if (tiles.length < 6) return null;

  return <section className="jt jt-gallery" aria-label="The JITTOK look">
    {tiles.map((tile, index) => <Link key={index} href={tile.link} aria-label={tile.name}>
      <ProductImage src={tile.image} alt="" sizes="(max-width: 760px) 33vw, 17vw" />
    </Link>)}
    <Link href="/collections" className="jt-btn jt-gallery__cta">Shop now</Link>
  </section>;
}
