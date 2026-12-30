import Link from "next/link";
import Footer from "@/components/Footer";

export default function NotFound() {
  return <>
    <main className="jt jt-page"><div className="jt-wrap"><div className="jt-empty jt-empty--page">
      <h1 className="jt-heading">We can’t find this page</h1>
      <p>The link may be old, or the product may be gone.</p>
      <Link href="/collections" className="jt-btn">See all products</Link>
    </div></div></main>
    <Footer />
  </>;
}
