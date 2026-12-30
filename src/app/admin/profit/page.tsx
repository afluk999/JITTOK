"use client";

import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { productLabel } from "@/components/admin/ProductPicker";
import { Amount, Card, errorText, Note, PageHead, SaveBar, useUnsaved, type Notice } from "@/components/admin/ui";
import { useProducts } from "@/components/admin/useProducts";
import { explainAdminError, getAdminSettings, updateAdminSettings } from "@/lib/adminSettings";
import { downloadCsv } from "@/lib/csv";
import { formatPrice } from "@/lib/format";
import { formatOrderDate, getOrderMonth, getOrders, type Order } from "@/lib/orderService";
import { getProductSellingPrice } from "@/lib/productService";
import { defaultCostSettings, getOrderCosts, getOrderProfit, isMissingProductCost, SALE_STATUSES, summariseProfit, type CostSettings } from "@/lib/profit";

const itemsOf = (order: Order) => order.items.map((item) => `${item.productName} ${item.size} x${item.quantity}`).join(", ");
const paymentOf = (order: Order) => order.paymentMethod === "cod" ? "COD" : order.paymentMethod === "prepaid" ? "Prepaid" : "Not set";
const monthName = (month: string) => new Date(`${month}-15T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

export default function ProfitPage() {
  const { products } = useProducts();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [saved, setSaved] = useState<CostSettings | null>(null);
  const [edited, setEdited] = useState<CostSettings | null>(null);
  const [month, setMonth] = useState("");
  const [problem, setProblem] = useState<Notice>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [saving, setSaving] = useState(false);
  useUnsaved(edited !== null);

  useEffect(() => {
    getOrders().then(setOrders, (error) => setProblem({ text: errorText(error), tone: "red" }));
    getAdminSettings().then((settings) => setSaved(settings.costs), (error) => setProblem({ text: explainAdminError(error), tone: "amber" }));
  }, []);

  const costs = edited ?? saved ?? defaultCostSettings;
  const months = useMemo(() => [...new Set((orders ?? []).map(getOrderMonth).filter(Boolean))].sort().reverse(), [orders]);
  const sales = (orders ?? []).filter((order) => SALE_STATUSES.includes(order.status) && (!month || getOrderMonth(order) === month));
  const summary = summariseProfit(sales, costs);
  const change = (patch: Partial<CostSettings>) => { setEdited({ ...costs, ...patch }); setNotice(null); };

  async function save() {
    setSaving(true);
    try { await updateAdminSettings({ costs }); setSaved(costs); setEdited(null); setNotice({ text: "Saved.", tone: "green" }); }
    catch (error) { setNotice({ text: explainAdminError(error), tone: "red" }); }
    finally { setSaving(false); }
  }

  function exportSheet() {
    downloadCsv(`jittok-profit-${month || "all"}.csv`, [
      ["Date", "Order", "Name", "Address", "Pincode", "Phone", "Products", "Payment", "Customer paid", "Shirts cost", "Delivery cost", "Payment fee", "Other cost", "Profit", "Status"],
      ...sales.map((order) => { const cost = getOrderCosts(order, costs); return [formatOrderDate(order), order.orderReference, order.customerName, order.deliveryAddress, order.pincode, order.customerPhone, itemsOf(order), paymentOf(order), order.total, cost.product, cost.shipping, cost.payment, cost.other, getOrderProfit(order, costs), order.status]; }),
    ]);
  }

  return <>
    <PageHead title="Profit" text="Counts the orders you have confirmed. New, cancelled and returned orders are left out.">
      <select className="ad-input" style={{ width: "auto" }} aria-label="Month" value={month} onChange={(event) => setMonth(event.target.value)}><option value="">All months</option>{months.map((item) => <option key={item} value={item}>{monthName(item)}</option>)}</select>
      <button type="button" className="ad-btn ad-btn--line" disabled={sales.length === 0} onClick={exportSheet}><Download size={16} />Excel sheet</button>
    </PageHead>
    <Note notice={problem} />
    <dl className="ad-stats">{[["Orders", String(summary.orders)], ["Customers paid", formatPrice(summary.revenue)], ["Your costs", formatPrice(summary.product + summary.shipping + summary.payment + summary.other)], ["Profit", formatPrice(summary.profit)]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{orders ? value : "…"}</dd></div>)}</dl>
    {summary.missingCosts > 0 ? <p className="ad-note" data-tone="amber">{summary.missingCosts} {summary.missingCosts === 1 ? "order has" : "orders have"} a shirt without a cost, so this profit is too high. Add the costs below.</p> : null}

    <Card title="Orders counted">
      {sales.length === 0 ? <p className="ad-muted">{orders ? "No confirmed orders yet." : "Loading"}</p> : <div className="ad-scroll"><table className="ad-table">
        <thead><tr>{["Customer", "Products", "Payment", "Paid", "Costs", "Profit"].map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{sales.map((order) => { const cost = getOrderCosts(order, costs); return <tr key={order.id}>
          <td>{order.customerName || order.orderReference}<br /><span className="ad-muted">{formatOrderDate(order)}</span></td><td>{itemsOf(order)}</td><td>{paymentOf(order)}</td><td>{formatPrice(order.total)}</td>
          <td>{isMissingProductCost(order, costs) ? "Add cost" : formatPrice(cost.product + cost.shipping + cost.payment + cost.other)}</td><td><strong>{formatPrice(getOrderProfit(order, costs))}</strong></td>
        </tr>; })}</tbody></table></div>}
    </Card>

    {saved ? <Card title="What things cost you" text="Only you can see this. If one order cost more or less, change it on that order.">
      <div className="ad-grid">
        <Amount label="Delivery you pay per order (₹)" value={costs.shippingCost || undefined} onChange={(value) => change({ shippingCost: value ?? 0 })} />
        <Amount label="COD fee per order (₹)" value={costs.codCharge || undefined} onChange={(value) => change({ codCharge: value ?? 0 })} />
        <Amount label="Payment fee on prepaid (%)" max={100} value={costs.prepaidPercent || undefined} onChange={(value) => change({ prepaidPercent: value ?? 0 })} />
      </div>
      <div className="ad-scroll"><table className="ad-table">
        <thead><tr><th scope="col">Product</th><th scope="col">Price</th><th scope="col">Costs you (₹)</th></tr></thead>
        <tbody>{(products ?? []).filter((product) => !product.retired).map((product) => <tr key={product.id}><td>{productLabel(product)}</td><td>{formatPrice(getProductSellingPrice(product))}</td>
          <td><input className="ad-input" type="number" min={0} inputMode="decimal" aria-label={`${productLabel(product)} costs you`} value={costs.unitCosts[product.id] || ""} onChange={(event) => change({ unitCosts: { ...costs.unitCosts, [product.id]: Number(event.target.value) } })} /></td></tr>)}</tbody>
      </table></div>
    </Card> : null}
    <SaveBar dirty={edited !== null} saving={saving} notice={notice} onSave={() => void save()} onUndo={() => setEdited(null)} label="Save costs" />
  </>;
}
