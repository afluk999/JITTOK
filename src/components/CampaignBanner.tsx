"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import ResponsiveImage from "@/components/ResponsiveImage";

// The big brand photo. It slowly settles into place as the page scrolls past.
export default function CampaignBanner({ image, title, href }: { image: string; title: string; href: string }) {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.1, 1]);
  const y = useTransform(scrollYProgress, [0, 1], ["3%", "0%"]);

  return <section ref={ref} className="jt jt-campaign" aria-label="JITTOK CULTURE">
    <Link href={href}>
      <motion.div className="jt-campaign__photo" style={still ? undefined : { scale, y }}>
        {image ? <ResponsiveImage desktop={image} alt="" /> : <span className="jt-placeholder">Campaign photo coming soon</span>}
      </motion.div>
      <span className="jt-campaign__text">
        <Image src="/drop/jittokculture-white.webp" alt="JITTOKCULTURE" width={1747} height={320} sizes="260px" />
        {title ? <strong className="jt-title">{title}</strong> : null}
        <span className="jt-btn">Shop the collection</span>
      </span>
    </Link>
  </section>;
}
