"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/format";
import { getRecentOrders, type RecentOrder } from "@/lib/recentOrders";

export default function RecentOrders() {
  const [orders, setOrders] = useState<RecentOrder[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- browser storage is not available while the server renders
  useEffect(() => { setOrders(getRecentOrders()); }, []);
  if (orders.length === 0) return null;
  return <section className="jt-more" aria-labelledby="recent-orders">
    <h2 id="recent-orders" className="jt-subhead">Ordered on this device</h2>
    <ul className="jt-orders">{orders.map((order) => <li key={order.reference}>
      <Link href={`/orders?ref=${order.reference}`}>{order.reference}</Link>
      <span>{order.items.map((item) => item.productName).join(", ")}</span>
      <span>{new Date(order.placedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
      <strong>{formatPrice(order.total)}</strong>
    </li>)}</ul>
  </section>;
}
