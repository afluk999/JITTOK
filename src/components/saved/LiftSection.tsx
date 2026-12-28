"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowRight } from "lucide-react";
import "./lift.css";
import LineSheet from "@/components/LineSheet";
import ProductImage from "@/components/ProductImage";
import Reveal from "@/components/Reveal";
import type { ShopLine } from "@/lib/contentService";
import { getLineProducts } from "@/lib/shopLines";
import { getProductImage, type FirebaseProduct } from "@/lib/productService";

const DOORS_MS = 950; // keep in step with the .jt-lift__door transition
const FLOOR_MS = 460;

/*
 * SAVED, not on the site now. To bring it back, in HomeSections.tsx change
 *   import CategoryCards from "@/components/CategoryCards";
 * to
 *   import CategoryCards from "@/components/saved/LiftSection";
 *
 * Streetwear, Essentials, Utility as the floors of a lift. Press a floor: the
 * doors close, the lift travels, and they open on that photo. The photo then
 * opens the category. Phones show the three photos as simple cards instead.
 */
export default function LiftSection({ lines, products }: { lines: ShopLine[]; products: FirebaseProduct[] }) {
  const [openId, setOpenId] = useState("");
  const [phase, setPhase] = useState<"waiting" | "open" | "closing" | "moving">("waiting");
  const [floor, setFloor] = useState(0);
  const [target, setTarget] = useState(0);
  const shaft = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  const open = lines.find((line) => line.id === openId);

  // The doors open the first time the lift is on screen.
  useEffect(() => {
    if (!shaft.current) return;
    const seen = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setPhase((now) => now === "waiting" ? "open" : now); seen.disconnect(); } }, { threshold: 0.45 });
    seen.observe(shaft.current);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (phase !== "closing" && phase !== "moving") return;
    const timer = setTimeout(() => {
      if (phase === "closing") setPhase("moving");
      else if (floor === target) setPhase("open");
      else setFloor(floor + Math.sign(target - floor));
    }, phase === "closing" ? DOORS_MS : FLOOR_MS);
    return () => clearTimeout(timer);
  }, [phase, floor, target]);

  function goTo(index: number) {
    if (index === target) return;
    setTarget(index);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setFloor(index); setPhase("open"); }
    else if (phase !== "moving") setPhase("closing");
  }

  function imageOf(line: ShopLine) {
    const first = getLineProducts(line, products)[0];
    return line.image || (first && getProductImage(first, "front")?.url) || "";
  }

  function openLine(event: MouseEvent, id: string) {
    // Ctrl, middle and shift clicks still open the normal page in a new tab.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    opener.current = event.currentTarget;
    setOpenId(id);
  }

  const getOrigin = useCallback(() => opener.current?.getBoundingClientRect() ?? null, []);
  const close = useCallback(() => setOpenId(""), []);
  const travel = phase === "moving" && floor !== target ? (target > floor ? "▲ " : "▼ ") : "";

  return <section className="jt jt-lift" data-phase={phase} aria-label="Shop by category">
    <div className="jt-lift__cards">
      {lines.filter(line => line.id !== "utility").map((line, index) => {
        const image = imageOf(line);
        return <Reveal key={line.id} delay={index * 0.08}>
          <Link href={`/collections?line=${line.id}`} aria-haspopup="dialog" onClick={(event) => openLine(event, line.id)}>
            {image ? <ProductImage src={image} alt="" sizes="50vw" /> : <span className="jt-placeholder">Photo coming soon</span>}
            <span className="jt-lift__shop">Shop {line.name}</span>
          </Link>
        </Reveal>;
      })}
    </div>
    <div className="jt-lift__frame">
      <div className="jt-lift__dial" aria-hidden="true">{travel}{floor + 1} {lines[floor]?.name}</div>
      <div className="jt-lift__shaft" ref={shaft}>
        {lines.map((line, index) => {
          const image = imageOf(line);
          return <Link key={line.id} href={`/collections?line=${line.id}`} className="jt-lift__scene" data-here={index === floor} tabIndex={phase === "open" && index === floor ? undefined : -1} aria-haspopup="dialog" onClick={(event) => openLine(event, line.id)}>
            {image ? <ProductImage src={image} alt="" sizes="(max-width: 760px) 92vw, 640px" /> : <span className="jt-placeholder">Photo coming soon</span>}
            <span className="jt-lift__shop">Shop {line.name}<ArrowRight aria-hidden="true" size={20} /></span>
          </Link>;
        })}
        <span className="jt-lift__door jt-lift__door--left" aria-hidden="true"><i /></span>
        <span className="jt-lift__door jt-lift__door--right" aria-hidden="true"><i /></span>
        <span className="jt-lift__light" aria-hidden="true" />
      </div>
    </div>
    <div className="jt-lift__panel" role="group" aria-label="Choose a floor">
      {lines.map((line, index) => <button key={line.id} type="button" aria-pressed={index === target} onClick={() => goTo(index)}><span aria-hidden="true">{index + 1}</span>{line.name}</button>)}
    </div>
    {open ? <LineSheet line={open} image={imageOf(open)} products={getLineProducts(open, products)} getOrigin={getOrigin} onClosed={close} /> : null}
  </section>;
}
