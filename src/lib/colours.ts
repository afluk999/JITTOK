import { colourGroups } from "@/data/drop";
import type { FirebaseProduct } from "@/lib/productService";

const styleOf = (slug: string) => colourGroups.find((slugs) => slugs.includes(slug));

// "Light Blue / Red" is the shirt's own colour first, then the print.
export function getColourName(product: FirebaseProduct) {
  return product.variant?.split("/")[0].trim() || product.name;
}

// The slug that all colours of one shirt share: chosen in admin, or from the list in drop.ts. An empty choice means "on its own".
export function getStyle(product: FirebaseProduct) {
  if (product.colourOf !== undefined) return product.colourOf || product.slug;
  return styleOf(product.slug)?.[0] ?? product.slug;
}

// Every colour of this product's style, in the order they are offered. Just the product itself when it has no other colours.
export function getColours(product: FirebaseProduct, products: FirebaseProduct[]) {
  const style = getStyle(product);
  const others = products.filter((item) => item.slug !== product.slug && getStyle(item) === style);
  if (others.length === 0) return [product];
  const place = (item: FirebaseProduct) => item.slug === style ? -1 : products.findIndex(({ slug }) => slug === item.slug);
  return [product, ...others].sort((a, b) => place(a) - place(b));
}

// One entry per style, where its first colour stood in the list. Colours missing from the list are added when all products are given. Each colour keeps its own page, stock and cart line.
export function groupColours(products: FirebaseProduct[], all = products) {
  const seen = new Set<string>();
  return products.flatMap((product) => {
    if (seen.has(product.slug)) return [];
    const colours = getColours(product, all);
    colours.forEach(({ slug }) => seen.add(slug));
    return [colours];
  });
}
