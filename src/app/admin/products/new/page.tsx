"use client";

import ProductForm from "@/components/admin/ProductForm";
import { Note, useSiteContent } from "@/components/admin/ui";
import { useProducts } from "@/components/admin/useProducts";

export default function NewProductPage() {
  const { products, problem } = useProducts();
  const { content, loading } = useSiteContent();
  if (problem) return <Note notice={{ text: problem, tone: "red" }} />;
  if (!products || !content) return loading ?? <Note notice={{ text: "Loading" }} />;
  return <ProductForm product={null} products={products} content={content} />;
}
