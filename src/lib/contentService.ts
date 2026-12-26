import { defaultHomePresentation, normalizeHomePresentation, validImageSource, type HomePresentation } from "@/lib/homePresentation";
import { adminFirestore, firestore, showChangesNow } from "@/lib/firestoreAccess";
import { defaultCheckoutSettings, normaliseCheckoutSettings, type CheckoutSettings } from "@/lib/checkout";
import { DEFAULT_ANNOUNCEMENTS } from "@/lib/site";
import { signatureProducts } from "@/data/signatureProducts";

export type SocialItem = {
  id?: string;
  image: string;
  link: string;

  title?: string;
  productUrl?: string;
  productName?: string;

  visible?: boolean;
  order?: number;
};

export type SignatureProductContent = {
  id: string;
  slug: string;
  name: string;
  variant: string;
  category: string;
  price: number;
  originalPrice: number;
  description: string;
  productDetails: string;
  sizes: string[];
  stock: number;
  visible: boolean;
  order: number;
};

export type StoryCircleItem = {
  id: string;
  name: string;
  slug: string;

  // Up to 4 images that cycle automatically on the homepage.
  images: string[];

  // "Coming soon" circles show a blurred image + loading spinner
  // and open a popup instead of linking to a collection page.
  comingSoon: boolean;

  order: number;
};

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

// One tile of the six-image homepage gallery.
export type GalleryItem = { image: string; link: string };

// Photos behind the three social cards.
export type SocialImages = { instagram: string; facebook: string; whatsapp: string };

export type HomeSectionVisibility = {
  showcase?: boolean;
  campaign?: boolean;
  shopLines?: boolean;
  productGrid?: boolean;
  social?: boolean;
  gallery?: boolean;
  accessories?: boolean;
  storeBestSellers?: boolean;
  posterStrip?: boolean;
  hero: boolean;
  newArrivals: boolean;
  jittokLineup: boolean;
  editorial: boolean;
  reels: boolean;
  customerLove: boolean;
  brandStatement: boolean;
  trustStrip: boolean;
};

export type HomeContent = {
  presentation: HomePresentation;
  checkout: CheckoutSettings;
  shopLines: ShopLine[];
  // Empty slots are filled with photos of current products.
  galleryItems: GalleryItem[];
  // Wide photo with the JITTOKCULTURE name across it.
  campaignImage: string;
  campaignTitle: string;
  socialImages: SocialImages;
  // Empty until the shop has a Facebook page to link to.
  facebookUrl: string;
  // Short lines that move across the red bar at the top.
  announcements: string[];
  heroImages: string[];
  editorialImages: string[];
  iconicImages: string[];

  // Up to 5 images for each Signature product.
  signatureProductImages: Record<string, string[]>;

  // Editable Signature product names, prices, descriptions,
  // sizes, stock, visibility and display order.
  signatureProductDetails: Record<
    string,
    SignatureProductContent
  >;

  reelsItems: SocialItem[];
  instagramPosts: SocialItem[];

  // Homepage story-circle row (Ringer, Raglan Half, etc).
  storyCircles: StoryCircleItem[];

  // Single image for the landscape promo banner shown under
  // Best Sellers on the homepage. Empty string = no image set yet.
  landscapeBannerImage: string;

  // Single source of truth for which collections exist, their
  // display name, and whether they're live or coming soon.
  collectionsList: CollectionDefinition[];

  // Product category options (T-Shirts, Hoodies, etc), managed
  // from admin instead of hardcoded in the product form.
  categoriesList: CategoryDefinition[];

  // The Store page's filter buttons (Shades, Watches, Chains, etc).
  // Separate from Categories/Collections — this is its own system.
  storeCategoriesList: StoreCategoryDefinition[];

  // Kept for compatibility with older saved homepage data.
  instagramItems?: SocialItem[];

  brandStatement: string;
  whatsappNumber: string;
  instagramUsername: string;
  instagramUrl: string;
  seoTitle?: string;
  seoDescription?: string;

  sectionVisibility: HomeSectionVisibility;
  updatedAt?: unknown;
};

const defaultSectionVisibility: HomeSectionVisibility = {
  showcase: true,
  campaign: true,
  shopLines: true,
  productGrid: true,
  social: true,
  gallery: true,
  accessories: true,
  storeBestSellers: true,
  posterStrip: true,
  hero: true,
  newArrivals: true,
  jittokLineup: true,
  editorial: true,
  reels: true,
  customerLove: true,
  brandStatement: true,
  trustStrip: true,
};

export const defaultSignatureProductDetails: Record<
  string,
  SignatureProductContent
> = Object.fromEntries(
  signatureProducts.map((product, index) => [
    product.slug,
    {
      id: product.id,
      slug: product.slug,
      name: product.name,
      variant: product.variant,
      category: product.category,
      price: product.price,
      originalPrice: product.originalPrice,
      description: product.description,
      productDetails: product.productDetails,
      sizes: product.sizes,
      stock: product.stock,
      visible: true,
      order: index,
    },
  ]),
);

export const defaultStoryCircles: StoryCircleItem[] = [
  {
    id: "ringer",
    name: "RINGER",
    slug: "ringer",
    images: [
      "/story/ringer-1.jpg",
      "/story/ringer-2.jpg",
      "/story/ringer-3.jpg",
      "/story/ringer-4.jpg",
    ],
    comingSoon: false,
    order: 0,
  },
  {
    id: "raglan",
    name: "RAGLAN",
    slug: "raglan",
    images: [
      "/story/raglan-half-1.jpg",
      "/story/raglan-half-2.jpg",
      "/story/raglan-half-3.jpg",
      "/story/raglan-full-1.jpg",
      "/story/raglan-full-2.jpg",
      "/story/raglan-full-3.jpg",
      "/story/raglan-full-4.jpg",
    ],
    comingSoon: false,
    order: 1,
  },
  {
    id: "waffle",
    name: "WAFFLE",
    slug: "waffle",
    images: ["/story/lovely-1.jpg"],
    comingSoon: false,
    order: 2,
  },
  {
    id: "polo",
    name: "POLO",
    slug: "polo",
    images: ["/story/terry-1.jpg"],
    comingSoon: false,
    order: 3,
  },
  {
    id: "slub",
    name: "SLUB",
    slug: "slub",
    images: ["/story/pollo-1.jpg"],
    comingSoon: false,
    order: 4,
  },
  {
    id: "henley",
    name: "HENLEY",
    slug: "henley",
    images: [],
    comingSoon: false,
    order: 5,
  },
];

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
  { id: "streetwear", name: "Streetwear", tagline: "Contrast trims and statement cuts", image: "/drop/poster-streetwear.jpg", collections: ["ringer", "raglan"] },
  { id: "essentials", name: "Essentials", tagline: "Texture you can wear every day", image: "/drop/poster-essentials.jpg", collections: ["crewneck", "waffle", "slub", "henley", "polo"] },
  { id: "utility", name: "Utility", tagline: "Everything that finishes the fit", image: "/drop/poster-utility.jpg", collections: ["store"], products: ["camo-raglan-long-sleeve"] },
];

// The founder's own lookbook photos. Admin can swap any of them.
export const defaultGallery: GalleryItem[] = [
  ["model-ivory", "ivory-crewneck-long-sleeve"], ["model-black-1", "black-crewneck-long-sleeve"], ["model-camo-side", "camo-raglan-long-sleeve"],
  ["model-camo-close", "camo-raglan-long-sleeve"], ["model-black-2", "black-crewneck-long-sleeve"], ["model-camo-front", "camo-raglan-long-sleeve"],
].map(([photo, slug]) => ({ image: `/drop/${photo}.jpg`, link: `/product/${slug}` }));

export const defaultSocialImages: SocialImages = { instagram: "/drop/model-black-3.jpg", facebook: "/drop/model-camo-back.jpg", whatsapp: "/drop/hero-phone-call.jpg" };

const DEFAULT_CAMPAIGN_IMAGE = "/drop/campaign-studio.jpg";

export const defaultHomeContent: HomeContent = {
  presentation: defaultHomePresentation,
  checkout: defaultCheckoutSettings,
  shopLines: defaultShopLines,
  galleryItems: defaultGallery,
  campaignImage: DEFAULT_CAMPAIGN_IMAGE,
  campaignTitle: "Wear it your way",
  socialImages: defaultSocialImages,
  facebookUrl: "",
  announcements: DEFAULT_ANNOUNCEMENTS,
  heroImages: [],
  editorialImages: [],
  iconicImages: [],

  signatureProductImages: {},
  signatureProductDetails: defaultSignatureProductDetails,

  reelsItems: [],
  instagramPosts: [],
  instagramItems: [],
  storyCircles: defaultStoryCircles,
  landscapeBannerImage: "",
  collectionsList: defaultCollectionsList,
  categoriesList: defaultCategoriesList,
  storeCategoriesList: defaultStoreCategoriesList,

  brandStatement:
    "JITTOK creates everyday essentials with clean design, comfort, and confidence.",
  whatsappNumber: "919207300901",
  instagramUsername: "@jittok.in",
  instagramUrl: "https://www.instagram.com/jittok.in/",

  sectionVisibility: defaultSectionVisibility,
};


function cleanImageArray(value: unknown): string[] {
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
      collections: Array.isArray(item.collections) ? cleanImageArray(item.collections) : fallback.collections,
      products: Array.isArray(item.products) ? cleanImageArray(item.products) : fallback.products,
    };
  });
}

function normaliseSocialImages(value: unknown): SocialImages {
  const saved = value && typeof value === "object" ? (value as Partial<SocialImages>) : {};
  const pick = (key: keyof SocialImages) => typeof saved[key] === "string" && validImageSource(saved[key].trim()) ? saved[key].trim() : defaultSocialImages[key];
  return { instagram: pick("instagram"), facebook: pick("facebook"), whatsapp: pick("whatsapp") };
}

function normaliseGallery(value: unknown): GalleryItem[] {
  if (!Array.isArray(value)) return defaultGallery;
  return (value as Array<Partial<GalleryItem> | null>).slice(0, 6).map((item) => {
    const image = typeof item?.image === "string" ? item.image.trim() : "";
    return {
      image: validImageSource(image) ? image : "",
      link: typeof item?.link === "string" ? item.link.trim() : "",
    };
  });
}

function cleanSignatureProductImages(
  value: unknown,
): Record<string, string[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .map(([slug, images]) => [
        slug,
        cleanImageArray(images).slice(0, 5),
      ])
      .filter(([, images]) => (images as string[]).length > 0),
  );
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

function cleanFiniteNumber(
  value: unknown,
  fallback: number,
  minimum = 0,
): number {
  const numericValue =
    typeof value === "number"
      ? value
      : Number(String(value ?? "").replace(/[^0-9.-]/g, ""));

  if (!Number.isFinite(numericValue)) {
    return fallback;
  }

  return Math.max(minimum, numericValue);
}

function normaliseSignatureProductDetails(
  value: unknown,
): Record<string, SignatureProductContent> {
  const saved =
    value &&
    typeof value === "object" &&
    !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};

  return Object.fromEntries(
    signatureProducts.map((fallbackProduct, index) => {
      const savedValue = saved[fallbackProduct.slug];

      const item =
        savedValue &&
        typeof savedValue === "object" &&
        !Array.isArray(savedValue)
          ? (savedValue as Partial<SignatureProductContent>)
          : {};

      const fallback =
        defaultSignatureProductDetails[fallbackProduct.slug];

      return [
        fallbackProduct.slug,
        {
          id:
            typeof item.id === "string" && item.id.trim()
              ? item.id.trim()
              : fallback.id,

          slug: fallback.slug,

          name:
            typeof item.name === "string" && item.name.trim()
              ? item.name.trim()
              : fallback.name,

          variant:
            typeof item.variant === "string"
              ? item.variant.trim()
              : fallback.variant,

          category:
            typeof item.category === "string" &&
            item.category.trim()
              ? item.category.trim()
              : fallback.category,

          price: cleanFiniteNumber(
            item.price,
            fallback.price,
          ),

          originalPrice: cleanFiniteNumber(
            item.originalPrice,
            fallback.originalPrice,
          ),

          description:
            typeof item.description === "string"
              ? item.description.trim()
              : fallback.description,

          productDetails:
            typeof item.productDetails === "string"
              ? item.productDetails.trim()
              : fallback.productDetails,

          sizes: cleanStringArray(
            item.sizes,
            fallback.sizes,
          ),

          stock: cleanFiniteNumber(
            item.stock,
            fallback.stock,
          ),

          visible: item.visible !== false,

          order: cleanFiniteNumber(
            item.order,
            index,
          ),
        },
      ];
    }),
  );
}

function normaliseSocialItems(value: unknown): SocialItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item, index): SocialItem | null => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const data = item as Partial<SocialItem>;

      const image =
        typeof data.image === "string" ? data.image.trim() : "";

      if (!image) {
        return null;
      }

      return {
        id:
          typeof data.id === "string" && data.id.trim()
            ? data.id.trim()
            : `social-${index + 1}`,

        image,

        link:
          typeof data.link === "string" && data.link.trim()
            ? data.link.trim()
            : defaultHomeContent.instagramUrl,

        title:
          typeof data.title === "string"
            ? data.title.trim()
            : "",

        productUrl:
          typeof data.productUrl === "string"
            ? data.productUrl.trim()
            : "",

        productName:
          typeof data.productName === "string"
            ? data.productName.trim()
            : "",

        visible: data.visible !== false,

        order:
          typeof data.order === "number" &&
          Number.isFinite(data.order)
            ? data.order
            : index,
      };
    })
    .filter((item): item is SocialItem => item !== null)
    .sort(
      (firstItem, secondItem) =>
        (firstItem.order ?? 0) - (secondItem.order ?? 0),
    );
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

function migrateStoryCircles(list: StoryCircleItem[]): StoryCircleItem[] {
  const hasLegacy = list.some((item) => item.slug in LEGACY_COLLECTION_SLUGS);
  if (!hasLegacy) return list;

  const result: StoryCircleItem[] = [];

  for (const item of list) {
    const target = LEGACY_COLLECTION_SLUGS[item.slug];

    if (!target) {
      result.push(item);
      continue;
    }

    const existing = result.find((entry) => entry.slug === target);

    if (existing) {
      existing.images = Array.from(
        new Set([...existing.images, ...item.images]),
      ).slice(0, 8);
      continue;
    }

    result.push({
      ...item,
      id: target,
      slug: target,
      name: target.toUpperCase(),
      images: item.images.slice(0, 8),
      comingSoon: LIVE_RENAMED.includes(target) ? false : item.comingSoon,
    });
  }

  if (!result.some((item) => item.slug === "henley")) {
    result.push({
      id: "henley",
      name: "HENLEY",
      slug: "henley",
      images: [],
      comingSoon: false,
      order: result.length,
    });
  }

  return result.map((item, index) => ({ ...item, order: index }));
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

function normaliseStoryCircles(value: unknown): StoryCircleItem[] {
  return migrateStoryCircles(normaliseStoryCirclesRaw(value));
}

function normaliseCollectionsList(value: unknown): CollectionDefinition[] {
  return migrateCollectionsList(normaliseCollectionsListRaw(value));
}

function normaliseStoryCirclesRaw(value: unknown): StoryCircleItem[] {
  if (!Array.isArray(value) || value.length === 0) {
    return defaultStoryCircles;
  }

  return value
    .map((item, index): StoryCircleItem | null => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const data = item as Partial<StoryCircleItem>;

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

        images: cleanImageArray(data.images).slice(0, 8),

        comingSoon: data.comingSoon === true,

        order:
          typeof data.order === "number" &&
          Number.isFinite(data.order)
            ? data.order
            : index,
      };
    })
    .filter((item): item is StoryCircleItem => item !== null)
    .sort(
      (firstItem, secondItem) => firstItem.order - secondItem.order,
    );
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

function cleanPhoneNumber(value: unknown): string {
  if (typeof value !== "string") {
    return defaultHomeContent.whatsappNumber;
  }

  let cleaned = value.replace(/[^\d]/g, "");

  if (cleaned.length === 10) {
    cleaned = `91${cleaned}`;
  }

  return cleaned || defaultHomeContent.whatsappNumber;
}

function cleanText(
  value: unknown,
  fallback: string,
): string {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : fallback;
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

function normaliseHomeContent(
  data: Partial<HomeContent>,
): HomeContent {
  const legacyInstagramItems = Array.isArray(data.instagramItems)
    ? data.instagramItems
    : [];

  const reelsSource =
    Array.isArray(data.reelsItems) &&
    data.reelsItems.length > 0
      ? data.reelsItems
      : legacyInstagramItems;

  return {
    ...defaultHomeContent,
    ...data,

    presentation: normalizeHomePresentation(data.presentation),
    checkout: normaliseCheckoutSettings(data.checkout),
    shopLines: normaliseShopLines(data.shopLines),
    galleryItems: normaliseGallery(data.galleryItems),
    campaignImage: typeof data.campaignImage === "string" && validImageSource(data.campaignImage.trim()) ? data.campaignImage.trim() : DEFAULT_CAMPAIGN_IMAGE,
    campaignTitle: typeof data.campaignTitle === "string" ? data.campaignTitle.trim() : defaultHomeContent.campaignTitle,
    socialImages: normaliseSocialImages(data.socialImages),
    facebookUrl: typeof data.facebookUrl === "string" && data.facebookUrl.trim().startsWith("https://") ? data.facebookUrl.trim() : "",
    announcements: cleanStringArray(data.announcements, DEFAULT_ANNOUNCEMENTS),
    heroImages: cleanImageArray(data.heroImages),
    editorialImages: cleanImageArray(data.editorialImages),
    iconicImages: cleanImageArray(data.iconicImages),

    signatureProductImages: cleanSignatureProductImages(
      data.signatureProductImages,
    ),

    signatureProductDetails: normaliseSignatureProductDetails(
      data.signatureProductDetails,
    ),

    reelsItems: normaliseSocialItems(reelsSource),

    instagramPosts: normaliseSocialItems(
      data.instagramPosts,
    ),

    instagramItems: normaliseSocialItems(
      data.instagramItems,
    ),

    storyCircles: normaliseStoryCircles(data.storyCircles),
    landscapeBannerImage:
      typeof data.landscapeBannerImage === "string"
        ? data.landscapeBannerImage
        : "",
    collectionsList: normaliseCollectionsList(data.collectionsList),
    categoriesList: normaliseCategoriesList(data.categoriesList),
    storeCategoriesList: normaliseStoreCategoriesList(
      data.storeCategoriesList,
    ),

    brandStatement: cleanText(
      data.brandStatement,
      defaultHomeContent.brandStatement,
    ),

    whatsappNumber: cleanPhoneNumber(
      data.whatsappNumber,
    ),

    instagramUsername: cleanText(
      data.instagramUsername,
      defaultHomeContent.instagramUsername,
    ),

    instagramUrl: cleanText(
      data.instagramUrl,
      defaultHomeContent.instagramUrl,
    ),

    sectionVisibility: {
      ...defaultSectionVisibility,
      ...(data.sectionVisibility ?? {}),
    },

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

export async function getPublicHomeContent(): Promise<HomeContent> {
  const content = await getHomeContent();

  return {
    ...content,

    reelsItems: content.reelsItems.filter(
      (item) => item.visible !== false,
    ),

    instagramPosts: content.instagramPosts.filter(
      (item) => item.visible !== false,
    ),

    signatureProductDetails: Object.fromEntries(
      Object.entries(content.signatureProductDetails)
        .filter(([, product]) => product.visible !== false)
        .sort(
          ([, firstProduct], [, secondProduct]) =>
            firstProduct.order - secondProduct.order,
        ),
    ),
  };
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
