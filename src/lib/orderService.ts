import { adminFirestore, firestore } from "@/lib/firestoreAccess";
import type { PaymentMethod } from "@/lib/checkout";
import type { OrderCosts } from "@/lib/profit";

export type OrderStatus =
  | "new"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

export type OrderItem = {
  productId: string;
  productName: string;
  variant: string;
  slug: string;
  size: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type Order = {
  id?: string;

  orderReference: string;

  items: OrderItem[];

  subtotal: number;
  discount?: number;
  shipping: number;
  total: number;
  paymentMethod?: PaymentMethod;

  /*
   * Filled in by the customer at checkout. Older orders have these
   * empty; add them from the WhatsApp chat on the admin Orders page.
   */
  customerEmail?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  pincode?: string;

  status: OrderStatus;
  courier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  internalNotes?: string;
  // Who makes or ships this order (own stock, Qikink, Printrove...). A note only.
  fulfilment?: string;
  costs?: OrderCosts;
  aftercare?: "none" | "exchange-requested" | "exchange-completed" | "refund-requested" | "refund-completed";
  aftercareNotes?: string;
  // When each automatic email went out, so none is sent twice by itself.
  emailsSent?: Partial<Record<OrderStatus, string>>;

  // Where the order was placed from, useful for tracking which
  // page converts best.
  source: "cart" | "product-page";

  createdAt?: unknown;
  updatedAt?: unknown;
};


// One set of names and colours for a status, on every admin page.
export const orderStatuses: Array<{ value: OrderStatus; label: string; tone?: "green" | "red" | "amber" | "blue" }> = [
  { value: "new", label: "New", tone: "amber" },
  { value: "confirmed", label: "Confirmed", tone: "blue" },
  { value: "processing", label: "Being packed", tone: "blue" },
  { value: "shipped", label: "On the way", tone: "blue" },
  { value: "delivered", label: "Delivered", tone: "green" },
  { value: "cancelled", label: "Cancelled", tone: "red" },
  { value: "returned", label: "Returned", tone: "red" },
];

export function getOrderDate(order: Pick<Order, "createdAt">) {
  return (order.createdAt as { toDate?: () => Date } | undefined)?.toDate?.() ?? null;
}

export function formatOrderDate(order: Pick<Order, "createdAt">) {
  return getOrderDate(order)?.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) ?? "No date";
}

// "2026-12", on India time.
export function getOrderMonth(order: Pick<Order, "createdAt">) {
  return getOrderDate(order)?.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7) ?? "";
}

// Order IDs open the public tracking page, so they include random characters
// that cannot be guessed from the time of an order.
export function generateOrderReference() {
  const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  const random = crypto.getRandomValues(new Uint8Array(8));
  return `JT-${Array.from(random, (byte) => alphabet[byte % alphabet.length]).join("")}`;
}

type NewOrder = Omit<Order, "id" | "status" | "createdAt" | "updatedAt">;

function isPermissionDenied(error: unknown) {
  return (error as { code?: string } | null)?.code === "permission-denied";
}

/*
 * Saves a new order request when the customer places it.
 *
 * The published Firestore rules may be older than this website, and older
 * rules refuse the payment, discount and email fields. If that happens the
 * order is saved again in the older shape, so no order is ever lost.
 */
export async function createOrder(order: NewOrder) {
  const { addDoc, collection, serverTimestamp, db } = await firestore();
  const stamp = { status: "new" as OrderStatus, createdAt: serverTimestamp(), updatedAt: serverTimestamp() };

  try {
    return (await addDoc(collection(db, "orders"), { ...order, ...stamp })).id;
  } catch (error) {
    if (!isPermissionDenied(error)) throw error;

    const { paymentMethod, discount = 0, customerEmail, ...older } = order;
    const notes = [
      paymentMethod ? `Payment: ${paymentMethod === "cod" ? "Cash on delivery" : "Prepaid"}` : "",
      discount > 0 ? `Prepaid offer already taken off: ${discount}` : "",
      customerEmail ? `Email: ${customerEmail}` : "",
    ].filter(Boolean);

    return (await addDoc(collection(db, "orders"), {
      ...older,
      subtotal: older.subtotal - discount,
      deliveryAddress: [older.deliveryAddress, ...notes].filter(Boolean).join("\n"),
      ...stamp,
    })).id;
  }
}

/*
 * What a customer can see with their order ID: status and tracking only.
 * Names, phone numbers, addresses and items are never copied here.
 */
export type OrderTracking = {
  status: OrderStatus;
  courier: string;
  trackingNumber: string;
  trackingUrl: string;
  updatedAt?: unknown;
};

export function normaliseOrderReference(value: string) {
  const clean = value.trim().toUpperCase().replace(/\s+/g, "");
  return /^JT-?[A-Z0-9]{4,20}$/.test(clean) ? clean.replace(/^JT-?/, "JT-") : "";
}

export async function getOrderTracking(reference: string): Promise<OrderTracking | null> {
  const { doc, getDoc, db } = await firestore();
  const clean = normaliseOrderReference(reference);
  if (!clean) return null;
  const snapshot = await getDoc(doc(db, "orderTracking", clean));
  return snapshot.exists() ? (snapshot.data() as OrderTracking) : null;
}

export async function publishOrderTracking(order: Order) {
  const { doc, serverTimestamp, setDoc, db } = await adminFirestore();
  await setDoc(doc(db, "orderTracking", order.orderReference), {
    status: order.status,
    courier: order.courier ?? "",
    trackingNumber: order.trackingNumber ?? "",
    trackingUrl: order.trackingUrl ?? "",
    updatedAt: serverTimestamp(),
  });
}

/*
 * Gets every order, most recent first, for the admin Orders page.
 */
export async function getOrders() {
  const { collection, getDocs, orderBy, query, db } = await adminFirestore();
  const ordersQuery = query(collection(db, "orders"), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(ordersQuery);

  return snapshot.docs.map(
    (item) =>
      ({
        id: item.id,
        ...item.data(),
      }) as Order,
  );
}

/*
 * Updates status and/or customer details on an existing order.
 */
export async function updateOrder(
  orderId: string,
  patch: Partial<
    Pick<
      Order,
      | "status"
      | "customerName"
      | "customerPhone"
      | "deliveryAddress"
      | "pincode"
      | "customerEmail" | "paymentMethod" | "fulfilment" | "costs"
      | "courier" | "trackingNumber" | "trackingUrl" | "internalNotes" | "aftercare" | "aftercareNotes" | "emailsSent"
    >
  >,
) {
  const { doc, serverTimestamp, updateDoc, db } = await adminFirestore();
  if (patch.trackingUrl) {
    const url = new URL(patch.trackingUrl);
    if (url.protocol !== "https:") throw new Error("Tracking links must use https://.");
  }
  const orderReference = doc(db, "orders", orderId);

  await updateDoc(orderReference, {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}
