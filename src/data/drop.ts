import type { FirebaseProduct } from "@/lib/productService";

/*
 * The new drop (December 2026), straight from the founder's own photos.
 *
 * These are the starting versions. Admin > Products shows them too, and the
 * first change there saves a copy in the database, with the same slug as its ID.
 * From then on that copy is used and the version below is ignored.
 */
const PRICE = 1199;
// Shown crossed out beside the price.
const OLD_PRICE = 2199;

function piece(slug: string, name: string, variant: string, collection: string, description: string, photos: string[], order: number): FirebaseProduct {
  const images = photos.map((photo) => `/drop/${photo}`);
  return {
    id: slug, slug, name, variant, category: "T-Shirts", collection, description,
    price: PRICE, sellingPrice: PRICE, originalPrice: OLD_PRICE, displayPrice: `₹${PRICE}`,
    images, sizes: ["S", "M", "L", "XL"], stock: 20, status: "published", badge: "new",
    isBestSeller: true, bestSellerOrder: order, homepageOrder: order, collectionOrder: order,
  };
}

// A placeholder until the owner sets the real price in Admin > Products.
const BEANIE_PRICE = 599;

function beanie(slug: string, variant: string, description: string, photos: string[], order: number): FirebaseProduct {
  return {
    ...piece(slug, "JITTOK Beanie", variant, "", description, photos, order),
    category: "Accessories", storeCategory: "caps", sizes: ["Free Size"], sizeGuideText: "This beanie comes in one size.", isBestSeller: false,
    price: BEANIE_PRICE, sellingPrice: BEANIE_PRICE, originalPrice: BEANIE_PRICE, displayPrice: `₹${BEANIE_PRICE}`,
  };
}

// 0 keeps them off the website until the owner gives the price.
const CAP_PRICE = 0;
const SWEATPANTS_PRICE = 0;

function cap(slug: string, variant: string, description: string, photos: string[], order: number): FirebaseProduct {
  return {
    ...beanie(slug, variant, description, photos, order),
    name: "JT Star Snapback", sizeGuideText: "This cap comes in one size.",
    price: CAP_PRICE, sellingPrice: CAP_PRICE, originalPrice: CAP_PRICE, displayPrice: `₹${CAP_PRICE}`,
  };
}

function sweatpants(slug: string, variant: string, description: string, photos: string[], order: number): FirebaseProduct {
  return {
    ...piece(slug, "Wide-Leg Sweatpants", variant, "", description, photos, order),
    category: "Pants", storeCategory: "pants", isBestSeller: false,
    price: SWEATPANTS_PRICE, sellingPrice: SWEATPANTS_PRICE, originalPrice: SWEATPANTS_PRICE, displayPrice: `₹${SWEATPANTS_PRICE}`,
  };
}

export const dropProducts: FirebaseProduct[] = [
  piece("camo-raglan-long-sleeve", "Camo Raglan", "White / Camo", "raglan",
    "Long-sleeve raglan with a white body, camo sleeves and collar, and the JITTOK tag on the chest.",
    ["camo-raglan-front-2.webp", "camo-raglan-back-2.webp", "model-camo-front.jpg", "model-camo-side.jpg", "model-camo-close.jpg", "model-camo-back.jpg"], 1),
  piece("burgundy-raglan-long-sleeve", "Burgundy Raglan", "Cream / Burgundy", "raglan",
    "Long-sleeve raglan with a cream body, burgundy sleeves and collar, and Jittok Culture stars across the front.",
    ["burgundy-raglan-front-2.webp", "burgundy-raglan-back-2.webp"], 2),
  piece("black-crewneck-long-sleeve", "Black Crewneck", "Black", "crewneck",
    "All-black long-sleeve crewneck in an oversized cut, with the JITTOK tag in white on the chest.",
    ["black-crewneck-front-2.webp", "black-crewneck-back-2.webp", "model-black-1.jpg", "model-black-2.jpg"], 3),
  piece("blue-raglan-long-sleeve", "Blue Raglan", "White / Blue", "raglan",
    "Long-sleeve raglan with a white body, blue sleeves and collar, and Jittok Culture stars across the front.",
    ["blue-raglan-front-2.webp", "blue-raglan-back-2.webp"], 4),
  piece("ivory-crewneck-long-sleeve", "Ivory Crewneck", "Ivory", "crewneck",
    "Ivory long-sleeve crewneck in an oversized cut, with the JITTOK tag in black on the chest.",
    ["ivory-crewneck-front-2.webp", "ivory-crewneck-back-2.webp", "model-ivory-close.jpg", "model-ivory.jpg"], 5),
  piece("black-textured-henley", "Textured Henley", "Black", "henley",
    "Black long-sleeve Henley with a textured surface and three-button neckline.",
    ["black-textured-henley-front.webp", "black-textured-henley-back.webp"], 6),
  piece("white-textured-henley", "Textured Henley", "White", "henley",
    "White long-sleeve Henley with a textured surface and three-button neckline.",
    ["white-textured-henley-front.webp", "white-textured-henley-back.webp"], 7),
  piece("grey-waffle-raglan-long-sleeve", "Waffle Raglan", "Grey / Cream", "raglan",
    "Long-sleeve waffle-knit raglan with a cream body, grey sleeves and collar, and JITTOKCULTURE with five stars on the chest.",
    ["grey-waffle-raglan-front.webp", "grey-waffle-raglan-back.webp"], 8),
  piece("brown-waffle-raglan-long-sleeve", "Waffle Raglan", "Brown / Cream", "raglan",
    "Long-sleeve waffle-knit raglan with a cream body, brown sleeves and collar, and JITTOKCULTURE with five stars on the chest.",
    ["brown-waffle-raglan-front.webp", "brown-waffle-raglan-back.webp"], 9),
  piece("black-waffle-raglan-long-sleeve", "Waffle Raglan", "Black / Cream", "raglan",
    "Long-sleeve waffle-knit raglan with a cream body, black sleeves and collar, and JITTOKCULTURE with five stars on the chest.",
    ["black-waffle-raglan-front.webp", "black-waffle-raglan-back.webp"], 10),
  piece("black-arabic-raglan-long-sleeve", "Arabic Raglan", "Black / Red", "raglan",
    "Black long-sleeve raglan with Jittok Culture in red Arabic lettering on the chest. The back says: Life is for those who dare.",
    ["black-arabic-raglan-front.webp", "black-arabic-raglan-back.webp"], 11),
  piece("white-arabic-raglan-long-sleeve", "Arabic Raglan", "White / Red", "raglan",
    "White long-sleeve raglan with Jittok Culture in red Arabic lettering on the chest. The back says: Life is for those who dare.",
    ["white-arabic-raglan-front.webp", "white-arabic-raglan-back.webp"], 12),
  piece("black-gods-hands-tee", "God's Hands Tee", "Black / Red", "crewneck",
    "Black oversized short-sleeve tee with All in God's Hands in big red letters across the front.",
    ["black-gods-hands-tee-front.webp"], 13),
  piece("blue-gods-hands-tee", "God's Hands Tee", "Light Blue / Red", "crewneck",
    "Light blue oversized short-sleeve tee with All in God's Hands in big red letters across the front.",
    ["blue-gods-hands-tee-front.webp"], 14),
  piece("navy-gradient-long-sleeve", "Gradient Crewneck", "Navy", "crewneck",
    "Navy long-sleeve crewneck that fades to a lighter blue, with a small Jittok Culture logo on the chest. The back says: Choose the people who choose you.",
    ["navy-gradient-crewneck-front.webp", "navy-gradient-crewneck-back.webp"], 15),
  piece("pink-gradient-long-sleeve", "Gradient Crewneck", "Pink", "crewneck",
    "Pink long-sleeve crewneck that fades to a deeper pink, with a raised heart design on the chest and a raised pattern down both sleeves.",
    ["pink-gradient-crewneck-front.webp", "pink-gradient-crewneck-back.webp"], 16),
  piece("camo-emblem-raglan-long-sleeve", "Camo Emblem Raglan", "White / Camo", "raglan",
    "Long-sleeve raglan with a white body, camo sleeves and collar, and a big JITTOK emblem in camo letters with a row of stars across the front.",
    ["camo-emblem-raglan-front.webp"], 17),
  piece("black-bad-days-tee", "Bad Days Tee", "Black / Pink", "crewneck",
    "Black oversized short-sleeve tee. The front says Bad Days to Build Better Days in pink patterned letters, with three crosses. The back is plain.",
    ["black-bad-days-tee-front.webp", "black-bad-days-tee-back.webp"], 18),
  piece("white-bad-days-tee", "Bad Days Tee", "White / Pink", "crewneck",
    "White oversized short-sleeve tee. The front says Bad Days to Build Better Days in pink patterned letters, with three crosses. The back is plain.",
    ["white-bad-days-tee-front.webp", "white-bad-days-tee-back.webp"], 19),
  piece("black-worldwide-gradient-tee", "Worldwide Tee", "Black / Charcoal", "crewneck",
    "Oversized short-sleeve tee that fades from black to charcoal, with JITTOK and five red stars across the front. The back is plain.",
    ["worldwide-tee-front.webp", "worldwide-tee-back.webp"], 20),
  piece("black-camo-jt-tee", "Camo JT Tee", "Black Camo / Yellow", "crewneck",
    "Oversized short-sleeve tee in black camo, with a big yellow JT star logo on the front. The back is plain.",
    ["camo-jt-tee-front.webp", "camo-jt-tee-back.webp"], 21),
  piece("lavender-script-long-sleeve", "Lavender Script Crewneck", "Lavender", "crewneck",
    "Lavender long-sleeve crewneck that fades to a deeper purple, with white script lettering and pink hearts down the front. The back is plain.",
    ["lavender-script-front.webp", "lavender-script-back.webp"], 22),
  piece("navy-script-long-sleeve", "Navy Script Crewneck", "Navy", "crewneck",
    "Navy long-sleeve crewneck in an oversized cut, with Jittok Culture in white script running down one side of the front. The back is plain.",
    ["navy-script-front.webp", "navy-script-back.webp"], 23),
  piece("black-tie-dye-long-sleeve", "Tie-Dye Crewneck", "Black / Grey", "crewneck",
    "Black and grey tie-dye long-sleeve crewneck in a ribbed knit, with JITTOK CULTURE in white across the chest. The back has the dye pattern only.",
    ["tie-dye-crewneck-front.webp", "tie-dye-crewneck-back.webp"], 24),
  // The print is on the back, so the back comes first.
  piece("charcoal-star-waffle-long-sleeve", "Star Waffle Crewneck", "Charcoal", "waffle",
    "Charcoal long-sleeve waffle-knit crewneck. The front is plain, and the back has the JT logo inside a ring of white stars.",
    ["charcoal-waffle-back.webp", "charcoal-waffle-front.webp"], 25),
  beanie("black-jittok-beanie", "Black / White", "Black ribbed knit beanie with a folded edge and the JITTOK tag in white on the front.",
    ["black-beanie-front.webp", "black-beanie-back.webp"], 26),
  beanie("white-jittok-beanie", "White / Black", "White ribbed knit beanie with a folded edge and the JITTOK tag in black on the front.",
    ["white-beanie-front.webp", "white-beanie-back.webp"], 27),
  cap("red-jt-star-snapback", "Red / White", "Red snapback cap with a flat brim and the JT star logo embroidered in white on the front.", ["red-cap-front.webp", "red-cap-side.webp"], 28),
  cap("black-jt-star-snapback", "Black / White", "Black snapback cap with a flat brim and the JT star logo embroidered in white on the front.", ["black-cap-front.webp", "black-cap-side.webp"], 29),
  sweatpants("black-wide-leg-sweatpants", "Black", "Black sweatpants with a wide leg, an elastic waistband, side pockets and the JT star logo in white on the front. One small pocket on the back.", ["black-sweatpants-front.webp", "black-sweatpants-back.webp"], 30),
  sweatpants("grey-wide-leg-sweatpants", "Light Grey", "Light grey sweatpants with a wide leg, an elastic waistband, side pockets and the JT star logo in black on the front. One small pocket on the back.", ["grey-sweatpants-front.webp", "grey-sweatpants-back.webp"], 31),
];

// One shirt in more than one colour: shown as a single product with a colour choice. The first colour is shown first.
// For other products, and to change these, use "Another colour of" in Admin > Products.
export const colourGroups = [
  ["black-arabic-raglan-long-sleeve", "white-arabic-raglan-long-sleeve"],
  ["black-gods-hands-tee", "blue-gods-hands-tee"],
  ["grey-waffle-raglan-long-sleeve", "brown-waffle-raglan-long-sleeve", "black-waffle-raglan-long-sleeve"],
  ["black-bad-days-tee", "white-bad-days-tee"],
  ["black-jittok-beanie", "white-jittok-beanie"],
  ["red-jt-star-snapback", "black-jt-star-snapback"],
  ["black-wide-leg-sweatpants", "grey-wide-leg-sweatpants"],
];

// The shirts on the home page until others are chosen in Admin > Home page. Two colours of one shirt take one place.
export const bestSellerSlugs = ["camo-raglan-long-sleeve", "burgundy-raglan-long-sleeve", "navy-gradient-long-sleeve", "pink-gradient-long-sleeve"];
// The second row.
export const newShirtSlugs = ["black-arabic-raglan-long-sleeve", "white-arabic-raglan-long-sleeve", "black-gods-hands-tee", "blue-gods-hands-tee", "blue-raglan-long-sleeve"];
// Under the garage photo.
export const moreShirtSlugs = ["black-bad-days-tee", "white-bad-days-tee", "black-worldwide-gradient-tee", "black-camo-jt-tee", "lavender-script-long-sleeve"];

/*
 * Tees from before the new drop. They stay untouched in the database and are
 * only left out of this website. Remove a line to show that tee again. Until
 * then next.config.ts sends its old address to the collection.
 */
export const retiredSlugs = new Set([
  "blue-ringer-sky-blueandwhite",
  "henley-01-black-black",
  "henley-02-white-white",
  "ringer-tee-black-blackandwhite",
  "ringer-tee-golden-offwhiteandgoldenyellow",
  "ringer-tee-maroon-offwhiteandmaroon",
  "ringer-tee-white-whiteandblack",
  "rust-ringer-chocolate-andcream",
  "slub-01-black-black",
  "slub-02-white-white",
  "waffle-01-black-black",
  "waffle-02-acid-wash-acid-wash",
  "waffle-02-white-white",
  "waffle-03-brown-brown",
]);

const dropSlugs = new Set(dropProducts.map((product) => product.slug));
export const isDropSlug = (slug: string) => dropSlugs.has(slug);

export function mergeCatalogue(saved: FirebaseProduct[]): FirebaseProduct[] {
  const current = saved.filter((product) => !retiredSlugs.has(product.slug));
  const taken = new Set(current.map((product) => product.slug));
  // A hidden product still counts as taken, or its starting version would come back. Nothing without a price is ever on sale.
  return [...dropProducts.filter((product) => !taken.has(product.slug)), ...current]
    .filter((product) => !product.hidden && (product.sellingPrice ?? product.price) !== 0);
}
