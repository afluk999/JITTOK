"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { paymentLabels } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";
import type { FirebaseProduct } from "@/lib/productService";
import { getOrderMessage, getRecentOrders, type RecentOrder } from "@/lib/recentOrders";
import { groupColours } from "@/lib/colours";
import { mixProducts } from "@/lib/shopLines";
import { useShopInfo } from "@/context/ShopInfoContext";
import { trackingQuestion, whatsappLink } from "@/lib/whatsapp";

export default function ThankYou({ reference, products }: { reference: string; products: FirebaseProduct[] }) {
  const { whatsappNumber } = useShopInfo();
  const [state, setState] = useState<{ order?: RecentOrder; message: string; saved: boolean } | null>(null);

  // The order lives in this browser's storage, so it can only be read here.
  useEffect(() => {
    const order = getRecentOrders().find((item) => item.reference === reference);
    const sent = getOrderMessage(reference);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser storage is not available while the server renders
    setState({ order, message: sent?.message ?? trackingQuestion(reference), saved: sent?.saved ?? true });
  }, [reference]);

  if (!state) return <main className="jt jt-page" aria-busy="true" />;
  const { order, message, saved } = state;

  if (!order) return <>
    <main className="jt jt-page"><div className="jt-wrap">
      <h1 className="jt-title">Find your order</h1>
      <p className="jt-lede">This order was placed on another phone or browser. Use your order ID to see where it is.</p>
      <Link href="/orders" className="jt-btn" style={{ marginTop: 26 }}>Track an order</Link>
    </div></main>
    <Footer />
  </>;

  const ordered = new Set(order.items.map((item) => item.slug));
  const related = mixProducts(groupColours(products).filter((colours) => !colours.some(({ slug }) => ordered.has(slug))).map(([first]) => first), 6);

  return <>
    <main className="jt jt-page"><div className="jt-wrap">
      <div className="jt-thanks">
        <section className="jt-thankcard" aria-label="Your order">
          <div className="jt-thankcard__top">
            <Image src="/drop/jittokculture-white-centred.webp" alt="JITTOKCULTURE" width={1853} height={320} sizes="300px" loading="eager" />
            {saved ? <svg className="jt-thankcard__check" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" pathLength="1" /><path d="M20 33l8.5 8.5L45 24" pathLength="1" /></svg> : null}
            <h1 className="jt-title">Thank you for your order!</h1>
            <div className="jt-thankcard__message">
              <p>Hey {order.name.split(/\s+/)[0]},</p>
              <p>Thank you for choosing JITTOK CULTURE. {saved
                ? "Your order is with us. Send it on WhatsApp now and we will check your size and confirm it there."
                : "One more step: your order has not reached us yet. Send it on WhatsApp and we will take it from there."}</p>
            </div>
          </div>
          <div className="jt-thankcard__details">
            <dl className="jt-rows">
              <div><dt>Order ID</dt><dd>{order.reference}</dd></div>
              {order.items.map((item) => <div key={`${item.slug}-${item.size}`}><dt>{item.productName}, {item.size} × {item.quantity}</dt><dd>{formatPrice(item.lineTotal)}</dd></div>)}
              <div><dt>Payment</dt><dd>{paymentLabels[order.paymentMethod]}</dd></div>
              <div><dt>Status</dt><dd><span className="jt-status" data-saved={saved}>{saved ? "Received, waiting for confirmation" : "Not sent yet"}</span></dd></div>
              <div className="is-total"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
            </dl>
            <div className="jt-thankcard__actions">
              <a className="jt-btn jt-btn--big" href={whatsappLink(whatsappNumber, message)} target="_blank" rel="noopener noreferrer">
                <FaWhatsapp size={21} aria-hidden="true" /> Confirm on WhatsApp
              </a>
              <Link href={`/orders?ref=${order.reference}`} className="jt-link">Track this order</Link>
            </div>
          </div>
        </section>
        <ol className="jt-steps">
          <li data-done={saved}>Order placed</li>
          <li>We check your size and confirm on WhatsApp</li>
          <li>{order.paymentMethod === "cod" ? `Keep ${formatPrice(order.total)} ready for the delivery` : "You pay by UPI or bank transfer"}</li>
          <li>We dispatch it and send your tracking ID</li>
        </ol>
      </div>
      {related.length > 0 ? <section className="jt-more" aria-labelledby="related">
        <div className="jt-head"><h2 id="related" className="jt-title jt-title--section">More for you</h2><Link href="/collections" className="jt-link">View all</Link></div>
        <div className="jt-grid jt-grid--six jt-grid--rail">{related.map((product) => <ProductCard key={product.slug} product={product} />)}</div>
      </section> : null}
    </div></main>
    <Footer />
  </>;
}
