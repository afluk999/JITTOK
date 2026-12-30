"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

const KEY = "jittok-cookie-notice";
const CHANGED = "jittok-cookie-notice-closed";
let closed = false; // for browsers that do not allow saving

function subscribe(update: () => void) {
  window.addEventListener(CHANGED, update);
  return () => window.removeEventListener(CHANGED, update);
}

function isClosed() {
  try { return closed || localStorage.getItem(KEY) === "ok"; } catch { return closed; }
}

/*
 * The shop keeps only what it needs to work, so there is nothing to accept or
 * refuse. If analytics or advertising is ever added, it must wait for a real
 * yes or no here first.
 */
export default function CookieNotice() {
  const hidden = useSyncExternalStore(subscribe, isClosed, () => true);
  if (hidden) return null;

  function close() {
    closed = true;
    try { localStorage.setItem(KEY, "ok"); } catch { /* stays closed until the page reloads */ }
    window.dispatchEvent(new Event(CHANGED));
  }

  return <section className="jt jt-cookies" aria-label="Cookie notice">
    <p>We only save what the shop needs on your device, like your cart and saved items. No advertising or tracking cookies.</p>
    <div>
      <button type="button" className="jt-btn" onClick={close}>OK</button>
      <Link href="/cookies" className="jt-link">See what we save</Link>
    </div>
  </section>;
}
