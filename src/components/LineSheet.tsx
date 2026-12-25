"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import ProductImage from "@/components/ProductImage";
import type { ShopLine } from "@/lib/contentService";
import type { FirebaseProduct } from "@/lib/productService";

const TIMING: KeyframeAnimationOptions = { duration: 560, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "both" };

// Where the panel's window and its poster sit when they match the card exactly.
function cardFrame(panel: HTMLElement, poster: HTMLElement, card: DOMRect) {
  const page = panel.getBoundingClientRect();
  const photo = poster.getBoundingClientRect();
  return {
    clip: `inset(${card.top - page.top}px ${page.right - card.right}px ${page.bottom - card.bottom}px ${card.left - page.left}px round 22px)`,
    transform: `translate(${card.left - photo.left}px, ${card.top - photo.top}px) scale(${card.width / photo.width})`,
  };
}

export default function LineSheet({ line, image, products, getOrigin, onClosed }: {
  line: ShopLine; image: string; products: FirebaseProduct[]; getOrigin: () => DOMRect | null; onClosed: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const poster = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const card = getOrigin();
    const view = dialog.current;
    view?.showModal();
    if (!view || !panel.current || !poster.current || !card || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = cardFrame(panel.current, poster.current, card);
    const running = [
      panel.current.animate([{ clipPath: from.clip }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], { ...TIMING, fill: "none" }),
      poster.current.animate([{ transform: from.transform }, { transform: "none" }], { ...TIMING, fill: "none" }),
    ];
    return () => { running.forEach((animation) => animation.cancel()); view.close(); };
  }, [getOrigin]);

  // The phone's Back button closes the sheet, like leaving an app.
  useEffect(() => {
    let closing = false;
    window.history.pushState({ ...window.history.state, jittokSheet: line.id }, "");
    async function fold() {
      if (closing) return;
      closing = true;
      const card = getOrigin();
      const view = dialog.current;
      if (view && panel.current && poster.current && card && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        view.dataset.closing = "true";
        const to = cardFrame(panel.current, poster.current, card);
        await Promise.all([
          panel.current.animate([{ clipPath: "inset(0px 0px 0px 0px round 0px)" }, { clipPath: to.clip }], TIMING).finished,
          poster.current.animate([{ transform: "none" }, { transform: to.transform }], TIMING).finished,
        ]).catch(() => {});
      }
      onClosed();
    }
    const back = () => void fold();
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [getOrigin, line.id, onClosed]);

  const close = () => window.history.back();

  return createPortal(<dialog ref={dialog} className="jt jt-app" aria-label={line.name} onCancel={(event) => { event.preventDefault(); close(); }}>
    <div ref={panel} className="jt-app__panel">
      <div ref={poster} className="jt-app__poster">{image ? <ProductImage src={image} alt="" sizes="(max-width: 860px) 100vw, 42vw" loading="eager" /> : <span className="jt-placeholder">Photo coming soon</span>}</div>
      <div className="jt-app__body">
        <h2 className="jt-title">{line.name}</h2>
        {line.tagline ? <p className="jt-lede">{line.tagline}</p> : null}
        {products.length > 0
          ? <div className="jt-app__grid">{products.map((product) => <ProductCard key={product.slug} product={product} />)}</div>
          : <p className="jt-lede">The first pieces are on their way.</p>}
        <Link href={products.length > 0 ? `/collections?line=${line.id}` : "/collections"} className="jt-btn jt-btn--line">{products.length > 0 ? "Open full page" : "Shop the collection"}</Link>
      </div>
      <button type="button" className="jt-icon-btn jt-app__close" aria-label={`Close ${line.name}`} onClick={close}><X size={22} /></button>
    </div>
  </dialog>, document.body);
}
