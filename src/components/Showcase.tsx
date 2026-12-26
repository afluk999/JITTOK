"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, Pause, Play, X } from "lucide-react";
import MovingRow from "@/components/MovingRow";
import Price from "@/components/Price";
import ProductImage from "@/components/ProductImage";
import type { ClothesRail } from "@/lib/clothesRail";
import { getProductImage, isProductSoldOut, type FirebaseProduct } from "@/lib/productService";

const TURN_EVERY = 2600; // the rail turns the next shirt by itself this often

/*
 * New drop: shirts on a clothes rail. Pointing at one turns it to the front and
 * the others make room. Choosing it brings it forward on its own, where it can
 * be dragged round to see the back.
 */
export default function Showcase({ products }: { products: FirebaseProduct[] }) {
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(-1);
  const [status, setStatus] = useState<"loading" | "ready" | "plain">("loading");
  const [compact, setCompact] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const rail = useRef<ClothesRail | null>(null);
  const busy = useRef(false);
  const seen = useRef(false);
  const press = useRef<{ x: number; spin: number; moved: boolean; onOpen: boolean; was: number } | null>(null);

  const shown = products.filter((product) => !isProductSoldOut(product) && getProductImage(product, "front")).slice(0, 10);
  // A short drop hangs twice on a wide rail, so the rail looks full.
  const twice = !compact && shown.length <= 5;
  const pieces = twice ? [...shown, ...shown] : shown.slice(0, compact ? 6 : 10);
  const signature = pieces.map((product) => product.slug).join();

  useEffect(() => {
    const small = window.matchMedia("(max-width: 760px)");
    const update = () => setCompact(small.matches);
    update();
    small.addEventListener("change", update);
    return () => small.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const box = stage.current, surface = canvas.current;
    if (!box || !surface || !pieces.length) return;
    let current: ClothesRail | null = null;
    let cancelled = false;
    let ready = false;
    const size = new ResizeObserver(() => current?.resize(box.clientWidth, box.clientHeight));
    const near = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      try {
        const { ClothesRail } = await import("@/lib/clothesRail");
        if (cancelled) return;
        current = new ClothesRail(surface, pieces.map((product) => {
          const front = getProductImage(product, "front")!.url;
          return { key: product.slug, front, back: getProductImage(product, "back")?.url || front };
        }), still);
      } catch { setStatus("plain"); return; }
      const made = current;
      made.load().then(() => {
        if (cancelled) return;
        made.resize(box.clientWidth, box.clientHeight);
        made.start();
        size.observe(box);
        ready = true;
        rail.current = made;
        made.show(seen.current);
        setStatus("ready");
      }).catch(() => { if (!cancelled) setStatus("plain"); });
    }, { rootMargin: "700px 0px" });
    const inView = new IntersectionObserver(([entry]) => {
      seen.current = entry.isIntersecting;
      if (ready) current?.show(entry.isIntersecting);
    }, { threshold: 0.25 });
    near.observe(box);
    inView.observe(box);
    return () => {
      cancelled = true;
      near.disconnect(); inView.disconnect(); size.disconnect();
      current?.destroy();
      rail.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rebuilt only when the shirts on the rail change
  }, [signature]);

  useEffect(() => { rail.current?.set({ active, open }); }, [active, open, status]);

  // Turn the shirts one after the other while nobody is using the rail.
  useEffect(() => {
    if (status !== "ready" || paused || open >= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (!busy.current && seen.current && !document.hidden) setActive((index) => (index + 1) % pieces.length);
    }, TURN_EVERY);
    return () => window.clearInterval(timer);
  }, [status, paused, open, pieces.length]);

  const count = pieces.length;
  const close = () => setOpen(-1);
  const go = (by: number) => {
    const next = (open + by + count) % count;
    setOpen(next); setActive(next);
  };

  useEffect(() => {
    if (open < 0) return;
    const onKey = (event: KeyboardEvent) => {
      if (document.querySelector("dialog[open]") || !seen.current) return;
      if (event.key === "Escape") { setOpen(-1); return; }
      const by = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
      if (by) { const next = (open + by + count) % count; setOpen(next); setActive(next); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, count]);

  if (shown.length === 0) return null;

  const point = (event: PointerEvent) => {
    const box = stage.current!.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const onMove = (event: PointerEvent) => {
    const made = rail.current;
    if (!made) return;
    busy.current = true;
    const { x, y } = point(event), held = press.current;
    if (held && Math.abs(event.clientX - held.x) > 6) held.moved = true;
    if (open >= 0) {
      if (held?.onOpen) { made.spin = held.spin + (event.clientX - held.x) * 0.011; made.wake(); }
      stage.current!.style.cursor = made.isOnOpen(x, y) ? "grab" : "default";
      return;
    }
    if (event.pointerType === "mouse" || held) {
      const index = made.pick(x);
      if (index >= 0) setActive(index);
      stage.current!.style.cursor = index >= 0 ? "pointer" : "default";
    }
  };
  const onDown = (event: PointerEvent) => {
    const made = rail.current;
    if (!made || event.button !== 0) return;
    busy.current = true;
    const { x, y } = point(event);
    press.current = { x: event.clientX, spin: made.spin, moved: false, onOpen: made.isOnOpen(x, y), was: active };
    if (open >= 0 && press.current.onOpen) event.currentTarget.setPointerCapture(event.pointerId);
    if (open < 0) { const index = made.pick(x); if (index >= 0) setActive(index); }
  };
  const onUp = (event: PointerEvent) => {
    const made = rail.current, held = press.current;
    press.current = null;
    if (event.pointerType !== "mouse") busy.current = false;
    if (!made || !held) return;
    if (open >= 0) {
      if (held.moved && held.onOpen) {
        // Come to rest on the front or the back, whichever is nearer.
        made.spin = Math.round(made.spin / Math.PI) * Math.PI; made.wake();
      } else if (!held.onOpen) close();
      return;
    }
    const index = made.pick(point(event).x);
    // With a finger the first tap turns a shirt round and the second opens it.
    if (!held.moved && index >= 0 && (event.pointerType === "mouse" || index === held.was)) { setActive(index); setOpen(index); }
  };
  const onLeave = () => { busy.current = false; };

  const current = pieces[open >= 0 ? open : active];

  return <section className="jt jt-showcase" aria-labelledby="showcase">
    <div className="jt-wrap jt-head">
      <h2 id="showcase" className="jt-title jt-title--section">New drop</h2>
      <button type="button" className="jt-icon-btn" aria-label={paused ? "Play movement" : "Pause movement"} onClick={() => setPaused(!paused)}>
        {paused ? <Play size={17} /> : <Pause size={17} />}
      </button>
    </div>
    {status === "plain" ? <MovingRow label="New drop" paused={paused} loop>
      {shown.map((product) => <Link key={product.slug} href={`/product/${product.slug}`} className="jt-showcase__item">
        <ProductImage src={getProductImage(product, "front")!.url} alt="" sizes="(max-width: 760px) 74vw, 400px" />
        <span className="jt-showcase__info"><span className="jt-card__name">{product.name}</span><Price product={product} /></span>
      </Link>)}
    </MovingRow> : <div className="jt-rail" data-open={open >= 0} data-ready={status === "ready"}>
      <div ref={stage} className="jt-rail__stage" onPointerMove={onMove} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { press.current = null; busy.current = false; }} onPointerLeave={onLeave}>
        <span className="jt-rail__bar" aria-hidden="true" />
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      {/* The same shirts as links, for keyboards, screen readers and search engines. */}
      <ul className="jt-rail__links">
        {shown.map((product, index) => <li key={product.slug}><Link href={`/product/${product.slug}`} onFocus={() => { busy.current = true; if (open < 0) setActive(index); }} onBlur={() => { busy.current = false; }}>{product.name}</Link></li>)}
      </ul>
      {open >= 0 ? <>
        <button type="button" className="jt-icon-btn jt-rail__step jt-rail__step--back" aria-label="Previous shirt" onClick={() => go(-1)}><ArrowLeft size={18} /></button>
        <button type="button" className="jt-icon-btn jt-rail__step jt-rail__step--next" aria-label="Next shirt" onClick={() => go(1)}><ArrowRight size={18} /></button>
        <button type="button" className="jt-icon-btn jt-rail__close" aria-label="Back to the rail" onClick={close}><X size={18} /></button>
      </> : null}
      <div className="jt-rail__caption">
        {current ? <div key={current.slug} className="jt-rail__name"><span className="jt-card__name">{current.name}</span><Price product={current} /></div> : null}
        {open >= 0 && current ? <Link href={`/product/${current.slug}`} className="jt-btn">Shop this shirt</Link> : null}
      </div>
    </div>}
  </section>;
}
