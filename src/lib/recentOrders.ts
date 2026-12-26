import type { OrderItem } from "@/lib/orderService";
import type { PaymentMethod } from "@/lib/checkout";

/*
 * Orders placed from this phone or computer, kept in its own browser storage
 * so the customer can find their order IDs again. No address is kept here.
 */
export type RecentOrder = { reference: string; name: string; total: number; paymentMethod: PaymentMethod; items: OrderItem[]; placedAt: number };

const RECENT_KEY = "jittok-orders";
const MESSAGE_KEY = "jittok-order-message";

export function getRecentOrders(): RecentOrder[] {
  try {
    const saved = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
}

// The WhatsApp text has the address in it, so it only lasts until the tab closes.
export function rememberOrder(order: RecentOrder, message: string, saved: boolean) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify([order, ...getRecentOrders()].slice(0, 10)));
    sessionStorage.setItem(MESSAGE_KEY, JSON.stringify({ reference: order.reference, message, saved }));
  } catch { /* Private browsing can refuse storage. The order itself is already sent. */ }
}

export function getOrderMessage(reference: string): { message: string; saved: boolean } | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(MESSAGE_KEY) || "null");
    return value?.reference === reference ? value : null;
  } catch { return null; }
}
