"use client";

import { useEffect, useState } from "react";

const SHOWN_FOR_MS = 450; // counted from the start of the visit, not from when the code has loaded
const GIVE_UP_MS = 1500;
const EXIT_DURATION = 380;

/*
 * Covers the page only until its first photo is there. It never waits for the
 * photos further down.
 */
export default function SiteLoader({ onLeave }: { onLeave: () => void }) {
  const [state, setState] = useState<"shown" | "leaving" | "gone">("shown");

  useEffect(() => {
    const photo = document.querySelector<HTMLImageElement>('img[fetchpriority="high"]');
    let timer = 0;
    const leave = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { setState("leaving"); onLeave(); }, Math.max(0, SHOWN_FOR_MS - performance.now()));
    };
    if (!photo || photo.complete) leave();
    else {
      timer = window.setTimeout(leave, GIVE_UP_MS);
      photo.addEventListener("load", leave, { once: true });
      photo.addEventListener("error", leave, { once: true });
    }
    return () => {
      window.clearTimeout(timer);
      photo?.removeEventListener("load", leave);
      photo?.removeEventListener("error", leave);
    };
  }, [onLeave]);

  useEffect(() => {
    if (state !== "leaving") return;
    const timer = window.setTimeout(() => setState("gone"), EXIT_DURATION);
    return () => window.clearTimeout(timer);
  }, [state]);

  if (state === "gone") return null;
  const leaving = state === "leaving";

  return (
    <div
      className={`jittokLoader${
        leaving ? " isLeaving" : ""
      }`}
      role="status"
      aria-label="Loading JITTOK"
      aria-live="polite"
    >
      <div className="logoStage">
        <img
          src="/jittok-logo.webp"
          alt="JITTOK"
          className="loaderLogo"
          draggable={false}
        />

        <span
          className="logoShine"
          aria-hidden="true"
          style={{
            WebkitMaskImage: 'url("/jittok-logo.webp")',
            maskImage: 'url("/jittok-logo.webp")',
          }}
        />
      </div>

      <style jsx>{`
        .logoShine {
          background: linear-gradient(
            110deg,
            transparent 35%,
            rgba(255, 255, 255, 0.08) 43%,
            rgba(255, 255, 255, 0.94) 50%,
            rgba(255, 255, 255, 0.1) 57%,
            transparent 65%
          );
          background-size: 300% 200%;
          background-position: 180% 0;
          -webkit-mask-repeat: no-repeat;
          mask-repeat: no-repeat;
          -webkit-mask-position: center;
          mask-position: center;
          -webkit-mask-size: contain;
          mask-size: contain;
          mix-blend-mode: screen;
          animation: shineSweep 3.2s
            ease-in-out infinite;
          pointer-events: none;
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
        }

        .isLeaving .logoStage {
          opacity: 0;
          transform: scale(1.035);
          transition:
            transform ${EXIT_DURATION}ms
              cubic-bezier(0.22, 1, 0.36, 1),
            opacity ${EXIT_DURATION}ms ease;
        }

        @keyframes logoOpen {
          0% {
            opacity: 0;
            transform: scale(0.91);
          }

          68% {
            opacity: 1;
            transform: scale(1.025);
          }

          100% {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes logoDance {
          from {
            transform: translateY(0)
              rotate(-0.25deg);
          }

          to {
            transform: translateY(-4px)
              rotate(0.25deg);
          }
        }

        @keyframes shineSweep {
          0% {
            background-position: 180% 0;
            opacity: 0;
          }

          18% {
            opacity: 1;
          }

          74% {
            opacity: 1;
          }

          100% {
            background-position: -80% 0;
            opacity: 0;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .logoStage,
          .logoShine {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
