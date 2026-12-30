"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { signOut } from "firebase/auth";
import { CreditCard, ExternalLink, House, IndianRupee, Image as ImageIcon, LogOut, Menu, Phone, Receipt, ShieldCheck, Shirt, Tags, Type } from "lucide-react";
import { mayLeave } from "@/components/admin/ui";
import { auth } from "@/lib/firebase";

const groups = [
  { name: "", links: [
    { label: "Overview", href: "/admin/dashboard", icon: House },
    { label: "Orders", href: "/admin/orders", icon: Receipt },
    { label: "Products", href: "/admin/products", icon: Shirt },
    { label: "Profit", href: "/admin/profit", icon: IndianRupee },
  ] },
  { name: "Website", links: [
    { label: "Home page", href: "/admin/homepage", icon: ImageIcon },
    { label: "Contact and social", href: "/admin/contact", icon: Phone },
    { label: "Texts", href: "/admin/texts", icon: Type },
    { label: "Collections", href: "/admin/categories", icon: Tags },
  ] },
  { name: "Shop settings", links: [
    { label: "Payment and delivery", href: "/admin/payment", icon: CreditCard },
    { label: "Setup check", href: "/admin/setup", icon: ShieldCheck },
  ] },
];
const tabs = [groups[0].links[0], groups[0].links[1], groups[0].links[2], groups[1].links[0]];

export default function AdminMenu() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const current = (href: string) => pathname === href || pathname.startsWith(`${href}/`) ? "page" as const : undefined;
  const go = (event: { preventDefault: () => void }) => { if (mayLeave()) setOpen(false); else event.preventDefault(); };

  return <>
    <nav className="ad-menu" data-open={open} aria-label="Admin">
      {/* eslint-disable-next-line @next/next/no-img-element -- small, and already loaded by the shop */}
      <Link href="/admin/dashboard" className="ad-menu__logo" onClick={go}><img src="/jittok-logo.webp" alt="JITTOK admin" /></Link>
      {groups.map((group) => <div key={group.name}>
        {group.name ? <p className="ad-menu__group">{group.name}</p> : null}
        {group.links.map(({ label, href, icon: Icon }) => <Link key={href} href={href} aria-current={current(href)} onClick={go}><Icon size={18} strokeWidth={1.7} />{label}</Link>)}
      </div>)}
      <div className="ad-menu__end">
        <a href="/" target="_blank" rel="noopener"><ExternalLink size={18} strokeWidth={1.7} />Open website</a>
        <button type="button" onClick={() => { if (mayLeave()) void signOut(auth).then(() => router.replace("/admin")); }}><LogOut size={18} strokeWidth={1.7} />Sign out</button>
      </div>
    </nav>
    <nav className="ad-tabs" aria-label="Main admin pages">
      {tabs.map(({ label, href, icon: Icon }) => <Link key={href} href={href} aria-current={open ? undefined : current(href)} onClick={go}><Icon size={21} strokeWidth={1.7} />{label}</Link>)}
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}><Menu size={21} strokeWidth={1.7} />More</button>
    </nav>
  </>;
}
