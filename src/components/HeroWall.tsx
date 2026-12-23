"use client";
import { useEffect, useState, type CSSProperties } from "react";
import ResponsiveImage from "@/components/ResponsiveImage";
import { resolveHero, type HomePresentation } from "@/lib/homePresentation";
const visuallyHidden: CSSProperties = {
  position: "absolute", width: "1px", height: "1px", margin: "-1px", padding: 0,
  overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap", border: 0,
};

export default function HeroWall({ presentation, initialTime, preview = false }: { presentation: HomePresentation; initialTime: number; preview?: boolean }) {
  const [now, setNow] = useState(initialTime);
  useEffect(() => {
    if (preview) return;
    const interval = window.setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(interval);
  }, [preview]);
  const hero = resolveHero(presentation, now);
  return <section className="home-hero" aria-label="JITTOK collection">
    <ResponsiveImage desktop={hero.desktop} mobile={hero.mobile} alt={hero.title || "JITTOK streetwear collection"} priority />
    <div className="home-hero-copy">
      {hero.title && <h1>{hero.title}</h1>}
    </div>
    {/* Google and screen readers still need a main heading when the banner has no title. */}
    {!hero.title && !preview && <h1 style={visuallyHidden}>JITTOK oversized T-shirts and streetwear</h1>}
  </section>;
}
