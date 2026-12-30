"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download } from "lucide-react";
import OrderMessages from "@/components/admin/OrderMessages";
import { Amount, errorText, Note, PageHead, Text, type Notice } from "@/components/admin/ui";
import { getAdminSettings, type AdminSettings } from "@/lib/adminSettings";
import { paymentLabels, type PaymentMethod } from "@/lib/checkout";
import { downloadCsv } from "@/lib/csv";
import { formatPrice } from "@/lib/format";
import { getOrderEmail, isEmailStatus } from "@/lib/orderEmail";
import { sendOrderEmail } from "@/lib/orderEmailRequest";
import { formatOrderDate, getOrders, orderStatuses, publishOrderTracking, updateOrder, type Order, type OrderStatus } from "@/lib/orderService";
import { defaultCostSettings, getOrderCosts, getOrderProfit, type OrderCosts } from "@/lib/profit";

const filters: Array<{ id: string; label: string; statuses: OrderStatus[] }> = [
  { id: "new", label: "New", statuses: ["new"] },
  { id: "pack", label: "To send", statuses: ["confirmed", "processing"] },
  { id: "shipped", label: "On the way", statuses: ["shipped"] },
  { id: "delivered", label: "Delivered", statuses: ["delivered"] },
  { id: "closed", label: "Cancelled or returned", statuses: ["cancelled", "returned"] },
  { id: "all", label: "All", statuses: orderStatuses.map(({ value }) => value) },
];
const nextStep: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  new: { status: "confirmed", label: "Confirm order" },
  confirmed: { status: "shipped", label: "Mark as sent" },
  processing: { status: "shipped", label: "Mark as sent" },
  shipped: { status: "delivered", label: "Mark as delivered" },
};
const costFields: Array<{ key: keyof OrderCosts; label: string }> = [
  { key: "product", label: "Shirts cost you (₹)" }, { key: "shipping", label: "Delivery you pay (₹)" },
  { key: "payment", label: "COD or payment fee (₹)" }, { key: "other", label: "Other cost (₹)" },
];
const aftercare: Array<{ value: NonNullable<Order["aftercare"]>; label: string }> = [
  { value: "none", label: "None" }, { value: "exchange-requested", label: "Exchange asked" }, { value: "exchange-completed", label: "Exchange done" },
  { value: "refund-requested", label: "Refund asked" }, { value: "refund-completed", label: "Refund paid" },
];

type Patch = Parameters<typeof updateOrder>[1];

function OrderCard({ order, settings, startOpen, onSaved }: { order: Order; settings: AdminSettings; startOpen: boolean; onSaved: (order: Order) => void }) {
  const [open, setOpen] = useState(startOpen);
  const [patch, setPatch] = useState<Patch>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const shown: Order = { ...order, ...patch };
  const costs = shown.costs ?? getOrderCosts(shown, settings.costs);
  const step = nextStep[order.status];
  const status = orderStatuses.find(({ value }) => value === order.status);
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const set = (change: Patch) => { setPatch((current) => ({ ...current, ...change })); setNotice(null); };
  const text = (key: "customerName" | "customerPhone" | "customerEmail" | "pincode" | "deliveryAddress" | "courier" | "trackingNumber" | "trackingUrl" | "fulfilment" | "internalNotes" | "aftercareNotes") => ({ value: shown[key] ?? "", onChange: (value: string) => set({ [key]: value }) });

  // Sends the email for the order's status and remembers that it went out.
  async function email(current: Order): Promise<{ order: Order; text: string; sent: boolean }> {
    try {
      const to = await sendOrderEmail(current);
      const emailsSent = { ...current.emailsSent, [current.status]: new Date().toISOString() };
      if (current.id) await updateOrder(current.id, { emailsSent }).catch((error) => console.error("EMAIL NOTE ERROR:", error));
      return { order: { ...current, emailsSent }, text: `Email sent to ${to}.`, sent: true };
    } catch (error) { return { order: current, text: `The email was not sent. ${errorText(error)}`, sent: false }; }
  }

  async function emailAgain() {
    setSaving(true);
    const result = await email(order);
    setNotice({ text: result.text, tone: result.sent ? "green" : "red" });
    onSaved(result.order);
    setSaving(false);
  }

  async function save(extra: Patch = {}) {
    if (!order.id) return;
    const changes = Object.fromEntries(Object.entries({ ...patch, ...extra }).map(([key, value]) => [key, typeof value === "string" ? value.trim() : value])) as Patch;
    if (changes.trackingUrl && !/^https:\/\/\S+$/.test(changes.trackingUrl)) { setNotice({ text: "The tracking link must start with https://", tone: "red" }); setOpen(true); return; }
    setSaving(true);
    try {
      await updateOrder(order.id, changes);
      const updated = { ...order, ...changes };
      setPatch({});
      const tracked = await publishOrderTracking(updated).then(() => true, () => false);
      // Only a new status sends an email, and each one goes out by itself once.
      const due = updated.status !== order.status && isEmailStatus(updated.status) && !updated.emailsSent?.[updated.status];
      const mailed = due && getOrderEmail(updated) ? await email(updated) : null;
      setNotice({
        text: ["Saved.", tracked ? "The customer's tracking page is updated." : "The customer's tracking page could not be updated. Open Setup check in the menu.",
          mailed ? mailed.text : due ? "This customer gave no email address, so send the WhatsApp message below." : ""].filter(Boolean).join(" "),
        tone: tracked && (!mailed || mailed.sent) ? "green" : "amber",
      });
      setOpen(true);
      onSaved(mailed?.order ?? updated);
    } catch (error) { setNotice({ text: errorText(error), tone: "red" }); }
    finally { setSaving(false); }
  }

  return <article className="ad-order" aria-label={`Order ${order.orderReference}`}>
    <button type="button" className="ad-order__top" aria-expanded={open} onClick={() => setOpen(!open)}>
      <span><strong>{order.customerName || order.orderReference}</strong><br /><span className="ad-muted">{order.customerName ? `${order.orderReference}, ` : ""}{formatOrderDate(order)}, {count} {count === 1 ? "piece" : "pieces"}</span></span>
      <span className="ad-tag" data-tone={status?.tone}>{status?.label ?? order.status}</span>
      <strong>{formatPrice(order.total)}{order.paymentMethod ? <span className="ad-muted" style={{ fontWeight: 400 }}> {order.paymentMethod === "cod" ? "COD" : "Prepaid"}</span> : null}</strong>
    </button>
    {open ? <div className="ad-order__more">
      <Note notice={notice} />
      <ul className="ad-order__items">{order.items.map((item, index) => <li key={index}><span>{item.productName}{item.variant && item.variant !== "Standard" ? `, ${item.variant}` : ""}<br /><span className="ad-muted">Size {item.size}, {item.quantity} {item.quantity === 1 ? "piece" : "pieces"}</span></span><span>{formatPrice(item.lineTotal)}</span></li>)}
        {order.discount ? <li><span>Discount</span><span>-{formatPrice(order.discount)}</span></li> : null}
        <li><span>Delivery</span><span>{order.shipping ? formatPrice(order.shipping) : "Free"}</span></li>
        <li><strong>Total</strong><strong>{formatPrice(order.total)}</strong></li></ul>
      <div className="ad-grid">
        <Text label="Courier" {...text("courier")} /><Text label="Tracking number" {...text("trackingNumber")} />
        <Text label="Tracking link" type="url" placeholder="https://" {...text("trackingUrl")} />
      </div>
      <div className="ad-row">
        {step ? <button type="button" className="ad-btn" disabled={saving} onClick={() => void save({ status: step.status })}>{step.label}</button> : null}
        <label className="ad-row" style={{ fontSize: 14 }}>Status<select className="ad-input" style={{ width: "auto" }} value={shown.status} onChange={(event) => set({ status: event.target.value as OrderStatus })}>
          {orderStatuses.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select></label>
        {Object.keys(patch).length > 0 ? <button type="button" className="ad-btn ad-btn--line" disabled={saving} onClick={() => void save()}>{saving ? "Saving" : "Save changes"}</button> : null}
      </div>
      {isEmailStatus(order.status) && getOrderEmail(order) ? <div className="ad-row">
        <span className="ad-muted">{status?.label} email: {order.emailsSent?.[order.status] ? `sent ${new Date(order.emailsSent[order.status] ?? "").toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : "not sent"}</span>
        <button type="button" className="ad-btn ad-btn--line ad-btn--small" disabled={saving || Object.keys(patch).length > 0} onClick={() => void emailAgain()}>{order.emailsSent?.[order.status] ? "Send it again" : "Send it now"}</button>
      </div> : null}
      <OrderMessages key={`${order.status}-${order.trackingNumber ?? ""}`} order={order} paymentDetails={settings.paymentDetails} />
      <details><summary>Customer and address</summary><div style={{ display: "grid", gap: 16 }}>
        <div className="ad-grid"><Text label="Name" {...text("customerName")} /><Text label="Phone" type="tel" {...text("customerPhone")} /><Text label="Email" type="email" {...text("customerEmail")} /><Text label="Pincode" {...text("pincode")} />
          <label className="ad-field">Payment<select value={shown.paymentMethod ?? ""} onChange={(event) => { if (event.target.value) set({ paymentMethod: event.target.value as PaymentMethod }); }}>
            <option value="" disabled>Not set</option><option value="prepaid">Prepaid</option><option value="cod">Cash on delivery</option></select></label></div>
        <Text label="Address" rows={3} {...text("deliveryAddress")} />
      </div></details>
      <details><summary>Exchange, refund and notes</summary><div style={{ display: "grid", gap: 16 }}>
        <div className="ad-grid"><label className="ad-field">Exchange or refund<select value={shown.aftercare ?? "none"} onChange={(event) => set({ aftercare: event.target.value as NonNullable<Order["aftercare"]> })}>
          {aftercare.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select><small>A note for you. It does not send money.</small></label>
          <Text label="Made or sent by" {...text("fulfilment")} placeholder="Own stock, Qikink, Printrove" /></div>
        <Text label="About the exchange or refund" rows={2} {...text("aftercareNotes")} /><Text label="Notes only you can see" rows={2} {...text("internalNotes")} />
      </div></details>
      <details><summary>Profit on this order: {formatPrice(getOrderProfit({ ...shown, costs }, settings.costs))}</summary>
        <div className="ad-grid">{costFields.map(({ key, label }) => <Amount key={key} label={label} value={costs[key] || undefined} onChange={(value) => set({ costs: { ...costs, [key]: value ?? 0 } })} />)}</div></details>
    </div> : null}
  </article>;
}

function exportOrders(orders: Order[]) {
  downloadCsv(`jittok-orders-${new Date().toISOString().slice(0, 10)}.csv`, [
    ["Order", "Status", "Date", "Name", "Phone", "Email", "Address", "Pincode", "Items", "Subtotal", "Discount", "Delivery", "Total", "Payment", "Courier", "Tracking number", "Tracking link", "Made by", "Exchange or refund", "Exchange notes", "Notes"],
    ...orders.map((order) => [order.orderReference, order.status, formatOrderDate(order), order.customerName, order.customerPhone, order.customerEmail, order.deliveryAddress, order.pincode,
      order.items.map((item) => `${item.productName} (${item.variant || "Standard"}, ${item.size}) x${item.quantity}`).join("; "), order.subtotal, order.discount ?? 0, order.shipping, order.total,
      order.paymentMethod ? paymentLabels[order.paymentMethod] : "", order.courier, order.trackingNumber, order.trackingUrl, order.fulfilment, order.aftercare ?? "none", order.aftercareNotes, order.internalNotes]),
  ]);
}

function Orders() {
  const query = useSearchParams();
  const wantedOrder = query.get("order") ?? "";
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [settings, setSettings] = useState<AdminSettings>({ costs: defaultCostSettings, paymentDetails: "" });
  const [problem, setProblem] = useState("");
  const [filter, setFilter] = useState(filters.find(({ id }) => id === query.get("show")) ?? filters[wantedOrder ? 5 : 0]);
  const [search, setSearch] = useState(wantedOrder);
  // An order that was just moved on stays in view, so its message can still be sent.
  const [kept, setKept] = useState<string[]>([]);

  const load = useCallback(() => getOrders().then((list) => { setOrders(list); setProblem(""); }, (error) => setProblem(errorText(error))), []);
  useEffect(() => {
    void load();
    // Costs and payment details are extras: orders still open without them.
    getAdminSettings().then(setSettings).catch(() => {});
  }, [load]);

  if (problem) return <><Note notice={{ text: problem, tone: "red" }} /><button type="button" className="ad-btn" onClick={() => void load()}>Try again</button></>;
  if (!orders) return <Note notice={{ text: "Loading" }} />;

  const wanted = search.trim().toLowerCase();
  const shown = orders.filter((order) => wanted
    ? [order.orderReference, order.customerName, order.customerPhone, order.pincode, ...order.items.map((item) => item.productName)].join(" ").toLowerCase().includes(wanted)
    : filter.statuses.includes(order.status) || kept.includes(order.id ?? ""));

  return <>
    <PageHead title="Orders" text="Confirming an order, marking it as sent or delivered emails the customer. You can also send the ready-written WhatsApp message.">
      <button type="button" className="ad-btn ad-btn--line" disabled={shown.length === 0} onClick={() => exportOrders(shown)}><Download size={16} />Excel list</button>
    </PageHead>
    <input className="ad-input" type="search" aria-label="Search orders" placeholder="Search by name, phone, order ID or shirt" value={search} onChange={(event) => setSearch(event.target.value)} style={{ marginBottom: 14 }} />
    {wanted ? null : <div className="ad-filters" role="group" aria-label="Show">{filters.map((item) => <button key={item.id} type="button" aria-pressed={item.id === filter.id} onClick={() => { setFilter(item); setKept([]); }}>
      {item.label} ({orders.filter((order) => item.statuses.includes(order.status)).length})</button>)}</div>}
    {shown.length === 0 ? <p className="ad-note">{wanted ? "No order matches your search." : orders.length === 0 ? "No orders yet. New orders from the website appear here." : "No orders in this group."}</p>
      : shown.map((order) => <OrderCard key={order.id} order={order} settings={settings} startOpen={order.orderReference === wantedOrder}
        onSaved={(updated) => { setKept((ids) => [...ids, updated.id ?? ""]); setOrders((list) => (list ?? []).map((item) => item.id === updated.id ? updated : item)); }} />)}
  </>;
}

export default function OrdersPage() {
  return <Suspense fallback={null}><Orders /></Suspense>;
}
