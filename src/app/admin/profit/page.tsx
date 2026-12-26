"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { onAdminStateChanged } from "@/lib/adminAccess";
import { explainAdminError, getAdminSettings, updateAdminSettings } from "@/lib/adminSettings";
import { downloadCsv } from "@/lib/csv";
import { auth } from "@/lib/firebase";
import { formatPrice } from "@/lib/format";
import { getOrders, type Order } from "@/lib/orderService";
import { getProducts, getProductSellingPrice, type FirebaseProduct } from "@/lib/productService";
import { defaultCostSettings, getOrderCosts, getOrderProfit, isMissingProductCost, SALE_STATUSES, summariseProfit, type CostSettings } from "@/lib/profit";

function orderDate(order: Order) {
  return (order.createdAt as { toDate?: () => Date } | undefined)?.toDate?.() ?? null;
}
function monthOf(order: Order) {
  return orderDate(order)?.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7) ?? "";
}
function dayOf(order: Order) {
  return orderDate(order)?.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }) ?? "";
}
function productsIn(order: Order) {
  return order.items.map((item) => `${item.productName} ${item.size} x${item.quantity}`).join(", ");
}
function paymentName(order: Order) {
  return order.paymentMethod === "cod" ? "COD" : order.paymentMethod === "prepaid" ? "Prepaid" : "Not set";
}

export default function AdminProfitPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<FirebaseProduct[]>([]);
  const [costs, setCosts] = useState<CostSettings>(defaultCostSettings);
  const [paymentDetails, setPaymentDetails] = useState("");
  const [settingsReady, setSettingsReady] = useState(false);
  const [month, setMonth] = useState("");
  const [status, setStatus] = useState("Loading…");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [allOrders, allProducts] = await Promise.all([getOrders(), getProducts()]);
      setOrders(allOrders);
      setProducts(allProducts.filter((product) => product.status !== "archived"));
      const settings = await getAdminSettings();
      setCosts(settings.costs);
      setPaymentDetails(settings.paymentDetails);
      setSettingsReady(true);
      setStatus("");
    } catch (error) { setStatus(explainAdminError(error)); }
  }, []);

  useEffect(() => onAdminStateChanged(auth, (user) => { if (user) void load(); }), [load]);

  const months = useMemo(() => Array.from(new Set(orders.map(monthOf).filter(Boolean))).sort().reverse(), [orders]);
  const sales = useMemo(() => orders.filter((order) => SALE_STATUSES.includes(order.status) && (!month || monthOf(order) === month)), [orders, month]);
  const summary = useMemo(() => summariseProfit(sales, costs), [sales, costs]);

  async function save() {
    setSaving(true);
    try { await updateAdminSettings({ costs, paymentDetails }); setStatus("Saved."); }
    catch (error) { setStatus(explainAdminError(error)); }
    finally { setSaving(false); }
  }

  function exportSheet() {
    downloadCsv(`jittok-profit-${month || "all"}.csv`, [
      ["Date", "Order ID", "Name", "Address", "Pincode", "Number", "Product", "Payment", "Price", "Real price", "Shipping cost", "Payment charge", "Other cost", "Profit", "Status"],
      ...sales.map((order) => {
        const cost = getOrderCosts(order, costs);
        return [dayOf(order), order.orderReference, order.customerName, order.deliveryAddress, order.pincode, order.customerPhone, productsIn(order), paymentName(order),
          order.total, cost.product, cost.shipping, cost.payment, cost.other, getOrderProfit(order, costs), order.status];
      }),
    ]);
  }

  const setNumber = (key: "shippingCost" | "codCharge" | "prepaidPercent", value: string) => setCosts({ ...costs, [key]: Number(value) });
  const cards: Array<[string, string]> = [
    ["Orders", String(summary.orders)], ["Customers paid", formatPrice(summary.revenue)], ["Product cost", formatPrice(summary.product)],
    ["Shipping cost", formatPrice(summary.shipping)], ["Payment charges", formatPrice(summary.payment)], ["Other", formatPrice(summary.other)], ["Profit", formatPrice(summary.profit)],
  ];

  return <main className="admin-page">
    <h1>Profit</h1>
    <p>Counts orders you have confirmed. New, cancelled and returned orders are left out.</p>
    <p role="status">{status}</p>

    <div className="admin-toolbar">
      <label>Month <select value={month} onChange={(event) => setMonth(event.target.value)}><option value="">All</option>{months.map((item) => <option key={item}>{item}</option>)}</select></label>
      <button type="button" disabled={sales.length === 0} onClick={exportSheet}>Download Excel sheet</button>
    </div>
    <dl className="admin-stats">{cards.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {summary.missingCosts > 0 ? <p className="admin-warning">{summary.missingCosts} {summary.missingCosts === 1 ? "order has" : "orders have"} no real price yet, so the profit shown is too high. Add the costs below.</p> : null}

    <div className="admin-table-wrap"><table className="admin-table">
      <thead><tr>{["Name, address, number", "Product", "Payment", "Price", "Real price", "Profit"].map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{sales.length === 0 ? <tr><td colSpan={6}>No confirmed orders yet.</td></tr> : sales.map((order) => <tr key={order.id}>
        <td><strong>{order.customerName || order.orderReference}</strong><br />{order.deliveryAddress} {order.pincode}<br />{order.customerPhone}</td>
        <td>{productsIn(order)}</td><td>{paymentName(order)}</td><td>{formatPrice(order.total)}</td>
        <td>{isMissingProductCost(order, costs) ? "Add cost" : formatPrice(getOrderCosts(order, costs).product)}</td><td><strong>{formatPrice(getOrderProfit(order, costs))}</strong></td>
      </tr>)}</tbody>
    </table></div>

    <section className="admin-tool-panel">
      <h2>What each thing costs you</h2>
      <p>Only you can see this page. For one special order, change the costs on that order instead.</p>
      <fieldset disabled={!settingsReady || saving}>
        <div className="admin-field-grid">
          <label className="admin-field">Shipping you pay per order (₹)<input type="number" min={0} value={costs.shippingCost} onChange={(event) => setNumber("shippingCost", event.target.value)} /></label>
          <label className="admin-field">COD charge per order (₹)<input type="number" min={0} value={costs.codCharge} onChange={(event) => setNumber("codCharge", event.target.value)} /></label>
          <label className="admin-field">Payment fee on prepaid (%)<input type="number" min={0} max={100} step="0.1" value={costs.prepaidPercent} onChange={(event) => setNumber("prepaidPercent", event.target.value)} /></label>
        </div>
        <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th scope="col">Product</th><th scope="col">Price</th><th scope="col">Real price (₹)</th></tr></thead>
          <tbody>{products.map((product) => { const id = product.id ?? product.slug; return <tr key={id}>
            <td>{product.name}</td><td>{formatPrice(getProductSellingPrice(product))}</td>
            <td><input type="number" min={0} aria-label={`Real price of ${product.name}`} value={costs.unitCosts[id] ?? ""} onChange={(event) => setCosts({ ...costs, unitCosts: { ...costs.unitCosts, [id]: Number(event.target.value) } })} /></td>
          </tr>; })}</tbody>
        </table></div>
        <label className="admin-field">Payment details for the prepaid message (UPI ID or number)<textarea rows={3} value={paymentDetails} onChange={(event) => setPaymentDetails(event.target.value)} /></label>
        <div className="admin-toolbar"><button type="button" onClick={() => void save()}>{saving ? "Saving…" : "Save costs"}</button></div>
      </fieldset>
    </section>
  </main>;
}
