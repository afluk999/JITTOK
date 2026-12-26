import InfoPage from "@/components/InfoPage";
import { getQuote } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";
import { getServerHome } from "@/lib/serverCatalog";
import { DELIVERY_TIME, SUPPORT_EMAIL } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Shipping and Returns", description: "JITTOK delivery times, shipping charges, cash on delivery and size exchanges.", path: "/shipping" });

export default async function ShippingPage() {
  const { checkout } = (await getServerHome()).content;
  const charge = (method: "prepaid" | "cod") => {
    const shipping = getQuote(1, method, checkout).shipping;
    return shipping === 0 ? "free shipping" : `${formatPrice(shipping)} shipping`;
  };
  return <InfoPage title="Shipping and returns">
    <h2>Delivery time</h2>
    <p>We deliver across India. Your order arrives in {DELIVERY_TIME}. We send the tracking ID on WhatsApp once it is dispatched.</p>
    <h2>Shipping charges</h2>
    <ul>
      {checkout.prepaidEnabled ? <li>Prepaid: {charge("prepaid")}</li> : null}
      {checkout.codEnabled ? <li>Cash on delivery: {charge("cod")}, on eligible pincodes</li> : null}
      {checkout.freeShippingOver > 0 ? <li>Free shipping on every order from {formatPrice(checkout.freeShippingOver)}</li> : null}
    </ul>
    <h2>Size exchange</h2>
    <p>If the size is not right, message us within 7 days of delivery. The item needs to be unworn and unwashed, with its tags and packaging.</p>
    <h2>Need help?</h2>
    <p>Message us on WhatsApp with your order ID, or email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</p>
  </InfoPage>;
}
