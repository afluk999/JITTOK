import type { ReactNode } from "react";
import Footer from "@/components/Footer";

export default function InfoPage({ title, children }: { title: string; children: ReactNode }) {
  return <>
    <main className="jt jt-page"><div className="jt-wrap">
      <h1 className="jt-title">{title}</h1>
      <div className="jt-prose" style={{ marginTop: 34 }}>{children}</div>
    </div></main>
    <Footer />
  </>;
}
