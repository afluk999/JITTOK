import { getQuote, type CheckoutSettings } from "@/lib/checkout";
import { absoluteUrl, getSearchName, productUrl } from "@/lib/seo";
import { getProductDescription, getProductOriginalPrice, getProductSellingPrice, getProductSizes, isProductSoldOut, type FirebaseProduct } from "@/lib/productService";

function escapeXml(value: string) {
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function tag(name: string, value: string) {
  return `<g:${name}>${escapeXml(value)}</g:${name}>`;
}

const rupees = (value: number) => `${value.toFixed(2)} INR`;

/*
 * The product list that Google Merchant Center, Bing and Meta read. Every size
 * is its own entry, and item_group_id tells them the sizes are one product.
 */
export function buildProductFeed(products: FirebaseProduct[], checkout: CheckoutSettings) {
  const items = products.filter((product) => product.images?.length && getProductSellingPrice(product) > 0).flatMap((product) => {
    const price = getProductSellingPrice(product);
    const original = getProductOriginalPrice(product);
    const name = getSearchName(product);
    const colour = product.variant?.trim() ?? "";
    const [image, ...more] = product.images.map(absoluteUrl);
    // Google takes at most three colours, separated by a slash.
    const colours = colour.split("/").map((part) => part.trim()).filter(Boolean).slice(0, 3).join("/");

    return getProductSizes(product).map((size) => {
      const soldOut = isProductSoldOut(product) || product.sizeStock?.[size] === 0;
      return `<item>${[
        tag("id", `${product.slug}-${size}`.toLowerCase().replace(/\s+/g, "-").slice(0, 50)),
        tag("item_group_id", product.slug.slice(0, 50)),
        tag("title", [name, colour, size].filter(Boolean).join(", ").slice(0, 150)),
        tag("description", getProductDescription(product) || `${name} from JITTOK.`),
        tag("link", productUrl(product)),
        tag("image_link", image),
        ...more.slice(0, 10).map((url) => tag("additional_image_link", url)),
        tag("availability", soldOut ? "out_of_stock" : "in_stock"),
        tag("price", rupees(original ?? price)),
        ...(original ? [tag("sale_price", rupees(price))] : []),
        tag("condition", "new"),
        tag("brand", "JITTOK"),
        tag("identifier_exists", "no"),
        ...(colours ? [tag("color", colours)] : []),
        tag("size", size),
        ...(product.storeCategory ? [] : [tag("age_group", "adult"), tag("gender", "unisex")]),
        ...(product.category === "T-Shirts" ? [tag("google_product_category", "212")] : []),
        ...(product.category ? [tag("product_type", product.category)] : []),
        ...(checkout.prepaidEnabled ? [`<g:shipping>${tag("country", "IN")}${tag("service", "Prepaid")}${tag("price", rupees(getQuote(price, "prepaid", checkout).shipping))}</g:shipping>`] : []),
      ].join("")}</item>`;
    });
  });

  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>JITTOK</title><link>https://jittok.in</link><description>JITTOK streetwear</description>${items.join("")}</channel></rss>`;
}
