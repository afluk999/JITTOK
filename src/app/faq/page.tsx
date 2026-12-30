import Link from "next/link";
import type { ReactNode } from "react";
import InfoPage from "@/components/InfoPage";
import { getQuote } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";
import { getServerHome } from "@/lib/serverCatalog";
import { pageMetadata } from "@/lib/seo";
import { whatsappLink } from "@/lib/whatsapp";

export const revalidate = 60;
export const metadata = pageMetadata({ title: "Questions", description: "Answers about JITTOK delivery, payment, cash on delivery, sizes, exchanges and order tracking.", path: "/faq" });

// The answers use the settings from Admin, so they always match the checkout.
export default async function FaqPage() {
  const { checkout, deliveryTime, exchangeText, cancelText, refundText, sizeText, careText, whatsappNumber } = (await getServerHome()).content;
  const charge = (method: "prepaid" | "cod") => {
    const shipping = getQuote(1, method, checkout).shipping;
    return shipping === 0 ? "free" : formatPrice(shipping);
  };
  const ways = [checkout.prepaidEnabled && "by UPI or bank transfer before we send the order", checkout.codEnabled && "in cash to the courier, on eligible pincodes"].filter(Boolean).join(", or ");
  const costs = [checkout.prepaidEnabled && `Delivery on prepaid orders is ${charge("prepaid")}.`, checkout.codEnabled && `Delivery on cash on delivery orders is ${charge("cod")}.`,
    checkout.freeShippingOver > 0 && `Orders from ${formatPrice(checkout.freeShippingOver)} are delivered free.`].filter(Boolean).join(" ");
  const chat = <a href={whatsappLink(whatsappNumber, "Hi JITTOK, I have a question.")} target="_blank" rel="noopener noreferrer">WhatsApp</a>;

  const questions: [string, ReactNode][] = [
    ["How long does delivery take?", `We deliver across India. Your order arrives in ${deliveryTime}.`],
    ["How much is delivery?", costs],
    ["How can I pay?", `You can pay ${ways}. You do not pay on the website. We confirm every order with you on WhatsApp first.`],
    ["How do I track my order?", <>Open <Link href="/orders">Track order</Link> and type your order ID. We also send the tracking ID on WhatsApp once your order is dispatched.</>],
    ["Which size should I choose?", <>{sizeText} The <Link href="/size-guide">size guide</Link> has the measurements.</>],
    ["What if the size is wrong?", exchangeText],
    ...(cancelText ? [["Can I cancel my order?", cancelText] as [string, ReactNode]] : []),
    ...(refundText ? [["Do you give refunds?", refundText] as [string, ReactNode]] : []),
    ["How do I wash it?", careText],
    ["I have another question", <>Message us on {chat}, or use the <Link href="/contact">contact page</Link>.</>],
  ];

  return <InfoPage title="Questions">
    <div className="jt-faq">{questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
  </InfoPage>;
}
