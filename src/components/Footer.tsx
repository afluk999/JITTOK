"use client";

import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { FaFacebook, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { useShopInfo } from "@/context/ShopInfoContext";
import { formatPhone } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";

export default function Footer() {
  const { brandStatement, facebookUrl, instagramUrl, instagramUsername, phoneNumber, supportEmail, whatsappNumber } = useShopInfo();
  const phone = phoneNumber || whatsappNumber;

  return <footer className="jt jt-footer">
    <div className="jt-wrap">
      <div className="jt-footer__grid">
        <div>
          <h2>JITTOK</h2>
          <p style={{ maxWidth: "36ch" }}>{brandStatement}</p>
        </div>
        <nav className="jt-footer__links" aria-label="Shop">
          <h2>Shop</h2>
          <Link href="/collections">All products</Link>
          <Link href="/Store">Store</Link>
          <Link href="/account">Saved items</Link>
          <Link href="/cart">Cart</Link>
          <Link href="/about">About</Link>
        </nav>
        <nav className="jt-footer__links" aria-label="Help">
          <h2>Help</h2>
          <Link href="/orders">Track order</Link>
          <Link href="/faq">Questions</Link>
          <Link href="/size-guide">Size guide</Link>
          <Link href="/shipping">Shipping and returns</Link>
          <Link href="/contact">Contact</Link>
        </nav>
        <div className="jt-footer__links">
          <h2>Stay close</h2>
          <a href={instagramUrl} target="_blank" rel="noopener noreferrer"><FaInstagram size={16} aria-hidden="true" />{instagramUsername}</a>
          {facebookUrl ? <a href={facebookUrl} target="_blank" rel="noopener noreferrer"><FaFacebook size={16} aria-hidden="true" />Facebook</a> : null}
          <a href={`mailto:${supportEmail}`}><Mail size={16} aria-hidden="true" />{supportEmail}</a>
          <a href={`tel:+${phone}`}><Phone size={16} aria-hidden="true" />{formatPhone(phone)}</a>
          <a className="jt-btn" style={{ color: "#fff" }} href={whatsappLink(whatsappNumber, "Hi JITTOK, please tell me about new drops and offers.")} target="_blank" rel="noopener noreferrer"><FaWhatsapp size={18} aria-hidden="true" />Get drops on WhatsApp</a>
        </div>
      </div>
      <Link href="/" className="jt-footer__mark" aria-label="JITTOK home">
        {/* eslint-disable-next-line @next/next/no-img-element -- already loaded by the navigation bar */}
        <img src="/jittok-logo.webp" alt="" loading="lazy" />
      </Link>
      <div className="jt-footer__end">
        <p>© {new Date().getFullYear()} JITTOK. All rights reserved.</p>
        <nav aria-label="Legal"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/cookies">Cookies</Link></nav>
      </div>
    </div>
  </footer>;
}
