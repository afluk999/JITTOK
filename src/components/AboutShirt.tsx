"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

// The part of the shirt that each step looks at is set in storefront.css, by data-step.
const steps = [
  { title: "Start with one shirt", text: "This is the Camo Raglan. Scroll, and we will show you how we think about clothes on it." },
  { title: "Our name, kept small", text: "The JITTOK tag sits on the chest, about where a pocket would be. The people who know it will spot it." },
  { title: "The sleeves do the talking", text: "A raglan sleeve runs from the cuff right up to the collar, with no seam across the shoulder. That gives a pattern like camo room to show." },
  { title: "Or we say it loud", text: "On the Burgundy and Blue Raglan, Jittok Culture runs across the chest in script, inside a ring of stars." },
  { title: "Nothing on the back", text: "The back stays plain. Throw a jacket or a bag over it and you cover nothing." },
];
const sides = [
  { name: "front", src: "/drop/camo-raglan-front.webp" },
  { name: "loud", src: "/drop/burgundy-raglan-front.webp" },
  { name: "back", src: "/drop/camo-raglan-back.webp" },
];

/* One shirt stays on screen while the text scrolls past. Each text moves in on the part it is about. */
export default function AboutShirt() {
  const [step, setStep] = useState(0);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const items = [...(list.current?.children ?? [])];
    // On phones the text sits under the shirt, so the next part starts lower on the screen.
    const line = window.matchMedia("(max-width: 760px)").matches ? 78 : 62;
    const watcher = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) setStep(items.indexOf(entry.target));
    }, { rootMargin: `-${line}% 0px -${99 - line}% 0px` });
    items.forEach((item) => watcher.observe(item));
    return () => watcher.disconnect();
  }, []);

  return <section className="jt-about__shirt" data-step={step} aria-label="How we make a shirt">
    <div className="jt-about__stage" aria-hidden="true">
      <div>
        {sides.map(({ name, src }) => <Image key={name} className={`is-${name}`} src={src} alt="" width={1200} height={1600} sizes="(max-width: 760px) 600px, 1200px" />)}
      </div>
    </div>
    <ol ref={list}>
      {steps.map(({ title, text }, index) => <li key={title} data-here={index === step}>
        <div>
          <h2 className="jt-title jt-title--section">{title}</h2>
          <p>{text}</p>
        </div>
      </li>)}
    </ol>
  </section>;
}
