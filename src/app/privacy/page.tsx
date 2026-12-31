import Link from "next/link";
import InfoPage from "@/components/InfoPage";
import { getServerHome } from "@/lib/serverCatalog";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;
export const metadata = pageMetadata({ title: "Privacy", description: "What information JITTOK collects when you order, and how it is used.", path: "/privacy" });

export default async function PrivacyPage() {
  const { supportEmail } = (await getServerHome()).content;
  return <InfoPage title="Privacy">
    <h2>What we collect</h2>
    <p>When you order, we ask for your name, phone number, address, state and pincode, and your email if you choose to give it. We also keep a record of what you ordered.</p>
    <h2>How we use it</h2>
    <p>We use these details to confirm, deliver and support your order. We share your name, phone number and address with the courier or production partner who handles it. We do not sell your information.</p>
    <h2>On your device</h2>
    <p>Your cart, saved items and recent order IDs are kept in your own browser so you can come back to them. Clearing your browser data removes them. We do not use advertising or tracking cookies. The <Link href="/cookies">cookies page</Link> lists everything we keep.</p>
    <h2>Services we rely on</h2>
    <p>Orders are stored with Google Firebase. If you give your email, order updates are sent to it through Gmail. Conversations happen on WhatsApp, under WhatsApp’s own privacy policy.</p>
    <h2>Your choices</h2>
    <p>To see, correct or delete your information, email <a href={`mailto:${supportEmail}`}>{supportEmail}</a>.</p>
  </InfoPage>;
}
