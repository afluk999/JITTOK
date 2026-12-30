import { colourGroups } from "@/data/drop";
import type { FirebaseProduct } from "@/lib/productService";

const styleOf = (slug: string) => colourGroups.find((slugs) => slugs.includes(slug));

// "Light Blue / Red" is the shirt's own colour first, then the print.
export function getColourName(product: FirebaseProduct) {
  return product.variant?.split("/")[0].trim() || product.name;
}

// Every colour of this product's style, in the order they are offered. Just the product itself when it has no other colours.
export function getColours(product: FirebaseProduct, products: FirebaseProduct[]) {
  const slugs = styleOf(product.slug);
  if (!slugs) return [product];
  return slugs.flatMap((slug) => slug === product.slug ? product : products.find((item) => item.slug === slug) ?? []);
}

// One entry per style, where its first colour stood in the list. Each colour keeps its own page, stock and cart line.
export function groupColours(products: FirebaseProduct[]) {
  const seen = new Set<string>();
  return products.flatMap((product) => {
    if (seen.has(product.slug)) return [];
    const colours = getColours(product, products);
    colours.forEach(({ slug }) => seen.add(slug));
    return [colours];
  });
}
