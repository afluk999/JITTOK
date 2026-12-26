"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import ResponsiveImage from "@/components/ResponsiveImage";
import { resolveHero, type HomePresentation } from "@/lib/homePresentation";
export default function HeroWall({ presentation, initialTime, preview = false }: { presentation: HomePresentation; initialTime: number; preview?: boolean }) {
  const [now, setNow] = useState(initialTime);
  useEffect(() => {
    if (preview) return;
    const interval = window.setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(interval);
  }, [preview]);
  const hero = resolveHero(presentation, now);
  return <section className="home-hero" aria-label="JITTOK collection">
    <ResponsiveImage desktop={hero.desktop} mobile={hero.mobile} alt="" priority />
    <div className="home-hero-copy">
      <h1>{hero.title || <Image src="/drop/jittokculture-white-centred.webp" alt="JITTOKCULTURE" width={1853} height={320} sizes="(max-width: 767px) 97vw, 77vw" loading="eager" />}</h1>
      {hero.button && <Link href={hero.href}>{hero.button}</Link>}
    </div>
  </section>;
}
