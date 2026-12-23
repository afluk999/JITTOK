import { pageMetadata } from "@/lib/seo";
import ContactPage from "./contact-client";

export const metadata = pageMetadata({
  title: "Contact Us",
  description: "Contact JITTOK on WhatsApp, Instagram, phone or email for help with orders, sizes and delivery.",
  path: "/contact",
});

export default function Page() {
  return <ContactPage />;
}
