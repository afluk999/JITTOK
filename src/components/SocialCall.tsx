"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa";
import ProductImage from "@/components/ProductImage";
import { defaultSocialImages, type HomeContent } from "@/lib/contentService";
import { whatsappLink } from "@/lib/whatsapp";

const step = (order: number) => ({ "--step": order }) as CSSProperties;

/*
 * The phone call: a photo of someone on the phone, with the other end of the
 * call arriving as chat messages. The last three messages are the links.
 * Phones get a contact card instead, with the same links.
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

  const handle = content.instagramUrl.split("?")[0].split("/").filter(Boolean).slice(2)[0];
  const photo = content.socialImages.whatsapp;
  const links: Array<{ name: string; href: string; detail: string; action: string; icon: ReactNode }> = [
    { name: "Instagram", href: content.instagramUrl, detail: handle ? `@${handle}` : "New shirts first", action: "Follow", icon: <FaInstagram aria-hidden="true" /> },
    { name: "Facebook", href: content.facebookUrl, detail: "Our page", action: "Follow", icon: <FaFacebookF aria-hidden="true" /> },
    { name: "WhatsApp", href: whatsappLink(content.whatsappNumber, "Hi JITTOK, I would like to know more about your products."), detail: "Chat with us", action: "Chat", icon: <FaWhatsapp aria-hidden="true" /> },
  ];

  const [instagram, facebook, whatsapp] = links;

  return <>
  <section ref={section} className="jt jt-call" data-started={started} aria-label="Follow JITTOK">
    <ProductImage src={photo} alt="" width={1402} height={1122} sizes="100vw" className="jt-call__photo" />
    <div className="jt-call__chat">
      <p style={step(0)}>When is the next drop?</p>
      <p className="is-reply" style={step(2)}>You’ll see it here first.</p>
      <span className="jt-call__typing" aria-hidden="true"><i /><i /><i /></span>
      {links.map(({ name, href, icon }, index) => href
        ? <a key={name} href={href} target="_blank" rel="noopener noreferrer" style={step(4 + index * 0.45)}>{icon}{name}</a>
        : <span key={name} className="is-soon" style={step(4 + index * 0.45)}>{icon}{name}, coming soon</span>)}
    </div>
  </section>

  <section className="jt jt-contact" aria-label="Follow JITTOK">
    <p className="jt-title jt-contact__name">JITTOK</p>
    {/* The cut-out belongs to the standard photo. A photo uploaded in admin is shown whole. */}
    {photo === defaultSocialImages.whatsapp
      ? <Image src="/drop/phone-call-cutout.webp" alt="" width={992} height={571} sizes="133vw" className="jt-contact__photo" />
      : <ProductImage src={photo} alt="" width={1402} height={1122} sizes="100vw" className="jt-contact__photo is-whole" />}
    <div className="jt-contact__card">
      {[instagram, whatsapp, facebook].map(({ name, href, detail, action, icon }) => href
        ? <a key={name} className="jt-contact__row" href={href} target="_blank" rel="noopener noreferrer">{icon}<span>{name}<small>{detail}</small></span><b>{action}</b></a>
        : <div key={name} className="jt-contact__row">{icon}<span>{name}<small>Coming soon</small></span><b>Soon</b></div>)}
    </div>
  </section>
  </>;
}
