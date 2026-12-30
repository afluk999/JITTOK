"use client";

import { useState } from "react";
import { useShopInfo } from "@/context/ShopInfoContext";
import type { Order } from "@/lib/orderService";
import { emailLink, orderMessage, orderMessages, plainText, whatsappLink, type OrderMessageKey } from "@/lib/whatsapp";

const nextMessage: Partial<Record<Order["status"], OrderMessageKey>> = { new: "received", confirmed: "payment", processing: "payment", shipped: "dispatched", delivered: "delivered" };

// Ready-written messages. The owner reads one, changes it if needed, and presses Send in WhatsApp.
export default function OrderMessages({ order, paymentDetails }: { order: Order; paymentDetails: string }) {
  const { deliveryTime } = useShopInfo();
  const [key, setKey] = useState<OrderMessageKey>(nextMessage[order.status] ?? "received");
  const [edited, setEdited] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const text = edited ?? orderMessage(key, order, paymentDetails, deliveryTime);
  const subject = `${orderMessages.find((item) => item.key === key)?.subject} (${order.orderReference})`;

  return <section aria-label="Message the customer" style={{ display: "grid", gap: 14 }}>
    <h3>Message the customer</h3>
    <div className="ad-filters" style={{ margin: 0 }}>{orderMessages.map((item) => <button key={item.key} type="button" aria-pressed={item.key === key}
      onClick={() => { setKey(item.key); setEdited(null); setCopied(false); }}>{item.label}</button>)}</div>
    <label className="ad-field">You can change this message before you send it
      <textarea rows={9} value={text} onChange={(event) => { setEdited(event.target.value); setCopied(false); }} /></label>
    {key === "dispatched" && !order.trackingNumber ? <p className="ad-muted">Save the tracking number above first, so it is in this message.</p> : null}
    <div className="ad-row">
      {order.customerPhone ? <a className="ad-btn" href={whatsappLink(order.customerPhone, text)} target="_blank" rel="noopener noreferrer">Open in WhatsApp</a> : <span className="ad-muted">Add a phone number to send on WhatsApp.</span>}
      {order.customerEmail ? <a className="ad-btn ad-btn--line" href={emailLink(order.customerEmail, subject, plainText(text))}>Open in email</a> : null}
      {order.customerPhone ? <a className="ad-btn ad-btn--line" href={`sms:${order.customerPhone}?body=${encodeURIComponent(plainText(text))}`}>Open in SMS</a> : null}
      <button type="button" className="ad-btn ad-btn--line" onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(true))}>{copied ? "Copied" : "Copy"}</button>
    </div>
  </section>;
}
