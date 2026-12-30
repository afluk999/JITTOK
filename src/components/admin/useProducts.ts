"use client";

import { useCallback, useEffect, useState } from "react";
import { errorText } from "@/components/admin/ui";
import { getProducts, type AdminProduct } from "@/lib/productService";

export function useProducts() {
  const [products, setProducts] = useState<AdminProduct[] | null>(null);
  const [problem, setProblem] = useState("");
  const reload = useCallback(() => getProducts().then(setProducts, (error) => setProblem(errorText(error))), []);
  useEffect(() => { void reload(); }, [reload]);
  return { products, problem, reload };
}
