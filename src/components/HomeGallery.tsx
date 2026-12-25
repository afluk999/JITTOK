import Link from "next/link";
import ProductImage from "@/components/ProductImage";
import Reveal from "@/components/Reveal";
import type { GalleryItem } from "@/lib/contentService";
import type { FirebaseProduct } from "@/lib/productService";

// Six tall, reel-shaped photos. Each one opens the shirt in it.
export default function HomeGallery({ items, products }: { items: GalleryItem[]; products: FirebaseProduct[] }) {
  return <section className="jt jt-gallery" aria-label="The JITTOK look">
    <div className="jt-gallery__rail">
      {Array.from({ length: 6 }, (_, index) => {
        const item = items[index];
        const link = item?.link || "/collections";
        const product = products.find((candidate) => link === `/product/${candidate.slug}`);
        return <Reveal key={index} className="jt-gallery__slot" delay={index * 0.07}>
          <Link href={link} aria-label={product ? product.name : "Shop the collection"}>
            {item?.image ? <ProductImage src={item.image} alt="" sizes="(max-width: 760px) 62vw, 320px" /> : <span className="jt-placeholder">Photo coming soon</span>}
            {product ? <span className="jt-gallery__name">{product.name}</span> : null}
          </Link>
        </Reveal>;
      })}
    </div>
  </section>;
}
