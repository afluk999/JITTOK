import type { ReactNode } from "react";
import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa";
import ProductImage from "@/components/ProductImage";
import Reveal from "@/components/Reveal";
import type { HomeContent } from "@/lib/contentService";
import { whatsappLink } from "@/lib/whatsapp";

export default function SocialCards({ content }: { content: Pick<HomeContent, "instagramUrl" | "facebookUrl" | "whatsappNumber" | "socialImages"> }) {
  const cards: Array<{ name: string; text: string; href: string; image: string; icon: ReactNode }> = [
    { name: "Instagram", text: "See every drop first", href: content.instagramUrl, image: content.socialImages.instagram, icon: <FaInstagram aria-hidden="true" /> },
    { name: "Facebook", text: content.facebookUrl ? "Follow the page" : "Page coming soon", href: content.facebookUrl, image: content.socialImages.facebook, icon: <FaFacebookF aria-hidden="true" /> },
    { name: "WhatsApp", text: "Ask us anything", href: whatsappLink(content.whatsappNumber, "Hi JITTOK, I would like to know more about your products."), image: content.socialImages.whatsapp, icon: <FaWhatsapp aria-hidden="true" /> },
  ];

  return <section className="jt jt-section" aria-label="Follow JITTOK">
    <div className="jt-wrap jt-socials">
      {cards.map((card, index) => {
        const inside = <>
          <ProductImage src={card.image} alt="" sizes="(max-width: 760px) 100vw, 33vw" />
          <span className="jt-socials__icon">{card.icon}</span>
          <span className="jt-socials__text"><strong>{card.name}</strong><span>{card.text}</span></span>
        </>;
        return <Reveal key={card.name} delay={index * 0.1}>
          {card.href ? <a className="jt-socials__card" href={card.href} target="_blank" rel="noopener noreferrer">{inside}</a> : <div className="jt-socials__card">{inside}</div>}
        </Reveal>;
      })}
    </div>
  </section>;
}
