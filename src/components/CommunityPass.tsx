"use client";

import Image from "next/image";
import { Mail } from "lucide-react";
import { FaInstagram, FaWhatsapp } from "react-icons/fa";
import { useShopInfo } from "@/context/ShopInfoContext";
import { defaultHomeContent } from "@/lib/contentService";
import { formatPhone } from "@/lib/format";
import { emailLink, whatsappLink } from "@/lib/whatsapp";

// The JT photo as an event pass, with the ways to reach us as ticket stubs.
export default function CommunityPass({ image, title, text }: { image: string; title: string; text: string }) {
  const { instagramUrl, instagramUsername, supportEmail, whatsappNumber } = useShopInfo();
  const stubs = [
    { name: "Instagram", detail: instagramUsername, href: instagramUrl, Icon: FaInstagram },
    { name: "WhatsApp", detail: formatPhone(whatsappNumber), href: whatsappLink(whatsappNumber, "Hi JITTOK, I want to join the community."), Icon: FaWhatsapp },
    { name: "Email", detail: supportEmail, href: emailLink(supportEmail, "Joining the JITTOK community", "Hi JITTOK,\n\n"), Icon: Mail },
  ];

  return <section className="jt jt-pass" aria-labelledby="community">
    <div className="jt-pass__inner">
      <div className="jt-pass__card">
        <Image src={image} width={1086} height={1448} sizes="(max-width: 899px) 78vw, 500px"
          alt={image === defaultHomeContent.communityImage ? "JT poster: a model in silver sunglasses and a black high collar. It says: Not every version of you needs to be carried into the next chapter." : ""} />
      </div>
      <div>
        <h2 id="community">{title}</h2>
        {text ? <p>{text}</p> : null}
        <ul>{stubs.map(({ name, detail, href, Icon }) => <li key={name}>
          <a href={href} {...(name === "Email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}>
            <span><strong>{name}</strong><small>{detail}</small></span>
            <span className="jt-pass__icon"><Icon size={24} aria-hidden="true" /></span>
          </a>
        </li>)}</ul>
      </div>
    </div>
  </section>;
}
