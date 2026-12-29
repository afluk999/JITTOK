"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa";
import ProductImage from "@/components/ProductImage";
import type { HomeContent } from "@/lib/contentService";
import { whatsappLink } from "@/lib/whatsapp";

const step = (order: number) => ({ "--step": order }) as CSSProperties;

/*
 * A chat with JITTOK beside a photo. The last three messages are the links.
 * On phones the photo is on top and the chat is below it.
 */
export default function SocialCall({ content }: { content: Pick<HomeContent, "instagramUrl" | "facebookUrl" | "whatsappNumber" | "socialImages"> }) {
  const section = useRef<HTMLElement>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!section.current) return;
    const seen = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setStarted(true); seen.disconnect(); } }, { threshold: 0.35 });
    seen.observe(section.current);
    return () => seen.disconnect();
  }, []);

  const photo = content.socialImages.whatsapp;
  const links = [
    { name: "Instagram", href: content.instagramUrl, icon: <FaInstagram aria-hidden="true" /> },
    { name: "Facebook", href: content.facebookUrl, icon: <FaFacebookF aria-hidden="true" /> },
    { name: "WhatsApp", href: whatsappLink(content.whatsappNumber, "Hi JITTOK, I would like to know more about your products."), icon: <FaWhatsapp aria-hidden="true" /> },
  ];

  return <section ref={section} className="jt jt-call" data-started={started} aria-label="Follow JITTOK">
    <ProductImage src={photo} alt="" width={1983} height={793} sizes="(max-width: 760px) 210vw, 100vw" className="jt-call__photo" />
    <div className="jt-call__chat">
      <p style={step(0)}>When is the next drop?</p>
      <p className="is-reply" style={step(2)}>You’ll see it here first.</p>
      <span className="jt-call__typing" aria-hidden="true"><i /><i /><i /></span>
      {links.map(({ name, href, icon }, index) => href
        ? <a key={name} href={href} target="_blank" rel="noopener noreferrer" style={step(4 + index * 0.45)}>{icon}{name}</a>
        : <span key={name} className="is-soon" style={step(4 + index * 0.45)}>{icon}{name}, coming soon</span>)}
    </div>
  </section>;
}
