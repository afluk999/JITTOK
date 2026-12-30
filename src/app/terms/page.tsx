import Link from "next/link";
import BusinessDetails from "@/components/BusinessDetails";
import InfoPage from "@/components/InfoPage";
import { getServerHome } from "@/lib/serverCatalog";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;
export const metadata = pageMetadata({ title: "Terms", description: "The terms for ordering from JITTOK.", path: "/terms" });

export default async function TermsPage() {
  const { supportEmail } = (await getServerHome()).content;
  return <InfoPage title="Terms">
    <h2>Orders</h2>
    <p>Placing an order on this website sends us a request. The order is accepted when we confirm it with you on WhatsApp. If a size or product is not available, we will tell you and you can choose another or cancel.</p>
    <h2>Prices and payment</h2>
    <p>Prices are in Indian rupees. The total, including shipping, is shown before you order. Pay before dispatch for prepaid orders, or pay the courier for cash on delivery, where your pincode allows it.</p>
    <h2>Delivery and exchanges</h2>
    <p>Delivery times, charges and size exchanges are on the <Link href="/shipping">shipping and returns page</Link>.</p>
    <h2>Colours and photos</h2>
    <p>We photograph products as accurately as we can. Colours can look a little different from one screen to another.</p>
    <h2>Questions</h2>
    <p>Email <a href={`mailto:${supportEmail}`}>{supportEmail}</a> before you order.</p>
    <BusinessDetails />
  </InfoPage>;
}
