"use client";

import Image from "next/image";
import { Mail } from "lucide-react";
import { FaInstagram, FaWhatsapp } from "react-icons/fa";
import { useShopInfo } from "@/context/ShopInfoContext";
import { SUPPORT_EMAIL } from "@/lib/site";
import { emailLink, whatsappLink } from "@/lib/whatsapp";

// The name in the address is the account people land on.
function instagramHandle(url: string, fallback: string) {
  const name = url.split(/[?#]/)[0].split("/").filter(Boolean).pop();
  return name && !name.includes("instagram.com") ? `@${name}` : fallback;
}

function readablePhone(phone: string) {
  const digits = phone.replace(/\D/g, "").slice(-10);
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

// The JT photo as an event pass, with the ways to reach us as ticket stubs.
export default function CommunityPass() {
  const { instagramUrl, instagramUsername, whatsappNumber } = useShopInfo();
  const stubs = [
    { name: "Instagram", detail: instagramHandle(instagramUrl, instagramUsername), href: instagramUrl, Icon: FaInstagram },
    { name: "WhatsApp", detail: readablePhone(whatsappNumber), href: whatsappLink(whatsappNumber, "Hi JITTOK, I want to join the community."), Icon: FaWhatsapp },
    { name: "Email", detail: SUPPORT_EMAIL, href: emailLink(SUPPORT_EMAIL, "Joining the JITTOK community", "Hi JITTOK,\n\n"), Icon: Mail },
  ];

  return <section className="jt jt-pass" aria-labelledby="community">
    <div className="jt-pass__inner">
      <div className="jt-pass__card">
        <Image src="/drop/community-pass.jpg" width={1086} height={1448} sizes="(max-width: 899px) 78vw, 500px"
          alt="JT poster: a model in silver sunglasses and a black high collar. It says: Not every version of you needs to be carried into the next chapter." />
      </div>
      <div>
        <h2 id="community">Join our community</h2>
        <p>Pick your way in. We are on all three.</p>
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
