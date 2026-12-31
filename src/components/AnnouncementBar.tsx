"use client";

import { useShopInfo } from "@/context/ShopInfoContext";

export default function AnnouncementBar() {
  const { announcements: messages } = useShopInfo();

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1001,
        width: "100%",
        height: "calc(34 * var(--u))",
        overflow: "hidden",
        background: "#d12b2b",
        color: "#ffffff",
        display: "flex",
        alignItems: "center",
        borderBottom: "1px solid rgba(255,255,255,0.14)",
        fontFamily: '"Outfit", sans-serif',
      }}
    >
      <div className="jt-ticker">
        {Array.from({ length: 12 }).flatMap((_, groupIndex) =>
          messages.map((message, messageIndex) => (
            <span
              key={`${groupIndex}-${messageIndex}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "calc(22 * var(--u))",
                paddingRight: "calc(38 * var(--u))",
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
      </div>
    </div>
  );
}
