"use client";

import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { useRef, type CSSProperties } from "react";
import { useInView } from "framer-motion";

// Rough width of a word in Bebas Neue, in ems. Used to make the lines equally wide.
const width = (text: string) => [...text].reduce((total, letter) => total + (/[\sIil1.,'!]/.test(letter) ? 0.17 : /[MmWw]/.test(letter) ? 0.52 : 0.4), 0);

// Splits the title where the two lines come out closest in width.
function twoLines(title: string) {
  const words = title.split(/\s+/);
  let best = [words];
  let longest = Infinity;
  for (let cut = 1; cut < words.length; cut += 1) {
    const lines = [words.slice(0, cut), words.slice(cut)];
    const size = Math.max(...lines.map((line) => width(line.join(" "))));
    if (size < longest) { best = lines; longest = size; }
  }
  return best;
}

/*
 * The brand banner: clean white, with the campaign photo showing only through
 * the letters of the title. The photo drifts slowly while the banner is on screen.
 */
export default function CampaignBanner({ image, title, href }: { image: string; title: string; href: string }) {
  const ref = useRef<HTMLElement>(null);
  const near = useInView(ref, { once: true, margin: "600px" });
  const visible = useInView(ref);
  const text = title.trim() || "JITTOK CULTURE";
  const lines = twoLines(text);
  const photo = image && near ? getImageProps({ src: image, alt: "", width: 1920, height: 847 }).props.srcSet?.split(" ")[0] ?? image : "";
  const style = {
    "--word": Math.max(...text.split(/\s+/).map(width)),
    ...(photo ? { backgroundImage: `url("${photo}")` } : {}),
  } as CSSProperties;

  return <section ref={ref} className="jt jt-campaign" aria-label="JITTOK CULTURE">
    <Link href={href}>
      <strong className="jt-title jt-campaign__title" data-moving={visible} style={style} aria-label={text}>
        {lines.map((words, line) => <span key={line} style={{ "--line": width(words.join(" ")) } as CSSProperties}>
          {words.map((word, index) => <span key={index}>{word} </span>)}
        </span>)}
      </strong>
      <span className="jt-campaign__foot">
        <Image src="/drop/jittokculture-white.webp" alt="JITTOKCULTURE" width={1747} height={320} sizes="220px" />
        <span className="jt-btn">Shop the collection</span>
      </span>
    </Link>
  </section>;
}
