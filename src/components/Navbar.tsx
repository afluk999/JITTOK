"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Heart, Menu, Search, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";

const mainLinks = [
  { label: "Home", href: "/" },
  { label: "Collection", href: "/collections" },
  { label: "Store", href: "/Store" },
  { label: "About", href: "/about" },
];
const moreLinks = [
  { label: "Search", href: "/search" },
  { label: "Track order", href: "/orders" },
  { label: "Saved items", href: "/account" },
  { label: "Size guide", href: "/size-guide" },
  { label: "Shipping", href: "/shipping" },
  { label: "Contact", href: "/contact" },
];

// The bar opens once the loader has cleared, after a beat as a small logo pill.
const PILL_HOLD = 1000;

export default function Navbar({ ready }: { ready: boolean }) {
  const pathname = usePathname();
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();
  const [open, setOpen] = useState(true);
  const [unfolded, setUnfolded] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);

  useEffect(() => { drawer.current?.close(); }, [pathname]);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => setUnfolded(true), PILL_HOLD);
    return () => window.clearTimeout(timer);
  }, [ready]);

  // On the first screen of the home page the bar is see-through. It turns into the white box as soon as the next part reaches it.
  useEffect(() => {
    const check = () => setScrolled(window.scrollY > (document.querySelector<HTMLElement>(".home-hero")?.offsetHeight ?? 0) - 106);
    const frame = requestAnimationFrame(check);
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", check); window.removeEventListener("resize", check); };
  }, [pathname]);

  const isCurrent = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  const cartLabel = cartCount > 0 ? `Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}` : "Cart";

  return <>
    <div className="jt-nav" data-open={open} data-expanded={open && unfolded} data-clear={pathname === "/" && !scrolled}>
      <header className="jt-nav__bar">
        <button type="button" className="jt-nav__menu" aria-label="Open menu" onClick={() => drawer.current?.showModal()}><Menu size={22} strokeWidth={1.8} /></button>
        <Link href="/" className="jt-nav__logo jt-nav__logo--bar" aria-label="JITTOK home">
          {/* eslint-disable-next-line @next/next/no-img-element -- already small, and shared with the loader */}
          <img src="/jittok-logo.webp" alt="" />
        </Link>
        <nav className="jt-nav__links" aria-label="Main">
          {mainLinks.map((link) => <Link key={link.href} href={link.href} aria-current={isCurrent(link.href) ? "page" : undefined}>{link.label}</Link>)}
        </nav>
        <div className="jt-nav__tools">
          <Link href="/search" className="jt-nav__desk" aria-label="Search"><Search size={20} strokeWidth={1.8} /></Link>
          <Link href="/account" className="jt-nav__desk" aria-label={`Saved items, ${wishlistCount}`}><Heart size={20} strokeWidth={1.8} /></Link>
          <Link href="/cart" aria-label={cartLabel}>
            <ShoppingBag size={20} strokeWidth={1.8} />
            {cartCount > 0 ? <span className="jt-nav__count" aria-hidden="true">{cartCount}</span> : null}
          </Link>
          <button type="button" className="jt-nav__hide" aria-label="Hide navigation bar" onClick={() => setOpen(false)}><X size={14} strokeWidth={2} /></button>
        </div>
      </header>
    </div>
    {!open ? <button type="button" className="jt-nav__show" aria-label="Show navigation bar" onClick={() => setOpen(true)}><Menu size={18} strokeWidth={2} /></button> : null}

    <dialog ref={drawer} className="jt-drawer" aria-label="Menu" onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="jt-drawer__top">
        {/* eslint-disable-next-line @next/next/no-img-element -- already small, and shared with the loader */}
        <span className="jt-nav__logo"><img src="/jittok-logo.webp" alt="JITTOK" /></span>
        <button type="button" className="jt-icon-btn" aria-label="Close menu" onClick={() => drawer.current?.close()}><X size={22} strokeWidth={1.8} /></button>
      </div>
      <nav className="jt-drawer__main" aria-label="Shop">
        {mainLinks.map((link) => <Link key={link.href} href={link.href} onClick={() => drawer.current?.close()}>{link.label}</Link>)}
      </nav>
      <nav className="jt-drawer__more" aria-label="Help">
        {moreLinks.map((link) => <Link key={link.href} href={link.href} onClick={() => drawer.current?.close()}>{link.label}</Link>)}
      </nav>
    </dialog>
  </>;
}
