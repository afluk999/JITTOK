import { Mail } from "lucide-react";
import { FaInstagram, FaWhatsapp } from "react-icons/fa";
import type { HomeContent } from "@/lib/contentService";
import { SUPPORT_EMAIL } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";

export default function SocialButtons({ content }: { content: Pick<HomeContent, "instagramUrl" | "whatsappNumber"> }) {
  return <section className="jt jt-social" aria-label="Talk to JITTOK">
    <a href={content.instagramUrl} target="_blank" rel="noopener noreferrer"><FaInstagram size={21} aria-hidden="true" /> Instagram</a>
    <a href={whatsappLink(content.whatsappNumber, "Hi JITTOK, I would like to know more about your products.")} target="_blank" rel="noopener noreferrer"><FaWhatsapp size={21} aria-hidden="true" /> WhatsApp</a>
    <a href={`mailto:${SUPPORT_EMAIL}`}><Mail size={20} aria-hidden="true" /> Email</a>
  </section>;
}
