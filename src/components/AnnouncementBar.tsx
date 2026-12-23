"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { getHomeContent } from "@/lib/contentService";
import { DEFAULT_ANNOUNCEMENTS } from "@/lib/site";

export default function AnnouncementBar() {
  const still = useReducedMotion();
  const [messages, setMessages] = useState(DEFAULT_ANNOUNCEMENTS);
  useEffect(() => { void getHomeContent().then((content) => setMessages(content.announcements)).catch(() => {}); }, []);

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1001,
        width: "100%",
        height: "34px",
        overflow: "hidden",
        background: "#d12b2b",
        color: "#ffffff",
        display: "flex",
        alignItems: "center",
        borderBottom: "1px solid rgba(255,255,255,0.14)",
        fontFamily: '"Outfit", sans-serif',
      }}
    >
      <motion.div
        animate={still ? undefined : { x: ["0%", "-50%"] }}
        transition={{
          repeat: Infinity,
          duration: 24,
          ease: "linear",
        }}
        style={{
          display: "flex",
          alignItems: "center",
          whiteSpace: "nowrap",
          minWidth: "200%",
        }}
      >
        {Array.from({ length: 8 }).flatMap((_, groupIndex) =>
          messages.map((message, messageIndex) => (
            <span
              key={`${groupIndex}-${messageIndex}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "22px",
                paddingRight: "38px",
                fontSize: "11px",
                fontWeight: 900,
                letterSpacing: "1.4px",
                textTransform: "uppercase",
              }}
            >
              {message}

              <span
                aria-hidden="true"
                style={{
                  fontSize: "12px",
                  opacity: 0.7,
                }}
              >
                ✦
              </span>
            </span>
          ))
        )}
      </motion.div>
    </div>
  );
}