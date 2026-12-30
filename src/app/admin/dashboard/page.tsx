"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Image as ImageIcon, Phone, Plus, Type } from "lucide-react";
import { ProductThumb, productLabel } from "@/components/admin/ProductPicker";
import { Card, errorText, Note, PageHead } from "@/components/admin/ui";
import { useProducts } from "@/components/admin/useProducts";
import { getAdminSettings } from "@/lib/adminSettings";
import { formatPrice } from "@/lib/format";
import { formatOrderDate, getOrderMonth, getOrders, orderStatuses, type Order } from "@/lib/orderService";
import { isProductSoldOut } from "@/lib/productService";
import { SALE_STATUSES } from "@/lib/profit";

const shortcuts = [
  { label: "Add a product", href: "/admin/products/new", icon: Plus },
  { label: "Change home page photos", href: "/admin/homepage", icon: ImageIcon },
  { label: "Change phone or Instagram", href: "/admin/contact", icon: Phone },
  { label: "Change website words", href: "/admin/texts", icon: Type },
];

export default function DashboardPage() {
  const { products } = useProducts();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [problem, setProblem] = useState("");
  const [needsRules, setNeedsRules] = useState(false);

  useEffect(() => {
    getOrders().then(setOrders, (error) => setProblem(errorText(error)));
    getAdminSettings().catch((error) => setNeedsRules((error as { code?: string }).code === "permission-denied"));
  }, []);

  const count = (...statuses: string[]) => orders ? String(orders.filter((order) => statuses.includes(order.status)).length) : "…";
  const thisMonth = getOrderMonth({ createdAt: { toDate: () => new Date() } });
  const sales = orders?.filter((order) => SALE_STATUSES.includes(order.status) && getOrderMonth(order) === thisMonth);
  const low = products?.filter((product) => !product.retired && (product.status === "published" || product.status === "sold-out") && (isProductSoldOut(product) || product.stock <= 5)) ?? [];

  return <>
    <PageHead title="Overview" text="What needs you today." />
    {needsRules ? <div className="ad-note" data-tone="amber"><strong>One step is left in Firebase.</strong> Until then customer tracking, your costs and your payment details cannot be saved. <Link href="/admin/setup">See the steps</Link></div> : null}
    <Note notice={problem ? { text: problem, tone: "red" } : null} />
    <div className="ad-stats">
      <Link href="/admin/orders?show=new"><span>New orders</span><strong>{count("new")}</strong></Link>
      <Link href="/admin/orders?show=pack"><span>To send</span><strong>{count("confirmed", "processing")}</strong></Link>
      <Link href="/admin/orders?show=shipped"><span>On the way</span><strong>{count("shipped")}</strong></Link>
      <Link href="/admin/profit"><span>Sales this month</span><strong>{sales ? formatPrice(sales.reduce((sum, order) => sum + order.total, 0)) : "…"}</strong></Link>
    </div>
    <Card title="Quick changes"><nav className="ad-links" aria-label="Quick changes">{shortcuts.map(({ label, href, icon: Icon }) => <Link key={href} href={href}><Icon size={18} strokeWidth={1.7} />{label}</Link>)}</nav></Card>
    <Card title="Latest orders">
      {orders?.length ? <ul className="ad-list" style={{ borderTop: 0 }}>{orders.slice(0, 5).map((order) => { const status = orderStatuses.find(({ value }) => value === order.status); return <li key={order.id} className="ad-row" style={{ justifyContent: "space-between", padding: "11px 0" }}>
        <span><Link className="ad-item__name" href={`/admin/orders?order=${encodeURIComponent(order.orderReference)}`}>{order.customerName || order.orderReference}</Link><span className="ad-muted">{formatOrderDate(order)}</span></span>
        <span className="ad-row"><span className="ad-tag" data-tone={status?.tone}>{status?.label ?? order.status}</span><strong style={{ fontWeight: 600 }}>{formatPrice(order.total)}</strong></span>
      </li>; })}</ul> : <p className="ad-muted">{orders ? "No orders yet. New orders from the website appear here." : "Loading"}</p>}
    </Card>
    {low.length > 0 ? <Card title="Running low" text="Five pieces or fewer, or sold out.">
      <ul className="ad-list" style={{ borderTop: 0 }}>{low.slice(0, 6).map((product) => <li key={product.id} className="ad-row" style={{ padding: "8px 0", flexWrap: "nowrap" }}><ProductThumb product={product} />
        <span><Link className="ad-item__name" href={`/admin/products/edit/${encodeURIComponent(product.id)}`}>{productLabel(product)}</Link><span className="ad-muted">{isProductSoldOut(product) ? "Sold out" : `${product.stock} left`}</span></span></li>)}</ul>
      {low.length > 6 ? <Link href="/admin/products?show=low">See all {low.length}</Link> : null}
    </Card> : null}
  </>;
}
