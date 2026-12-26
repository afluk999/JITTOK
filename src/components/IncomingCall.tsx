"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useInView } from "framer-motion";
import { FaPhone } from "react-icons/fa";
import ProductImage from "@/components/ProductImage";

export type SocialLink = { name: string; href: string; icon: ReactNode };

const clock = (seconds: number) => [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, "0")).join(":");

/*
 * Phones only: JITTOK is calling. The call is answered by a tap, or by itself
 * after a moment so nobody misses the links, which then become the call buttons.
 */
export default function IncomingCall({ photo, links }: { photo: string; links: SocialLink[] }) {
  const section = useRef<HTMLElement>(null);
  const visible = useInView(section, { amount: 0.4 });
  const [call, setCall] = useState<"ringing" | "declined" | "answered">("ringing");
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!visible) return;
    if (call === "answered") {
      const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
      return () => clearInterval(timer);
    }
    const timer = setTimeout(() => setCall(call === "declined" ? "ringing" : "answered"), call === "declined" ? 1800 : 4000);
    return () => clearTimeout(timer);
  }, [visible, call]);

  const status = { ringing: "is calling you…", declined: "will call you again", answered: clock(seconds) }[call];

  return <section ref={section} className="jt jt-ring" data-call={call} aria-label="Follow JITTOK">
    <ProductImage src={photo} alt="" width={1402} height={1122} sizes="180vw" className="jt-ring__photo" />
    <p className="jt-ring__who"><strong className="jt-title">JITTOK</strong><span>{status}</span></p>
    <div className="jt-ring__buttons is-ringing" inert={call === "answered"}>
      <button type="button" className="is-decline" onClick={() => setCall("declined")}><i><FaPhone aria-hidden="true" /></i>Decline</button>
      <button type="button" className="is-answer" onClick={() => setCall("answered")}><i><FaPhone aria-hidden="true" /></i>Answer</button>
    </div>
    <div className="jt-ring__buttons is-links" inert={call !== "answered"}>
      {links.map(({ name, href, icon }) => href
        ? <a key={name} href={href} target="_blank" rel="noopener noreferrer"><i>{icon}</i>{name}</a>
        : <span key={name} aria-label={`${name}, coming soon`}><i>{icon}</i>Soon</span>)}
    </div>
  </section>;
}
