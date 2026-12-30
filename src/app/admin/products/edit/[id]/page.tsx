"use client";

import { useParams } from "next/navigation";
import ProductForm from "@/components/admin/ProductForm";
import { Note, useSiteContent } from "@/components/admin/ui";
import { useProducts } from "@/components/admin/useProducts";

export default function EditProductPage() {
  const id = decodeURIComponent(useParams<{ id: string }>().id);
  const { products, problem } = useProducts();
  const { content, loading } = useSiteContent();
  if (problem) return <Note notice={{ text: problem, tone: "red" }} />;
  if (!products || !content) return loading ?? <Note notice={{ text: "Loading" }} />;
  const product = products.find((item) => item.id === id);
  if (!product) return <Note notice={{ text: "This product is not in your list any more.", tone: "red" }} />;
  return <ProductForm key={id} product={product} products={products} content={content} />;
}
