"use client";

import Link from "next/link";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import RecentOrders from "@/components/RecentOrders";
import { getProductId } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import type { FirebaseProduct } from "@/lib/productService";

export default function SavedItems({ products }: { products: FirebaseProduct[] }) {
  const { isWishlisted } = useWishlist();
  const saved = products.filter((product) => isWishlisted(getProductId(product)));
  return <>
    <main className="jt jt-page"><div className="jt-wrap">
      <div className="jt-head"><h1 className="jt-title">Saved items</h1></div>
      {saved.length > 0
        ? <div className="jt-grid">{saved.map((product) => <ProductCard key={product.slug} product={product} />)}</div>
        : <div className="jt-empty"><h2>Nothing saved yet</h2><p>Tap the heart on any product to keep it here. You do not need an account.</p><Link href="/collections" className="jt-btn">Shop the collection</Link></div>}
      <RecentOrders />
    </div></main>
    <Footer />
  </>;
}
