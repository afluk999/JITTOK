import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getShippingText } from "@/lib/contentService";
import { getServerHome, getServerProduct, getServerProducts } from "@/lib/serverCatalog";
import { getProductCollection, getProductDescription, getProductSellingPrice, type FirebaseProduct } from "@/lib/productService";
import ProductPage from "./product-client";
import { serializeJsonLd } from "@/lib/jsonLd";
import { getColourName, getColours, groupColours } from "@/lib/colours";
import { getSuggestions } from "@/lib/shopLines";
import { getQuote } from "@/lib/checkout";
import { absoluteUrl, getSearchName, pageMetadata, productUrl } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const revalidate = 60;

export async function generateStaticParams() {
  return (await getServerProducts()).map(({ slug }) => ({ slug }));
}
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getServerProduct((await params).slug);
  if (!product) return { title: "Product not found", robots: { index: false, follow: false } };
  const title = getSearchName(product) + (product.variant ? `, ${product.variant}` : "");
  const description = (getProductDescription(product) || `${title} from JITTOK. Free shipping on prepaid orders and cash on delivery across India.`).slice(0, 160);
  return pageMetadata({ title, description, path: "/product/" + encodeURIComponent(product.slug), image: product.images[0] });
}
export default async function Page({ params }: Props) {
  const product = await getServerProduct((await params).slug);
  if (!product) notFound();
  const serializable = JSON.parse(JSON.stringify(product)) as FirebaseProduct;
  const products = await getServerProducts();
  const colours = getColours(product, products);
  // Other shirts only, each with all of its colours.
  const others = groupColours(products.filter((item) => !colours.some(({ slug }) => slug === item.slug)));
  const picked = getSuggestions(product, others.map(([first]) => first), 4);
  const suggestions = JSON.parse(JSON.stringify(picked.flatMap((first) => getColours(first, products)))) as FirebaseProduct[];
  const { content } = await getServerHome();
  const { checkout } = content;
  const price = getProductSellingPrice(product);
  const collection = getProductCollection(product);
  const crumbs = [
    { name: "Collection", item: `${SITE_URL}/collections` },
    ...(collection ? [{ name: collection[0].toUpperCase() + collection.slice(1), item: `${SITE_URL}/collections/${collection}` }] : []),
    { name: product.name, item: productUrl(product) },
  ];
  const structured = { "@context": "https://schema.org", "@graph": [
    {
      "@type": "Product", name: getSearchName(product), url: productUrl(product),
      description: getProductDescription(product) || getSearchName(product), image: product.images.map(absoluteUrl),
      sku: product.id, brand: { "@type": "Brand", name: "JITTOK" },
      ...(product.variant ? { color: product.variant } : {}),
      offers: { "@type": "Offer", priceCurrency: "INR", price, url: productUrl(product),
        itemCondition: "https://schema.org/NewCondition",
        availability: product.status === "sold-out" || product.stock <= 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
        hasMerchantReturnPolicy: { "@type": "MerchantReturnPolicy", merchantReturnLink: `${SITE_URL}/shipping` },
        ...(checkout.prepaidEnabled ? { shippingDetails: { "@type": "OfferShippingDetails",
          shippingRate: { "@type": "MonetaryAmount", value: getQuote(price, "prepaid", checkout).shipping, currency: "INR" },
          shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
        } } : {}) },
    },
    { "@type": "BreadcrumbList", itemListElement: crumbs.map((crumb, index) => ({ "@type": "ListItem", position: index + 1, ...crumb })) },
  ] };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structured) }} />
    <ProductPage key={product.id || product.slug} initialProduct={serializable} suggestions={suggestions}
      colours={colours.map((item) => ({ slug: item.slug, name: getColourName(item) }))}
      texts={{ size: content.sizeText, shipping: getShippingText(content), care: content.careText }} /></>;
}
