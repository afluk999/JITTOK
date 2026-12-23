"use client";

import { useCallback, useEffect, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import Footer from "@/components/Footer";
import RecentOrders from "@/components/RecentOrders";
import { getOrderTracking, normaliseOrderReference, type OrderStatus, type OrderTracking } from "@/lib/orderService";
import { useHomeContent } from "@/lib/useHomeContent";
import { trackingQuestion, whatsappLink } from "@/lib/whatsapp";

const steps: Array<{ label: string; statuses: OrderStatus[] }> = [
  { label: "Order received", statuses: ["new", "confirmed", "processing", "shipped", "delivered"] },
  { label: "Confirmed", statuses: ["confirmed", "processing", "shipped", "delivered"] },
  { label: "Being packed", statuses: ["processing", "shipped", "delivered"] },
  { label: "Dispatched", statuses: ["shipped", "delivered"] },
  { label: "Delivered", statuses: ["delivered"] },
];

type Result = { reference: string; tracking: OrderTracking | null };

export default function TrackOrder({ initialReference }: { initialReference: string }) {
  const { whatsappNumber } = useHomeContent();
  const [reference, setReference] = useState(initialReference);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const track = useCallback(async (value: string) => {
    const clean = normaliseOrderReference(value);
    setResult(null);
    if (!clean) { setError("Check the order ID. It starts with JT- and is in your WhatsApp message."); return; }
    setError("");
    setBusy(true);
    // No update posted yet and a failed lookup both lead to the same help: ask on WhatsApp.
    const tracking = await getOrderTracking(clean).catch(() => null);
    setResult({ reference: clean, tracking });
    setBusy(false);
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- opens straight to the order when the link has an ID in it
  useEffect(() => { if (initialReference) void track(initialReference); }, [initialReference, track]);

  const tracking = result?.tracking;
  const stopped = tracking && ["cancelled", "returned"].includes(tracking.status);

  return <>
    <main className="jt jt-page"><div className="jt-wrap">
      <h1 className="jt-title">Track order</h1>
      <form className="jt-track" onSubmit={(event) => { event.preventDefault(); void track(reference); }}>
        <label className="jt-sr" htmlFor="order-id">Order ID</label>
        <input id="order-id" value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Order ID, for example JT-7K2MQ9XA" autoCapitalize="characters" autoComplete="off" />
        <button type="submit" className="jt-btn" disabled={busy}>{busy ? "Looking…" : "Track"}</button>
      </form>
      <div aria-live="polite">
        {error ? <p className="jt-error" style={{ marginTop: 14 }}>{error}</p> : null}
        {result ? <section className="jt-ticket" style={{ maxWidth: 640, marginTop: 34 }}>
          <p>Order ID</p>
          <p className="jt-ticket__ref">{result.reference}</p>
          {!tracking ? <p className="jt-lede">There is no update for this order yet. Ask us on WhatsApp and we will tell you where it is.</p>
            : stopped ? <p className="jt-lede">This order was {tracking.status}. Message us if that looks wrong.</p>
              : <ol className="jt-steps">{steps.map((step) => <li key={step.label} data-done={step.statuses.includes(tracking.status)}>{step.label}</li>)}</ol>}
          {tracking?.trackingNumber ? <p>{tracking.courier ? `${tracking.courier}, ` : ""}tracking ID <strong>{tracking.trackingNumber}</strong></p> : null}
          <div className="jt-ticket__actions">
            {tracking?.trackingUrl.startsWith("https://") ? <a className="jt-btn" href={tracking.trackingUrl} target="_blank" rel="noopener noreferrer">Track with the courier</a> : null}
            <a className="jt-btn jt-btn--line" href={whatsappLink(whatsappNumber, trackingQuestion(result.reference))} target="_blank" rel="noopener noreferrer"><FaWhatsapp size={18} aria-hidden="true" />Ask on WhatsApp</a>
          </div>
        </section> : null}
      </div>
      <RecentOrders />
    </div></main>
    <Footer />
  </>;
}
