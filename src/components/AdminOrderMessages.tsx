"use client";

import { useState } from "react";
import type { Order } from "@/lib/orderService";
import { emailLink, orderMessage, orderMessages, plainText, whatsappLink, type OrderMessageKey } from "@/lib/whatsapp";

const nextMessage: Partial<Record<Order["status"], OrderMessageKey>> = { new: "received", confirmed: "payment", processing: "payment", shipped: "dispatched", delivered: "delivered" };

// Ready-written replies. You read them, change them if you like, and press Send in WhatsApp.
export default function AdminOrderMessages({ order, paymentDetails }: { order: Order; paymentDetails: string }) {
  const [key, setKey] = useState<OrderMessageKey>(nextMessage[order.status] ?? "received");
  const [edited, setEdited] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const text = edited ?? orderMessage(key, order, paymentDetails);
  const subject = `${orderMessages.find((item) => item.key === key)?.subject} (${order.orderReference})`;
  const missingTracking = key === "dispatched" && !order.trackingNumber;

  return <section className="admin-tool-panel" style={{ margin: 0 }}>
    <h2>Message the customer</h2>
    <div className="admin-toolbar">
      {orderMessages.map((item) => <button key={item.key} type="button" aria-pressed={item.key === key}
        style={item.key === key ? undefined : { background: "#fff", color: "#111" }}
        onClick={() => { setKey(item.key); setEdited(null); setCopied(false); }}>{item.label}</button>)}
    </div>
    <label className="admin-field">Message<textarea rows={10} value={text} onChange={(event) => { setEdited(event.target.value); setCopied(false); }} /></label>
    {missingTracking ? <p>Add the tracking number above and save the order first, so it is in this message.</p> : null}
    <div className="admin-toolbar">
      {order.customerPhone ? <a className="admin-small-button" href={whatsappLink(order.customerPhone, text)} target="_blank" rel="noopener noreferrer">Open in WhatsApp</a> : <span>Add a phone number to send on WhatsApp.</span>}
      {order.customerEmail ? <a className="admin-small-button" href={emailLink(order.customerEmail, subject, plainText(text))}>Open in email</a> : null}
      {order.customerPhone ? <a className="admin-small-button" href={`sms:${order.customerPhone}?body=${encodeURIComponent(plainText(text))}`}>Open in SMS</a> : null}
      <button type="button" onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(true))}>{copied ? "Copied" : "Copy text"}</button>
    </div>
  </section>;
}
