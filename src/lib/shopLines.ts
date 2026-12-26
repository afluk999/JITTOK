import type { ShopLine } from "@/lib/contentService";
import { getProductCollection, type FirebaseProduct } from "@/lib/productService";

export function getLineProducts(line: ShopLine, products: FirebaseProduct[]) {
  return products.filter((product) => line.products?.includes(product.slug) || (product.storeCategory
    ? line.collections.includes("store")
    : line.collections.includes(getProductCollection(product))));
}

// Takes one product from each collection in turn, so a short list shows variety.
export function mixProducts(products: FirebaseProduct[], count: number) {
  const groups = new Map<string, FirebaseProduct[]>();
  for (const product of products) {
    const key = product.storeCategory || getProductCollection(product);
    groups.set(key, [...(groups.get(key) ?? []), product]);
  }
  const mixed: FirebaseProduct[] = [];
  for (let turn = 0; mixed.length < products.length; turn += 1) {
    for (const group of groups.values()) if (group[turn]) mixed.push(group[turn]);
  }
  return mixed.slice(0, count);
}

// Same collection first, then a mix of everything else that is in stock.
export function getSuggestions(product: FirebaseProduct, products: FirebaseProduct[], count = 6) {
  const others = products.filter((item) => item.slug !== product.slug && item.status !== "sold-out" && item.stock > 0);
  const collection = getProductCollection(product);
  const same = others.filter((item) => getProductCollection(item) === collection).slice(0, Math.ceil(count / 2));
  return [...same, ...mixProducts(others.filter((item) => !same.includes(item)), count)].slice(0, count);
}
