import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { randomUUID, webcrypto } from "node:crypto";
import ts from "typescript";

// Run services against explicit fakes. These tests never contact the live store.
function load(file, mocks = {}) {
  const source = readFileSync(resolve(file), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  } }).outputText;
  const exports = {};
  runInNewContext(js, { exports, URL, crypto: { randomUUID, getRandomValues: (array) => webcrypto.getRandomValues(array) }, Uint8Array, console, require(name) {
    if (Object.hasOwn(mocks, name)) return mocks[name];
    throw new Error(`Unexpected dependency: ${name}`);
  } }, { filename: file });
  return exports;
}

test("admin access requires the designated email AND verified ownership", async () => {
  const auth = { currentUser: null, authStateReady: async () => {} };
  const access = load("src/lib/adminAccess.ts", {
    "firebase/auth": {}, "@/lib/firebase": { auth },
  });
  const user = (email, verified) => ({ getIdTokenResult: async () => ({ claims: { email, email_verified: verified } }) });
  await assert.rejects(access.requireAdmin(), /admin access/);
  for (const candidate of [user(access.ADMIN_EMAIL, false), user("someone@example.com", true), user(access.ADMIN_EMAIL, "true")]) {
    auth.currentUser = candidate;
    await assert.rejects(access.requireAdmin(), /admin access/);
  }
  auth.currentUser = user(access.ADMIN_EMAIL, true);
  assert.equal(await access.requireAdmin(), auth.currentUser);
});

test("a slow token check cannot restore access after sign-out", async () => {
  let callback;
  let resolveToken;
  const states = [];
  const access = load("src/lib/adminAccess.ts", {
    "firebase/auth": { onIdTokenChanged: (_auth, cb) => { callback = cb; return () => {}; } },
    "@/lib/firebase": { auth: {} },
  });
  const unsubscribe = access.onAdminStateChanged({}, user => states.push(user));
  callback({ getIdTokenResult: () => new Promise(resolve => { resolveToken = resolve; }) });
  callback(null);
  resolveToken({ claims: { email: access.ADMIN_EMAIL, email_verified: true } });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(states, [null]);
  unsubscribe();
});

function catalog(allowed = true, queryError = null) {
  const calls = [];
  const fs = {
    collection: (_db, name) => name, doc: (_db, name, id) => `${name}/${id}`,
    query: (...args) => args, where: (...args) => args, orderBy: (...args) => args,
    getDocs: async q => { calls.push(["query", q]); return { docs: [] }; },
    getDocsFromServer: async q => { if (queryError) throw queryError; calls.push(["query", q]); return { docs: [] }; },
    serverTimestamp: () => "SERVER_TIMESTAMP", deleteField: () => "DELETE_FIELD",
    updateDoc: async (...args) => calls.push(["update", ...args]),
    addDoc: async (...args) => { calls.push(["create", ...args]); return { id: "copy-id" }; },
    writeBatch: () => ({ set: (...args) => calls.push(["set", ...args]), update: (...args) => calls.push(["batch", ...args]), commit: async () => calls.push(["commit"]) }),
  };
  const service = load("src/lib/productService.ts", {
    "@/data/drop": { mergeCatalogue: (saved) => saved, retiredSlugs: new Set(["old-tee"]), isDropSlug: (slug) => slug === "drop-tee",
      dropProducts: [{ id: "drop-tee", slug: "drop-tee", name: "Drop", price: 1199, sellingPrice: 1199, images: ["/a.webp"], status: "published" }] },
    "@/lib/contentService": { resolveCollectionSlug: (slug) => (slug ?? "").trim().toLowerCase() },
    "@/lib/firestoreAccess": {
      firestore: async () => fs, showChangesNow: async () => {},
      adminFirestore: async () => { if (!allowed) throw new Error("Admin required"); return fs; },
    },
  });
  return { service, calls };
}

test("public catalog queries constrain status even when the client is signed out", async () => {
  const { service, calls } = catalog(false);
  await service.getPublicProducts();
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [["query", ["products", ["status", "in", ["published", "sold-out"]]]]]);
  await assert.rejects(service.getProducts(), /Admin required/);
  await assert.rejects(service.saveProducts([{ product: { id: "p1", slug: "tee" }, patch: { name: "Changed" } }]), /Admin required/);
  await assert.rejects(service.deleteProduct({ id: "p1", slug: "tee" }), /Admin required/);
  assert.equal(calls.length, 1);
});

test("clearing an optional product field deletes it without clearing omitted fields", async () => {
  const { service, calls } = catalog();
  await service.saveProducts([{ product: { id: "p1", slug: "tee" }, patch: { collection: undefined, sellingPrice: 599 } }]);
  const [, path, data] = calls[0];
  assert.equal(path, "products/p1");
  assert.equal(data.collection, "DELETE_FIELD");
  assert.equal(data.price, 599);
  assert.equal(Object.hasOwn(data, "category"), false);
});

test("catalog outages reject instead of presenting products as missing", async () => {
  const { service } = catalog(false, new Error("Catalog offline"));
  await assert.rejects(service.getProductBySlugFromFirebase("tee"), /Catalog offline/);
});

test("bulk product changes are bounded and copies remain hidden", async () => {
  const { service, calls } = catalog();
  const product = { id: "p1", slug: "tee", name: "Tee", price: 499, createdAt: "OLD", status: "published", inCode: false, retired: false };
  await assert.rejects(service.saveProducts(Array.from({ length: 201 }, () => ({ product, patch: {} }))));
  assert.equal(calls.length, 0);
  await service.saveProducts([{ product, patch: { status: "draft" } }]);
  assert.equal(calls[0][2].status, "draft");
  assert.equal(calls.at(-1)[0], "commit");
  await service.duplicateProduct(product, [product]);
  const copy = calls.at(-1)[2];
  assert.equal(copy.status, "draft");
  for (const key of ["id", "inCode", "retired"]) assert.equal(Object.hasOwn(copy, key), false);
  assert.equal(copy.slug, "tee-copy");
  assert.notEqual(copy.createdAt, "OLD");
});

test("a shirt from the code gets a full saved copy, and stays readable when hidden", async () => {
  const { service, calls } = catalog();
  const product = { id: "drop-tee", slug: "drop-tee", inCode: true };
  await service.saveProducts([{ product, patch: { sellingPrice: 999 } }]);
  const [kind, path, data] = calls[0];
  assert.deepEqual([kind, path], ["set", "products/drop-tee"]);
  assert.deepEqual([data.name, data.price, data.sellingPrice, data.displayPrice], ["Drop", 999, 999, "₹999"]);
  await service.saveProducts([{ product, patch: { status: "draft" } }]);
  assert.deepEqual([calls.at(-2)[2].status, calls.at(-2)[2].hidden], ["published", true]);
  await service.saveProducts([{ product: { ...product, inCode: false }, patch: { status: "sold-out" } }]);
  assert.deepEqual([calls.at(-2)[2].status, calls.at(-2)[2].hidden], ["sold-out", false]);
  await assert.rejects(service.deleteProduct(product), /only be hidden/);
});

test("a new product never takes the address of an old, hidden or coded one", () => {
  const { service } = catalog();
  assert.equal(service.freeSlug("God's Tee-Black / Red", []), "gods-tee-black-red");
  assert.equal(service.freeSlug("Old Tee", []), "old-tee-2");
  assert.equal(service.freeSlug("drop tee", [{ slug: "drop-tee-2" }]), "drop-tee-3");
});

test("contact details are cleaned once, and old settings are ignored", () => {
  const drop = load("src/data/drop.ts");
  const content = load("src/lib/contentService.ts", { "@/lib/homePresentation": load("src/lib/homePresentation.ts"), "@/lib/firestoreAccess": {},
    "@/lib/checkout": load("src/lib/checkout.ts"), "@/data/drop": drop, "@/lib/site": load("src/lib/site.ts") });
  const saved = content.normaliseHomeContent({ whatsappNumber: "9207300901", phoneNumber: "", instagramUsername: "@jittok", instagramUrl: "https://www.instagram.com/jittok.in?utm_source=qr",
    supportEmail: "not an email", facebookUrl: "javascript:alert(1)", reelsItems: [{}], sectionVisibility: { hero: false, reels: true } });
  assert.equal(saved.whatsappNumber, "919207300901");
  assert.equal(saved.instagramUsername, "@jittok.in");
  assert.equal(saved.instagramUrl, "https://www.instagram.com/jittok.in/");
  assert.equal(saved.supportEmail, "jittokofficial@gmail.com");
  assert.equal(saved.facebookUrl, "");
  // Nothing about the business or refunds is claimed until the owner writes it.
  assert.deepEqual([saved.businessName, saved.businessAddress, saved.gstNumber, saved.complaintsName, saved.cancelText, saved.refundText], ["", "", "", "", "", ""]);
  assert.equal(content.cleanGstNumber("32abcde1234f1z5"), "32ABCDE1234F1Z5");
  assert.equal(content.cleanGstNumber("12345"), "");
  assert.equal("reelsItems" in saved || "reels" in saved.sectionVisibility, false);
  assert.deepEqual([saved.sectionVisibility.hero, saved.sectionVisibility.campaign], [false, true]);
  assert.deepEqual(plain(saved.newShirts), plain(drop.newShirtSlugs));
  assert.equal(content.getInstagramName("https://evil.example/jittok"), "");
});

test("colours can be joined and split in admin", () => {
  const colours = load("src/lib/colours.ts", { "@/data/drop": { colourGroups: [["a", "b"]] } });
  const names = (products) => colours.groupColours(products).map((group) => group.map(({ slug }) => slug).join("+"));
  assert.deepEqual(plain(names([{ slug: "b" }, { slug: "a" }, { slug: "c" }])), ["a+b", "c"]);
  assert.deepEqual(plain(colours.groupColours([{ slug: "b" }], [{ slug: "a" }, { slug: "b" }, { slug: "c" }]).map((group) => group.map(({ slug }) => slug))), [["a", "b"]]);
  assert.deepEqual(plain(names([{ slug: "a" }, { slug: "b", colourOf: "" }, { slug: "c", colourOf: "a" }])), ["a+c", "b"]);
});

test("launch changes at the exact India-time boundary and requires a valid image and date", () => {
  const home = load("src/lib/homePresentation.ts");
  const time = Date.parse("2026-10-04T18:00:00+05:30");
  const value = home.normalizeHomePresentation({ launchEnabled: true, launchAt: "2026-10-04T18:00:00+05:30", launchDesktop: "/launch.png", launchHref: "/collections/new" });
  assert.equal(home.resolveHero(value, time - 1).desktop, "/drop/hero-phone-call.jpg");
  assert.equal(home.resolveHero(value, time).desktop, "/launch.png");
  assert.equal(home.resolveHero(value, time).mobile, "/launch.png");
  assert.equal(home.resolveHero({ ...value, launchAt: "invalid" }, time).desktop, "/drop/hero-phone-call.jpg");
  assert.equal(home.resolveHero({ ...value, launchEnabled: false }, time).desktop, "/drop/hero-phone-call.jpg");
  assert.equal(home.normalizeHomePresentation(null).heroDesktop, "/drop/hero-phone-call.jpg");
  assert.equal(home.normalizeHomePresentation({ heroHref: "//outside.example", heroDesktop: "javascript:alert(1)" }).heroHref, "/collections");
});

test("catalog text cannot terminate a JSON-LD script", () => {
  const { serializeJsonLd } = load("src/lib/jsonLd.ts");
  const value = { name: '</script><script>alert("x")</script>' };
  const encoded = serializeJsonLd(value);
  assert.equal(encoded.includes("<"), false);
  assert.deepEqual(JSON.parse(encoded), value);
});

test("CSV exports quote multiline text and neutralize spreadsheet formulas", () => {
  const { csvCell } = load("src/lib/csv.ts");
  assert.equal(csvCell('Cotton, "soft"\ntee'), '"Cotton, ""soft""\ntee"');
  for (const input of ["=1+1", " +123", "@SUM(A1)", "-1+2", "\t=1"]) {
    assert.ok(csvCell(input).startsWith('"\''));
  }
});

const checkout = load("src/lib/checkout.ts");
const format = load("src/lib/format.ts");
const site = load("src/lib/site.ts");
const plain = (value) => JSON.parse(JSON.stringify(value));

test("cash on delivery adds shipping and prepaid ships free by default", () => {
  const settings = checkout.normaliseCheckoutSettings(undefined);
  assert.deepEqual(plain(checkout.getQuote(1199, "prepaid", settings)), { subtotal: 1199, discount: 0, shipping: 0, total: 1199 });
  assert.deepEqual(plain(checkout.getQuote(1199, "cod", settings)), { subtotal: 1199, discount: 0, shipping: 100, total: 1299 });
});

test("a discount only applies to prepaid, and one payment method always stays on", () => {
  const settings = checkout.normaliseCheckoutSettings({ prepaidDiscountPercent: 15, codShipping: 80, freeShippingOver: 2000 });
  assert.equal(checkout.getQuote(1000, "prepaid", settings).total, 850);
  assert.equal(checkout.getQuote(1000, "cod", settings).total, 1080);
  assert.equal(checkout.getQuote(2000, "cod", settings).total, 2000);
  const off = checkout.normaliseCheckoutSettings({ prepaidEnabled: false, codEnabled: false });
  assert.equal(checkout.resolvePaymentMethod("cod", off), "prepaid");
});

test("customer details accept Indian numbers and reject incomplete addresses", () => {
  const good = { name: "Shini", phone: "+91 98765 43210", altPhone: "", email: "", address: "12 Test House, Kochi", city: "Kochi", pincode: "682001", state: "Kerala" };
  assert.deepEqual(plain(checkout.validateCustomer(good)), {});
  assert.deepEqual(Object.keys(checkout.validateCustomer({ ...good, phone: "12345", pincode: "0123", city: "", state: "" })).sort(), ["city", "phone", "pincode", "state"]);
  assert.deepEqual(Object.keys(checkout.validateCustomer({ ...good, altPhone: "9876543210" })), ["altPhone"]);
});

const sampleOrder = { orderReference: "JT-TEST2345", customerName: "Shini K", customerPhone: "9876543210", status: "new", source: "cart", paymentMethod: "prepaid",
  items: [{ productId: "p1", productName: "BLACK WAFFLE", variant: "Black", slug: "black", size: "M", quantity: 2, unitPrice: 999, lineTotal: 1998 }], subtotal: 1998, shipping: 0, total: 1998 };

test("WhatsApp links and messages carry the right number, amount and tracking", () => {
  const whatsapp = load("src/lib/whatsapp.ts", { "@/lib/checkout": checkout, "@/lib/format": format, "@/lib/site": site });
  assert.match(whatsapp.whatsappLink("98765 43210", "a & b"), /^https:\/\/wa\.me\/919876543210\?text=a%20%26%20b$/);
  assert.match(whatsapp.orderMessage("received", sampleOrder), /Hi Shini,[^]*JT-TEST2345[^]*₹1,998/);
  assert.match(whatsapp.orderMessage("payment", sampleOrder, "shop@upi"), /shop@upi/);
  assert.match(whatsapp.orderMessage("payment", { ...sampleOrder, paymentMethod: "cod" }, "shop@upi"), /^(?![^]*shop@upi)[^]*cash on delivery/);
  assert.match(whatsapp.orderMessage("dispatched", { ...sampleOrder, courier: "DTDC", trackingNumber: "D123" }), /DTDC[^]*D123/);
});

test("profit counts confirmed orders only and flags unknown product costs", () => {
  const profit = load("src/lib/profit.ts");
  const costs = profit.normaliseCostSettings({ unitCosts: { p1: 400 }, shippingCost: 70, codCharge: 40, prepaidPercent: 2 });
  const confirmed = { ...sampleOrder, status: "confirmed" };
  const summary = profit.summariseProfit([sampleOrder, confirmed, { ...confirmed, status: "cancelled" }], costs);
  assert.equal(summary.orders, 1);
  assert.equal(summary.profit, 1998 - 800 - 70 - 40);
  assert.equal(summary.missingCosts, 0);
  assert.equal(profit.isMissingProductCost(confirmed, profit.defaultCostSettings), true);
});

function orders(reject) {
  const saved = [];
  const service = load("src/lib/orderService.ts", {
    "@/lib/firestoreAccess": { firestore: async () => ({ collection: (_db, name) => name, serverTimestamp: () => "NOW",
      addDoc: async (_ref, data) => { if (reject && "paymentMethod" in data) throw Object.assign(new Error("denied"), { code: "permission-denied" }); saved.push(data); return { id: "o1" }; } }) },
  });
  return { service, saved };
}

test("orders are still saved when the published rules are the older ones", async () => {
  const input = { ...sampleOrder, status: undefined, discount: 100, total: 1898, customerEmail: "a@b.in", deliveryAddress: "12 Test House" };
  const current = orders(false);
  await current.service.createOrder(input);
  assert.equal(current.saved[0].paymentMethod, "prepaid");
  const older = orders(true);
  await older.service.createOrder(input);
  const data = older.saved[0];
  assert.equal("paymentMethod" in data || "discount" in data || "customerEmail" in data, false);
  assert.equal(data.total, data.subtotal + data.shipping);
  assert.match(data.deliveryAddress, /Prepaid[^]*a@b\.in/);
  assert.match(older.service.generateOrderReference(), /^JT-[2-9A-HJ-NP-Z]{8}$/);
});

test("the new drop hides old tees and gives way to the admin version", () => {
  const drop = load("src/data/drop.ts");
  const merged = drop.mergeCatalogue([{ slug: "henley-01-black-black" }, { slug: "brand-new-tee" }, { slug: "burgundy-raglan-long-sleeve", hidden: true }, { slug: "camo-raglan-long-sleeve", price: 1 }]);
  const slugs = merged.map((product) => product.slug);
  assert.equal(slugs.includes("henley-01-black-black"), false);
  assert.equal(slugs.includes("brand-new-tee"), true);
  assert.equal(slugs.includes("burgundy-raglan-long-sleeve"), false);
  assert.equal(slugs.filter((slug) => slug === "camo-raglan-long-sleeve").length, 1);
  assert.equal(merged.find((product) => product.slug === "camo-raglan-long-sleeve").price, 1);
});

test("the shopping feed lists each size once, groups colours, and gives only the price people pay", () => {
  const site = load("src/lib/site.ts");
  const seo = load("src/lib/seo.ts", { "@/lib/site": site });
  const checkout = load("src/lib/checkout.ts");
  const service = {
    getProductDescription: (product) => product.description, getProductSellingPrice: (product) => product.sellingPrice,
    getProductSizes: (product) => product.sizes, isProductSoldOut: (product) => product.stock <= 0,
  };
  const { buildProductFeed } = load("src/lib/productFeed.ts", { "@/lib/checkout": checkout, "@/lib/seo": seo, "@/lib/productService": service,
    "@/lib/colours": { getStyle: (product) => product.colourOf || product.slug } });
  const product = { slug: "camo-raglan-long-sleeve", name: "Camo Raglan", variant: "White / Camo", category: "T-Shirts", description: "Soft & <warm>",
    images: ["/drop/a.webp", "https://res.cloudinary.com/x/b.png"], sizes: ["S", "M"], sizeStock: { S: 0, M: 4 }, stock: 4, sellingPrice: 1199, originalPrice: 1499 };
  const feed = buildProductFeed([product, { ...product, images: [] }], checkout.defaultCheckoutSettings);
  assert.equal(feed.match(/<item>/g).length, 2);
  assert.match(feed, /<g:title>Camo Raglan Long Sleeve T-Shirt, White \/ Camo, S<\/g:title>/);
  assert.match(feed, /-s<\/g:id>.*?out_of_stock.*?-m<\/g:id>.*?in_stock/);
  assert.match(feed, /<g:price>1199\.00 INR<\/g:price>/);
  assert.doesNotMatch(feed, /1499|sale_price/);
  const beanie = buildProductFeed([{ ...product, slug: "white-beanie", colourOf: "black-beanie", name: "Beanie", category: "Accessories", storeCategory: "caps", sizes: ["Free Size"] }], checkout.defaultCheckoutSettings);
  assert.match(beanie, /<g:item_group_id>black-beanie<.*<g:size>One size<.*<g:gender>unisex<.*<g:google_product_category>173</);
  assert.match(feed, /Soft &amp; &lt;warm&gt;/);
  assert.match(feed, /<g:image_link>https:\/\/jittok\.in\/drop\/a\.webp/);
  assert.match(feed, /<g:color>White\/Camo</);
});

const orderEmail = load("src/lib/orderEmail.ts", { "@/lib/checkout": checkout, "@/lib/format": format, "@/lib/site": site });
const shopFacts = { deliveryTime: "7–9 days", exchangeText: "Message us within 7 days.", supportEmail: "shop@example.com" };

test("order emails carry the right facts for each status", () => {
  const order = { ...sampleOrder, paymentMethod: "cod", shipping: 100, total: 2098, courier: "DTDC", trackingNumber: "D123", trackingUrl: "https://track.example/D123", deliveryAddress: "12 Test House\nEmail: a@b.in" };
  const confirmed = orderEmail.buildOrderEmail(order, "confirmed", shopFacts);
  assert.equal(confirmed.subject, "Your order is confirmed (JT-TEST2345)");
  for (const part of [confirmed.text, confirmed.html]) {
    assert.match(part, /Hi Shini,[^]*7–9 days[^]*12 Test House[^]*BLACK WAFFLE[^]*₹2,098/);
    assert.doesNotMatch(part, /a@b\.in|DTDC/);
  }
  const shipped = orderEmail.buildOrderEmail(order, "shipped", shopFacts);
  assert.match(shipped.text, /keep ₹2,098 ready[^]*DTDC[^]*D123[^]*https:\/\/track\.example\/D123/);
  assert.match(orderEmail.buildOrderEmail({ ...order, trackingUrl: "javascript:alert(1)" }, "shipped", shopFacts).html, /jittok\.in\/orders\?ref=JT-TEST2345/);
  assert.match(orderEmail.buildOrderEmail(order, "delivered", shopFacts).text, /Message us within 7 days/);
});

test("customer text cannot add its own code to an email", () => {
  const { html } = orderEmail.buildOrderEmail({ ...sampleOrder, customerName: "<img/src=x>", deliveryAddress: '"><script>x</script>' }, "confirmed", shopFacts);
  assert.doesNotMatch(html, /<img|<script/);
});

test("the customer's email is found, also in orders saved under the older rules", () => {
  assert.equal(orderEmail.getOrderEmail({ customerEmail: " a@b.in " }), "a@b.in");
  assert.equal(orderEmail.getOrderEmail({ deliveryAddress: "12 Test House\nPayment: Prepaid\nEmail: a@b.in" }), "a@b.in");
  for (const customerEmail of ["", "nobody", "a@b.in,c@d.in", "a@b.in\nBcc: c@d.in"]) assert.equal(orderEmail.getOrderEmail({ customerEmail }), "");
  assert.deepEqual(["new", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"].filter(orderEmail.isEmailStatus), ["confirmed", "shipped", "delivered"]);
});
