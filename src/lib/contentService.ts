import { defaultHomePresentation, normalizeHomePresentation, validImageSource, type HomePresentation } from "@/lib/homePresentation";
import { adminFirestore, firestore, showChangesNow } from "@/lib/firestoreAccess";
import { defaultCheckoutSettings, normaliseCheckoutSettings, type CheckoutSettings } from "@/lib/checkout";
import { bestSellerSlugs, moreShirtSlugs, newShirtSlugs } from "@/data/drop";
import { DEFAULT_ANNOUNCEMENTS, DELIVERY_TIME, FALLBACK_WHATSAPP, SUPPORT_EMAIL } from "@/lib/site";

/*
 * Everything the owner can change in Admin, except products and orders. It is
 * one public document (siteContent/home), so nothing private belongs here.
 * Older documents also hold fields of the previous website. They are ignored.
 */
export type CollectionDefinition = {
  id: string;
  name: string;
  slug: string;

  // "live" = real product page with a grid. "coming-soon" = a
  // placeholder page. This single list drives both the admin
  // product form's Collection dropdown AND the actual
  // /collections/[slug] page — add a collection here once,
  // it shows up in both places automatically.
  status: "live" | "coming-soon";

  order: number;
};

export type CategoryDefinition = {
  id: string;
  name: string;
  order: number;
};

export type StoreCategoryDefinition = {
  id: string;
  name: string;
  slug: string;
  order: number;
};

/*
 * The three big homepage categories. Each one gathers one or more
 * collections, or the Store's accessories when "store" is listed.
 */
export type ShopLine = {
  id: string;
  name: string;
  tagline: string;
  image: string;
  collections: string[];
  // Extra products by slug, whatever collection they are in.
  products?: string[];
};

// A photo in the moving row at the end of the home page, and the shirt it opens. The size keeps its shape.
export type FilmPhoto = { src: string; width: number; height: number; slug: string };

export type AboutPoint = { title: string; text: string };

// Which parts of the home page are shown, in the order they appear.
export type HomeSectionVisibility = {
  hero: boolean;
  shopLines: boolean;
  newArrivals: boolean; // Best sellers. The old name is kept because it is saved in the database.
  newShirts: boolean;
  brandPhoto: boolean;
  moreShirts: boolean;
  campaign: boolean;
  community: boolean;
  film: boolean;
};

export type HomeContent = {
  presentation: HomePresentation;
  checkout: CheckoutSettings;
  shopLines: ShopLine[];
  // Product slugs for the rows on the home page. No best sellers chosen = the order set on the products.
  bestSellers: string[];
  newShirts: string[];
  moreShirts: string[];
  // Wide photo between the shirt rows.
  brandImage: string;
  // Banner with a photo inside big words.
  campaignImage: string;
  campaignTitle: string;
  communityImage: string;
  communityTitle: string;
  communityText: string;
  filmPhotos: FilmPhoto[];
  // Short lines that move across the red bar at the top.
  announcements: string[];

  // Single source of truth for which collections exist, their
  // display name, and whether they're live or coming soon.
  collectionsList: CollectionDefinition[];
  // Product types (T-Shirts, Hoodies, etc).
  categoriesList: CategoryDefinition[];
  // The Store page's filter buttons (Shades, Watches, Chains, etc).
  storeCategoriesList: StoreCategoryDefinition[];

  supportEmail: string;
  // For calls. Empty = the WhatsApp number.
  phoneNumber: string;
  whatsappNumber: string;
  // The shown name always comes from the link, so the two cannot differ.
  instagramUrl: string;
  instagramUsername: string;
  // Empty until the shop has a Facebook page to link to.
  facebookUrl: string;
  location: string;
  // Who runs the shop. Each one stays off the website until the owner fills it in.
  businessName: string;
  businessAddress: string;
  gstNumber: string;
  // The person who answers complaints.
  complaintsName: string;

  brandStatement: string;
  deliveryTime: string;
  exchangeText: string;
  // Empty until the owner has decided on a rule. The website then says nothing about it.
  cancelText: string;
  refundText: string;
  // Shown on every product that has no text of its own. Empty shipping text = written from the settings.
  shippingText: string;
  careText: string;
  sizeText: string;
  aboutTitle: string;
  aboutText: string;
  aboutPoints: AboutPoint[];
  seoTitle: string;
  seoDescription: string;

  sectionVisibility: HomeSectionVisibility;
};

const defaultSectionVisibility: HomeSectionVisibility = {
  hero: true, shopLines: true, newArrivals: true, newShirts: true, brandPhoto: true, moreShirts: true, campaign: true, community: true, film: true,
};

export const defaultCollectionsList: CollectionDefinition[] = [
  { id: "ringer", name: "Ringer", slug: "ringer", status: "live", order: 0 },
  { id: "raglan", name: "Raglan", slug: "raglan", status: "live", order: 1 },
  { id: "waffle", name: "Waffle", slug: "waffle", status: "live", order: 2 },
  { id: "polo", name: "Polo", slug: "polo", status: "live", order: 3 },
  { id: "slub", name: "Slub", slug: "slub", status: "live", order: 4 },
  { id: "henley", name: "Henley", slug: "henley", status: "live", order: 5 },
  { id: "crewneck", name: "Crewneck", slug: "crewneck", status: "live", order: 6 },
];

export const defaultCategoriesList: CategoryDefinition[] = [
  { id: "t-shirts", name: "T-Shirts", order: 0 },
  { id: "hoodies", name: "Hoodies", order: 1 },
  { id: "pants", name: "Pants", order: 2 },
  { id: "accessories", name: "Accessories", order: 3 },
];

export const defaultStoreCategoriesList: StoreCategoryDefinition[] = [
  { id: "shades", name: "Shades", slug: "shades", order: 0 },
  { id: "watches", name: "Watches", slug: "watches", order: 1 },
  { id: "chains", name: "Chains", slug: "chains", order: 2 },
  { id: "caps", name: "Caps", slug: "caps", order: 3 },
  { id: "shoes", name: "Shoes", slug: "shoes", order: 4 },
  { id: "pants-store", name: "Pants", slug: "pants", order: 5 },
];

export const defaultShopLines: ShopLine[] = [
  { id: "streetwear", name: "Streetwear", tagline: "Contrast trims and statement cuts", image: "/drop/card-streetwear.jpg", collections: ["ringer", "raglan"] },
  { id: "essentials", name: "Essentials", tagline: "Texture you can wear every day", image: "/drop/card-essentials-2.jpg", collections: ["crewneck", "waffle", "slub", "henley", "polo"] },
  { id: "utility", name: "Utility", tagline: "Everything that finishes the fit", image: "/drop/card-utility.jpg", collections: ["store"], products: ["camo-raglan-long-sleeve"] },
];

export const defaultFilmPhotos: FilmPhoto[] = [
  { src: "/drop/hero-phone-call.jpg", width: 1402, height: 1122, slug: "camo-raglan-long-sleeve" },
  { src: "/drop/model-black-3.jpg", width: 1024, height: 1365, slug: "black-crewneck-long-sleeve" },
  { src: "/drop/model-ivory.jpg", width: 1086, height: 1448, slug: "ivory-crewneck-long-sleeve" },
  { src: "/drop/model-camo-close.jpg", width: 1086, height: 1448, slug: "camo-raglan-long-sleeve" },
  { src: "/drop/model-black-1.jpg", width: 1024, height: 1365, slug: "black-crewneck-long-sleeve" },
  { src: "/drop/model-camo-side.jpg", width: 1086, height: 1448, slug: "camo-raglan-long-sleeve" },
  { src: "/drop/model-black-2.jpg", width: 1024, height: 1365, slug: "black-crewneck-long-sleeve" },
];

export const defaultHomeContent: HomeContent = {
  presentation: defaultHomePresentation,
  checkout: defaultCheckoutSettings,
  shopLines: defaultShopLines,
  bestSellers: bestSellerSlugs,
  newShirts: newShirtSlugs,
  moreShirts: moreShirtSlugs,
  brandImage: "/drop/garage.jpg",
  campaignImage: "/drop/campaign-studio.jpg",
  campaignTitle: "Own your FITTOK",
  communityImage: "/drop/community-pass.jpg",
  communityTitle: "Join our community",
  communityText: "Pick your way in. We are on all three.",
  filmPhotos: defaultFilmPhotos,
  announcements: DEFAULT_ANNOUNCEMENTS,
  collectionsList: defaultCollectionsList,
  categoriesList: defaultCategoriesList,
  storeCategoriesList: defaultStoreCategoriesList,

  supportEmail: SUPPORT_EMAIL,
  phoneNumber: "",
  whatsappNumber: FALLBACK_WHATSAPP,
  instagramUrl: "https://www.instagram.com/jittok.in/",
  instagramUsername: "@jittok.in",
  facebookUrl: "",
  location: "Kerala, India",
  businessName: "",
  businessAddress: "",
  gstNumber: "",
  complaintsName: "",

  brandStatement: "JITTOK creates everyday essentials with clean design, comfort, and confidence.",
  deliveryTime: DELIVERY_TIME,
  exchangeText: "If the size is not right, message us within 7 days of delivery. The item needs to be unworn and unwashed, with its tags and packaging.",
  cancelText: "",
  refundText: "",
  shippingText: "",
  careText: "Machine wash cold with similar colours. Do not bleach. Tumble dry low or hang dry. Iron on low heat if needed, avoiding any printed graphics.",
  sizeText: "If you are between sizes, choose the bigger one for a relaxed, oversized look.",
  aboutTitle: "JITTOK is a streetwear label from India.",
  aboutText: "We make the shirt. You decide the rest: what goes over it, what goes under it, and where you wear it.",
  aboutPoints: [
    { title: "Our name, kept small", text: "The JITTOK tag sits on the chest, about where a pocket would be. The people who know it will spot it." },
    { title: "Sleeves that stand out", text: "A raglan sleeve runs from the cuff right up to the collar, with no seam across the shoulder. That gives a pattern like camo room to show." },
    { title: "Or our name, worn loud", text: "On the Burgundy and Blue Raglan, Jittok Culture runs across the chest in script, inside a ring of stars." },
  ],
  seoTitle: "JITTOK Store | Oversized T-Shirts & Streetwear India",
  seoDescription: "Shop JITTOK for premium oversized T-shirts, box-fit tees, graphic streetwear and limited fashion drops with delivery across India.",

  sectionVisibility: defaultSectionVisibility,
};

// The product page text about delivery, written from the shop's own settings.
export function getShippingText(content: Pick<HomeContent, "shippingText" | "deliveryTime" | "exchangeText" | "checkout">) {
  if (content.shippingText) return content.shippingText;
  const { checkout } = content;
  return [
    checkout.prepaidEnabled && checkout.prepaidShipping === 0 ? "Free shipping on prepaid orders." : "",
    checkout.codEnabled ? "Cash on delivery is available on eligible pincodes." : "",
    `Delivery takes ${content.deliveryTime}.`,
    content.exchangeText,
  ].filter(Boolean).join(" ");
}

function cleanList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(
      (item): item is string =>
        typeof item === "string" && item.trim().length > 0,
    )
    .map((item) => item.trim());
}

function normaliseShopLines(value: unknown): ShopLine[] {
  const saved = Array.isArray(value) ? (value as Array<Partial<ShopLine> | null>) : [];
  return defaultShopLines.map((fallback) => {
    const item = saved.find((entry) => entry?.id === fallback.id);
    if (!item) return fallback;
    return {
      id: fallback.id,
      name: cleanText(item.name, fallback.name),
      tagline: typeof item.tagline === "string" ? item.tagline.trim() : fallback.tagline,
      image: typeof item.image === "string" && validImageSource(item.image.trim()) ? item.image.trim() : fallback.image,
      collections: Array.isArray(item.collections) ? cleanList(item.collections) : fallback.collections,
      products: Array.isArray(item.products) ? cleanList(item.products) : fallback.products,
    };
  });
}

function cleanStringArray(
  value: unknown,
  fallback: string[],
): string[] {
  if (!Array.isArray(value)) {
    return fallback;
  }

  const cleaned = value
    .filter(
      (item): item is string =>
        typeof item === "string" && item.trim().length > 0,
    )
    .map((item) => item.trim());

  return cleaned.length > 0 ? cleaned : fallback;
}

/*
 * Old collection names that were merged or renamed. Lets old saved data,
 * old product tags and old links keep working without manual edits.
 *   Raglan Half + Raglan Full -> Raglan
 *   Lovely -> Waffle, Terry -> Polo, Pollo -> Slub
 */
const LEGACY_COLLECTION_SLUGS: Record<string, string> = {
  "raglan-half": "raglan",
  "raglan-full": "raglan",
  lovely: "waffle",
  terry: "polo",
  pollo: "slub",
};

// Renamed collections that are now open to customers.
const LIVE_RENAMED = ["waffle", "polo", "slub", "henley"];

export function resolveCollectionSlug(slug: string | undefined | null): string {
  const clean = (slug ?? "").trim().toLowerCase();
  return LEGACY_COLLECTION_SLUGS[clean] ?? clean;
}

function migrateCollectionsList(
  list: CollectionDefinition[],
): CollectionDefinition[] {
  const hasLegacy = list.some((item) => item.slug in LEGACY_COLLECTION_SLUGS);
  if (!hasLegacy) return list;

  const result: CollectionDefinition[] = [];

  for (const item of list) {
    const target = LEGACY_COLLECTION_SLUGS[item.slug];

    if (!target) {
      result.push(item);
      continue;
    }

    if (result.some((entry) => entry.slug === target)) continue;

    result.push({
      ...item,
      id: target,
      slug: target,
      name: target.charAt(0).toUpperCase() + target.slice(1),
      status: LIVE_RENAMED.includes(target) ? "live" : item.status,
    });
  }

  if (!result.some((item) => item.slug === "henley")) {
    result.push({
      id: "henley",
      name: "Henley",
      slug: "henley",
      status: "live",
      order: result.length,
    });
  }

  return result.map((item, index) => ({ ...item, order: index }));
}

function normaliseCollectionsList(value: unknown): CollectionDefinition[] {
  return migrateCollectionsList(normaliseCollectionsListRaw(value));
}

function normaliseCollectionsListRaw(
  value: unknown,
): CollectionDefinition[] {
  if (!Array.isArray(value) || value.length === 0) {
    return defaultCollectionsList;
  }

  return value
    .map((item, index): CollectionDefinition | null => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const data = item as Partial<CollectionDefinition>;

      const name =
        typeof data.name === "string" ? data.name.trim() : "";

      if (!name) {
        return null;
      }

      const slug =
        typeof data.slug === "string" && data.slug.trim()
          ? data.slug.trim()
          : name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

      return {
        id:
          typeof data.id === "string" && data.id.trim()
            ? data.id.trim()
            : slug,

        name,
        slug,

        status: data.status === "coming-soon" ? "coming-soon" : "live",

        order:
          typeof data.order === "number" &&
          Number.isFinite(data.order)
            ? data.order
            : index,
      };
    })
    .filter((item): item is CollectionDefinition => item !== null)
    .sort(
      (firstItem, secondItem) => firstItem.order - secondItem.order,
    );
}

function normaliseCategoriesList(value: unknown): CategoryDefinition[] {
  if (!Array.isArray(value) || value.length === 0) {
    return defaultCategoriesList;
  }

  return value
    .map((item, index): CategoryDefinition | null => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const data = item as Partial<CategoryDefinition>;

      const name =
        typeof data.name === "string" ? data.name.trim() : "";

      if (!name) {
        return null;
      }

      return {
        id:
          typeof data.id === "string" && data.id.trim()
            ? data.id.trim()
            : name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),

        name,

        order:
          typeof data.order === "number" &&
          Number.isFinite(data.order)
            ? data.order
            : index,
      };
    })
    .filter((item): item is CategoryDefinition => item !== null)
    .sort(
      (firstItem, secondItem) => firstItem.order - secondItem.order,
    );
}

function normaliseStoreCategoriesList(
  value: unknown,
): StoreCategoryDefinition[] {
  if (!Array.isArray(value) || value.length === 0) {
    return defaultStoreCategoriesList;
  }

  return value
    .map((item, index): StoreCategoryDefinition | null => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const data = item as Partial<StoreCategoryDefinition>;

      const name =
        typeof data.name === "string" ? data.name.trim() : "";

      if (!name) {
        return null;
      }

      const slug =
        typeof data.slug === "string" && data.slug.trim()
          ? data.slug.trim()
          : name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

      return {
        id:
          typeof data.id === "string" && data.id.trim()
            ? data.id.trim()
            : slug,

        name,
        slug,

        order:
          typeof data.order === "number" &&
          Number.isFinite(data.order)
            ? data.order
            : index,
      };
    })
    .filter((item): item is StoreCategoryDefinition => item !== null)
    .sort(
      (firstItem, secondItem) => firstItem.order - secondItem.order,
    );
}

// Digits with the country code. A 10-digit number is an Indian one.
export function cleanPhoneNumber(value: unknown): string {
  const digits = typeof value === "string" ? value.replace(/\D/g, "").replace(/^0+/, "") : "";
  return digits.length === 10 ? `91${digits}` : digits;
}

// Accepts a name, @name or a copied link. Returns the plain name, or "" when it is none of these.
export function getInstagramName(value: string): string {
  const text = value.trim();
  const name = text.match(/^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/([^/?#]+)/i)?.[1] ?? text.replace(/^@/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(name) ? name : "";
}

// 15 letters and digits, such as 32ABCDE1234F1Z5. Returns "" when it is not a GST number.
export function cleanGstNumber(value: unknown): string {
  const text = typeof value === "string" ? value.replace(/\s/g, "").toUpperCase() : "";
  return /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(text) ? text : "";
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function cleanText(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

// For texts that may be left empty on purpose.
function optionalText(value: unknown, fallback: string): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function cleanPhoto(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() && validImageSource(value.trim()) ? value.trim() : fallback;
}

function removeUndefinedDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(removeUndefinedDeep);
  }

  if (
    value &&
    typeof value === "object" &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => [
          key,
          removeUndefinedDeep(item),
        ]),
    );
  }

  return value;
}

export function normaliseHomeContent(data: Partial<HomeContent>): HomeContent {
  const d = defaultHomeContent;
  const slugs = (value: unknown, fallback: string[]) => Array.isArray(value) ? [...new Set(cleanList(value))] : fallback;
  const instagram = getInstagramName(cleanText(data.instagramUrl, "")) || getInstagramName(d.instagramUrl);
  const email = cleanText(data.supportEmail, d.supportEmail);
  const points = Array.isArray(data.aboutPoints)
    ? data.aboutPoints.map((point) => ({ title: cleanText(point?.title, ""), text: cleanText(point?.text, "") })).filter((point) => point.title && point.text)
    : d.aboutPoints;

  return {
    presentation: normalizeHomePresentation(data.presentation),
    checkout: normaliseCheckoutSettings(data.checkout),
    shopLines: normaliseShopLines(data.shopLines),
    bestSellers: slugs(data.bestSellers, d.bestSellers),
    newShirts: slugs(data.newShirts, d.newShirts),
    moreShirts: slugs(data.moreShirts, d.moreShirts),
    brandImage: cleanPhoto(data.brandImage, d.brandImage),
    campaignImage: cleanPhoto(data.campaignImage, d.campaignImage),
    campaignTitle: cleanText(data.campaignTitle, d.campaignTitle),
    communityImage: cleanPhoto(data.communityImage, d.communityImage),
    communityTitle: cleanText(data.communityTitle, d.communityTitle),
    communityText: optionalText(data.communityText, d.communityText),
    filmPhotos: Array.isArray(data.filmPhotos)
      ? data.filmPhotos.filter((photo) => photo && typeof photo.src === "string" && validImageSource(photo.src) && photo.width > 0 && photo.height > 0)
        .map(({ src, width, height, slug }) => ({ src, width, height, slug: typeof slug === "string" ? slug : "" }))
      : d.filmPhotos,
    announcements: cleanStringArray(data.announcements, d.announcements),
    collectionsList: normaliseCollectionsList(data.collectionsList),
    categoriesList: normaliseCategoriesList(data.categoriesList),
    storeCategoriesList: normaliseStoreCategoriesList(data.storeCategoriesList),

    supportEmail: isEmail(email) ? email : d.supportEmail,
    phoneNumber: cleanPhoneNumber(data.phoneNumber),
    whatsappNumber: cleanPhoneNumber(data.whatsappNumber) || d.whatsappNumber,
    instagramUrl: `https://www.instagram.com/${instagram}/`,
    instagramUsername: `@${instagram}`,
    facebookUrl: typeof data.facebookUrl === "string" && data.facebookUrl.trim().startsWith("https://") ? data.facebookUrl.trim() : "",
    location: cleanText(data.location, d.location),
    businessName: optionalText(data.businessName, d.businessName),
    businessAddress: optionalText(data.businessAddress, d.businessAddress),
    gstNumber: cleanGstNumber(data.gstNumber),
    complaintsName: optionalText(data.complaintsName, d.complaintsName),

    brandStatement: cleanText(data.brandStatement, d.brandStatement),
    deliveryTime: cleanText(data.deliveryTime, d.deliveryTime),
    exchangeText: cleanText(data.exchangeText, d.exchangeText),
    cancelText: optionalText(data.cancelText, d.cancelText),
    refundText: optionalText(data.refundText, d.refundText),
    shippingText: optionalText(data.shippingText, d.shippingText),
    careText: cleanText(data.careText, d.careText),
    sizeText: cleanText(data.sizeText, d.sizeText),
    aboutTitle: cleanText(data.aboutTitle, d.aboutTitle),
    aboutText: optionalText(data.aboutText, d.aboutText),
    aboutPoints: points,
    seoTitle: cleanText(data.seoTitle, d.seoTitle),
    seoDescription: cleanText(data.seoDescription, d.seoDescription),

    sectionVisibility: Object.fromEntries(Object.keys(defaultSectionVisibility).map((key) =>
      [key, data.sectionVisibility?.[key as keyof HomeSectionVisibility] !== false])) as HomeSectionVisibility,
  };
}

async function fetchHomeContent(): Promise<HomeContent> {
  const { doc, getDoc, db } = await firestore();
  const snapshot = await getDoc(doc(db, "siteContent", "home"));

  if (!snapshot.exists()) {
    return normaliseHomeContent({});
  }

  return normaliseHomeContent(
    snapshot.data() as Partial<HomeContent>,
  );
}

// Share concurrent browser reads; do not keep a server-global cache across requests.
let contentRequest: Promise<HomeContent> | null = null;
let contentCache: { value: HomeContent; expires: number } | null = null;
let contentVersion = 0;
export async function getHomeContent(): Promise<HomeContent> {
  if (typeof window === "undefined") return fetchHomeContent();
  if (contentCache && contentCache.expires > Date.now()) return contentCache.value;
  if (!contentRequest) {
    const version = contentVersion;
    contentRequest = fetchHomeContent().then(value => {
      if (version === contentVersion) contentCache = { value, expires: Date.now() + 15000 };
      return value;
    }).finally(() => { if (version === contentVersion) contentRequest = null; });
  }
  return contentRequest;
}

export async function updateHomeContent(
  content: Partial<HomeContent>,
) {
  const { doc, serverTimestamp, setDoc, db } = await adminFirestore();
  const cleanedContent = removeUndefinedDeep(
    content,
  ) as Partial<HomeContent>;

  await setDoc(
    doc(db, "siteContent", "home"),
    {
      ...cleanedContent,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
  contentVersion++;
  contentCache = null;
  contentRequest = null;
  await showChangesNow();
}
