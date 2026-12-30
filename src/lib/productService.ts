import { resolveCollectionSlug } from "@/lib/contentService";
import { dropProducts, isDropSlug, mergeCatalogue, retiredSlugs } from "@/data/drop";
import { adminFirestore, firestore, showChangesNow } from "@/lib/firestoreAccess";

export type ProductStatus =
  | "draft"
  | "published"
  | "sold-out"
  | "archived";

export type ProductBadge =
  | "none"
  | "new"
  | "bestseller"
  | "limited"
  | "sold-out";

export type ProductImageRole = "front" | "back" | "gallery";

export type ProductImageFit = "cover" | "contain";

export type ProductImageRatio =
  | "original"
  | "1:1"
  | "4:5"
  | "16:9"
  | "9:16";

export type ProductImageSetting = {
  url: string;
  role: ProductImageRole;
  fit: ProductImageFit;
  ratio: ProductImageRatio;
  positionX: number;
  positionY: number;
  order: number;
};

export type FirebaseProduct = {
  id?: string;

  slug: string;
  name: string;
  variant: string;
  category: string;

  /*
   * Existing price fields.
   * These are preserved so older product components continue working.
   */
  price: number;
  displayPrice: string;

  /*
   * New pricing fields.
   */
  originalPrice?: number;
  sellingPrice?: number;

  description: string;

  /*
   * Existing image array.
   */
  images: string[];

  /*
   * Advanced image configuration.
   */
  imageSettings?: ProductImageSetting[];

  sizes: string[];
  stock: number;
  sizeStock?: Record<string, number>;

  status?: ProductStatus;
  badge?: ProductBadge;

  /*
   * Homepage row toggles — a product can appear on either or both
   * of these sections, independent of Featured/New Arrival/Collection.
   */
  isBestSeller?: boolean;

  /*
   * Which Store category this product belongs to (e.g. "shades",
   * "watches"). Separate system from Category/Collection — powers
   * the /Store page's filter buttons.
   */
  storeCategory?: string;

  // Shows this product in the homepage "Store Best Sellers" row,
  // independent of the main isBestSeller toggle.
  isStoreBestSeller?: boolean;
  storeBestSellerOrder?: number;

  /*
   * Which collection page this product belongs to
   * (e.g. "ringer", "raglan-half", "raglan-full", "lovely").
   * Leave undefined for products not shown on a collection page.
   */
  collection?: string;
  collectionOrder?: number;

  /*
   * Admin-editable text blocks shown on the product page.
   * productDetails: one bullet point per line.
   * The other three power the collapsible accordions.
   * All optional — the product page falls back to sensible
   * default text when these are left blank.
   */
  productDetails?: string;
  shippingReturns?: string;
  materialCare?: string;
  sizeGuideText?: string;

  homepageOrder?: number;
  bestSellerOrder?: number;

  // Another colour of the product with this slug. "" = always on its own.
  colourOf?: string;

  /*
   * Only for shirts that also have a starting version in drop.ts. Shoppers can
   * read this document, so the website knows to leave the shirt out.
   */
  hidden?: boolean;

  createdAt?: unknown;
  updatedAt?: unknown;
  archivedAt?: unknown;
};

/*
 * Firestore does not accept undefined values.
 * This removes optional fields that were not filled in.
 */
function removeUndefinedFields<T extends Record<string, unknown>>(
  data: T,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined),
  );
}

/*
 * Adds safe defaults to older products already stored in Firestore.
 * This does not modify those products permanently.
 */
function normaliseProduct(product: FirebaseProduct): FirebaseProduct {
  const sellingPrice = product.sellingPrice ?? product.price;
  const originalPrice = product.originalPrice ?? product.price;
  const status = product.status ?? "published";

  const imageSettings =
    product.imageSettings ??
    product.images.map((url, index) => ({
      url,
      role:
        index === 0
          ? ("front" as ProductImageRole)
          : index === 1
            ? ("back" as ProductImageRole)
            : ("gallery" as ProductImageRole),
      fit: "cover" as ProductImageFit,
      ratio: "original" as ProductImageRatio,
      positionX: 50,
      positionY: 50,
      order: index,
    }));

  return {
    ...product,
    sellingPrice,
    originalPrice,
    status,
    badge: product.badge ?? "none",
    imageSettings,
  };
}

/*
 * Draft and archived products are hidden from the public website.
 * Sold-out products remain visible.
 */

/*
 * Returns the actual selling price.
 * It also supports products created before sellingPrice was added.
 */
export function getProductSellingPrice(
  product: FirebaseProduct,
): number {
  return product.sellingPrice ?? product.price;
}

/*
 * Returns the original price only when it is higher
 * than the current selling price.
 */
export function getProductOriginalPrice(
  product: FirebaseProduct,
): number | null {
  const sellingPrice = getProductSellingPrice(product);
  const originalPrice = product.originalPrice ?? product.price;

  return originalPrice > sellingPrice ? originalPrice : null;
}

/*
 * Every product for the admin panel: hidden ones, shirts that only have their
 * starting version in drop.ts (inCode), and old tees left off the site (retired).
 */
export type AdminProduct = FirebaseProduct & { id: string; status: ProductStatus; inCode: boolean; retired: boolean };

function toAdminProduct(product: FirebaseProduct, inCode: boolean): AdminProduct {
  const normal = normaliseProduct(product);
  return { ...normal, id: product.id ?? product.slug, status: normal.hidden ? "draft" : normal.status ?? "published", inCode, retired: retiredSlugs.has(product.slug) };
}

export async function getProducts(): Promise<AdminProduct[]> {
  const { collection, getDocs, db } = await adminFirestore();
  const snapshot = await getDocs(collection(db, "products"));
  const saved = snapshot.docs.map((item) => toAdminProduct({ ...item.data(), id: item.id } as FirebaseProduct, false))
    .sort((a, b) => createdSeconds(b) - createdSeconds(a));
  const taken = new Set(saved.map((product) => product.slug));
  return [...saved, ...dropProducts.filter((product) => !taken.has(product.slug)).map((product) => toAdminProduct(product, true))];
}

function createdSeconds(product: FirebaseProduct) {
  return (product.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
}

// Public queries must constrain status: Firestore rules are not result filters.
async function fetchPublicProducts(): Promise<FirebaseProduct[]> {
  const { collection, getDocsFromServer, query, where, db } = await firestore();
  const snapshot = await getDocsFromServer(query(collection(db, "products"), where("status", "in", ["published", "sold-out"])));
  return mergeCatalogue(snapshot.docs.map(item => normaliseProduct({ ...item.data(), id: item.id } as FirebaseProduct)));
}

// Several sections on one page need the catalogue. In the browser they share
// one read for 30 seconds, which saves Firestore's daily free reads.
let publicRequest: { value: Promise<FirebaseProduct[]>; expires: number } | null = null;
export async function getPublicProducts(): Promise<FirebaseProduct[]> {
  if (typeof window === "undefined") return fetchPublicProducts();
  if (!publicRequest || publicRequest.expires < Date.now()) {
    const request = { value: fetchPublicProducts(), expires: Date.now() + 30000 };
    publicRequest = request;
    request.value.catch(() => { if (publicRequest === request) publicRequest = null; });
  }
  return publicRequest.value;
}

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "4XL", "5XL"];

// Sizes without repeats and in wearing order, however they were typed in admin.
export function getProductSizes(product: Pick<FirebaseProduct, "sizes">): string[] {
  const unique = Array.from(new Set((product.sizes ?? []).map(size => size.trim()).filter(Boolean)));
  if (unique.length === 0) return ["Free Size"];
  const rank = (size: string) => { const index = SIZE_ORDER.indexOf(size.toUpperCase()); return index < 0 ? SIZE_ORDER.length : index; };
  return unique.map((size, index) => ({ size, index }))
    .sort((a, b) => rank(a.size) - rank(b.size) || a.index - b.index).map(entry => entry.size);
}

export function isProductSoldOut(product: Pick<FirebaseProduct, "status" | "stock">) {
  return product.status === "sold-out" || Number(product.stock || 0) <= 0;
}

export function getProductImage(product: FirebaseProduct, role: "front" | "back") {
  const settings = [...(product.imageSettings ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const front = settings.find(image => image.role === "front") ?? settings[0];
  const chosen = role === "front" ? front : settings.find(image => image.role === "back") ?? settings.find(image => image !== front);
  const url = chosen?.url || product.images?.[role === "front" ? 0 : 1];
  if (!url) return null;
  return { url, fit: chosen?.fit ?? "cover", position: `${chosen?.positionX ?? 50}% ${chosen?.positionY ?? 50}%` };
}

// Some saved descriptions are only a word or two typed as a filler ("Hy").
export function getProductDescription(product: Pick<FirebaseProduct, "description">) {
  const text = product.description?.trim() ?? "";
  return text.length >= 15 ? text : "";
}

// Products tagged with the collection match directly. Products with NO
// collection tag still match when their name contains the collection
// name (e.g. "WAFFLE 01 (BLACK)" belongs to Waffle).
export function productBelongsToCollection(p: FirebaseProduct, slug: string) {
  const wanted = resolveCollectionSlug(slug);
  if (p.collection && p.collection.trim()) {
    return resolveCollectionSlug(p.collection) === wanted;
  }
  const label = [p.name, p.slug, p.category].filter(Boolean).join(" ").toLowerCase();
  return new RegExp(`(^|[^a-z])${wanted}([^a-z]|$)`).test(label);
}

const NAMED_COLLECTIONS = ["ringer", "raglan", "waffle", "polo", "slub", "henley", "crewneck"];

// The saved collection, or the one its name shows ("BLACK WAFFLE" is Waffle).
export function getProductCollection(product: FirebaseProduct): string {
  const saved = resolveCollectionSlug(product.collection);
  return saved || NAMED_COLLECTIONS.find(slug => productBelongsToCollection(product, slug)) || "";
}

export async function getProductsByCollection(slug: string) {
  return (await getPublicProducts()).filter(p => productBelongsToCollection(p, slug))
    .sort((a,b) => (a.collectionOrder ?? 999) - (b.collectionOrder ?? 999));
}
export async function getProductsByCategory(category: string) {
  return (await getPublicProducts()).filter(p => p.category === category);
}
export async function getAllStoreProducts() {
  return (await getPublicProducts()).filter(p => Boolean(p.storeCategory));
}
// The shirts chosen in Admin > Home page, or the order set on the products when none are chosen.
export function getBestSellers(products: FirebaseProduct[], slugs: string[]) {
  const chosen = slugs.flatMap((slug) => products.find((product) => product.slug === slug) ?? []);
  if (chosen.length > 0) return chosen;
  return products.filter((product) => product.isBestSeller).sort((a, b) => (a.bestSellerOrder ?? 999) - (b.bestSellerOrder ?? 999));
}

export async function getProductBySlugFromFirebase(slug: string) {
  return (await getPublicProducts()).find(p => p.slug === slug) ?? null;
}

// The next free web address for a new product. Never one that an old or hidden product has.
export function freeSlug(wanted: string, products: Pick<FirebaseProduct, "slug">[]) {
  const base = wanted.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "product";
  const taken = (slug: string) => isDropSlug(slug) || retiredSlugs.has(slug) || products.some((product) => product.slug === slug);
  let slug = base;
  for (let number = 2; taken(slug); number += 1) slug = `${base}-${number}`;
  return slug;
}

// Hiding works through the status, except for shirts with a starting version in the code. See `hidden`.
function storedStatus(slug: string, status: ProductStatus | undefined): Partial<FirebaseProduct> {
  if (!status) return {};
  if (!isDropSlug(slug)) return { status };
  return status === "draft" || status === "archived" ? { status: "published", hidden: true } : { status, hidden: false };
}

export type ProductPatch = Partial<Omit<FirebaseProduct, "id" | "slug" | "hidden" | "createdAt" | "updatedAt" | "archivedAt">>;

// Saves the same or different changes to several products in one go. Fields set to undefined are cleared.
export async function saveProducts(changes: Array<{ product: AdminProduct; patch: ProductPatch }>) {
  if (changes.length === 0) return;
  if (changes.length > 200) throw new Error("Choose 200 products or fewer.");
  const { deleteField, doc, serverTimestamp, writeBatch, db } = await adminFirestore();
  const batch = writeBatch(db);
  for (const { product, patch } of changes) {
    const { status, ...rest } = patch;
    const price = patch.sellingPrice ?? patch.price;
    const data = {
      ...rest, ...storedStatus(product.slug, status),
      ...(price === undefined ? {} : { price, sellingPrice: price, displayPrice: `₹${price}` }),
      updatedAt: serverTimestamp(),
    };
    if (product.inCode) {
      const start = dropProducts.find((item) => item.slug === product.slug);
      if (!start) throw new Error("This product could not be found. Reload the page.");
      const { id, ...fields } = start;
      batch.set(doc(db, "products", id ?? product.slug), removeUndefinedFields({ ...fields, ...data, createdAt: serverTimestamp() }));
    } else {
      batch.update(doc(db, "products", product.id), Object.fromEntries(Object.entries(data).map(([key, value]) => [key, value === undefined ? deleteField() : value])));
    }
  }
  await batch.commit();
  await showChangesNow();
}

export async function createProduct(product: Omit<FirebaseProduct, "id">) {
  const { addDoc, collection, serverTimestamp, db } = await adminFirestore();
  const price = getProductSellingPrice(product);
  const result = await addDoc(collection(db, "products"), removeUndefinedFields({
    ...product, price, sellingPrice: price, displayPrice: `₹${price}`, originalPrice: product.originalPrice ?? price,
    status: product.status ?? "draft", createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  }));
  await showChangesNow();
  return result.id;
}

// A hidden copy to start a similar product from, for example another colour.
export async function duplicateProduct(product: AdminProduct, products: AdminProduct[]) {
  const { id, inCode, retired, hidden, createdAt, updatedAt, archivedAt, ...copy } = product;
  void id; void inCode; void retired; void hidden; void createdAt; void updatedAt; void archivedAt;
  return createProduct({ ...copy, name: `${copy.name} (copy)`, slug: freeSlug(`${copy.slug}-copy`, products), status: "draft", isBestSeller: false, badge: "none" });
}

// Cannot be undone. Shirts with a starting version in the code can only be hidden.
export async function deleteProduct(product: AdminProduct) {
  if (isDropSlug(product.slug)) throw new Error("This shirt can only be hidden.");
  const { deleteDoc, doc, db } = await adminFirestore();
  await deleteDoc(doc(db, "products", product.id));
  await showChangesNow();
}
