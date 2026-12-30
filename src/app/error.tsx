"use client";

import Link from "next/link";
import { useEffect } from "react";
import Footer from "@/components/Footer";

export default function PageError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <>
    <main className="jt jt-page"><div className="jt-wrap"><div className="jt-empty jt-empty--page">
      <h1 className="jt-heading">This page did not load</h1>
      <p>Check your connection and try again. Your cart is safe.</p>
      <button type="button" className="jt-btn" onClick={unstable_retry}>Try again</button>
      <p style={{ marginTop: 20, marginBottom: 0 }}><Link href="/">Go to the home page</Link></p>
    </div></div></main>
    <Footer />
  </>;
}
