import { paymentLabels, type CustomerDetails, type PaymentMethod, type Quote } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";
import { DELIVERY_TIME, SITE_URL } from "@/lib/site";
import type { Order, OrderItem } from "@/lib/orderService";

/*
 * Every WhatsApp and email text the shop uses, in one place.
 * Links use WhatsApp's own wa.me format: the message opens ready to send and
 * a person presses Send. Nothing is sent automatically.
 */
export function whatsappLink(phone: string, message: string) {
  let digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length === 10) digits = `91${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function emailLink(to: string, subject: string, body: string) {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function lines(...parts: Array<string | false | null | undefined>) {
  return parts.filter((part): part is string => typeof part === "string").join("\n");
}

function itemList(items: OrderItem[]) {
  return items
    .map((item, index) => {
      const variant = item.variant && item.variant !== "Standard" ? ` (${item.variant})` : "";
      return `${index + 1}. *${item.productName}*${variant}\n    Size ${item.size} × ${item.quantity} = ${formatPrice(item.lineTotal)}`;
    })
    .join("\n");
}

// ---------- Customer to JITTOK ----------

export function productEnquiry(product: { name: string; variant?: string; slug: string }, size: string, price: number) {
  return lines(
    "Hi JITTOK, I have a question about this product.",
    "",
    `*${product.name}*${product.variant ? ` (${product.variant})` : ""}`,
    `Price: ${formatPrice(price)}`,
    size ? `Size: ${size}` : "Size: please help me choose",
    `${SITE_URL}/product/${product.slug}`,
    "",
    "Is it available, and when can it be delivered?",
  );
}

export function orderRequest(input: {
  orderReference: string;
  items: OrderItem[];
  quote: Quote;
  paymentMethod: PaymentMethod;
  customer: CustomerDetails;
}) {
  const { orderReference, items, quote, paymentMethod, customer } = input;
  return lines(
    "*NEW JITTOK ORDER*",
    `Order: *${orderReference}*`,
    "",
    itemList(items),
    "",
    `Subtotal: ${formatPrice(quote.subtotal)}`,
    quote.discount > 0 && `Prepaid offer: -${formatPrice(quote.discount)}`,
    `Shipping: ${quote.shipping === 0 ? "Free" : formatPrice(quote.shipping)}`,
    `*Total: ${formatPrice(quote.total)}*`,
    `Payment: ${paymentLabels[paymentMethod]}`,
    "",
    "*Deliver to*",
    customer.name,
    customer.phone,
    customer.altPhone ? `Alternate: ${customer.altPhone}` : false,
    customer.email || false,
    customer.address,
    `${customer.city}, ${customer.state} ${customer.pincode}`,
    "",
    "Please confirm my order.",
  );
}

export function trackingQuestion(orderReference: string) {
  return `Hi JITTOK, where is my order ${orderReference}?`;
}

// ---------- JITTOK to customer ----------

export type OrderMessageKey = "received" | "confirmed" | "payment" | "dispatched" | "delivered" | "review";

export const orderMessages: Array<{ key: OrderMessageKey; label: string; subject: string }> = [
  { key: "received", label: "1. Order received", subject: "We have your order" },
  { key: "confirmed", label: "2. Order confirmed", subject: "Your order is confirmed" },
  { key: "payment", label: "3. Payment details", subject: "Payment for your order" },
  { key: "dispatched", label: "4. Dispatched + tracking", subject: "Your order is on its way" },
  { key: "delivered", label: "5. Delivered", subject: "Your order was delivered" },
  { key: "review", label: "6. Ask for a review", subject: "How is the fit?" },
];

export function orderMessage(key: OrderMessageKey, order: Order, paymentDetails = "", deliveryTime = DELIVERY_TIME): string {
  const name = order.customerName?.trim().split(/\s+/)[0];
  const hello = `Hi${name ? ` ${name}` : ""},`;
  const reference = order.orderReference;
  const total = formatPrice(order.total);
  const cod = order.paymentMethod === "cod";
  const track = `${SITE_URL}/orders?ref=${encodeURIComponent(reference)}`;

  switch (key) {
    case "received":
      return lines(hello, "", `Thank you for shopping with JITTOK. We have your order *${reference}*:`, "", itemList(order.items), "",
        `*Total: ${total}*`, order.deliveryAddress && `\nDelivering to:\n${order.deliveryAddress}${order.pincode ? ` ${order.pincode}` : ""}`,
        "", "Are these details correct? We are checking your size now and will confirm here.");
    case "confirmed":
      return lines(hello, "", `Good news, your size is available and your order *${reference}* is confirmed.`, "", itemList(order.items), "", `*Total: ${total}*`,
        order.paymentMethod && `Payment: ${paymentLabels[order.paymentMethod]}`,
        "", `Delivery takes ${deliveryTime}. We will send your tracking ID as soon as it is dispatched.`);
    case "payment":
      return cod
        ? lines(hello, "", `Your order *${reference}* is cash on delivery.`, "", `Please keep *${total}* ready when it arrives.`)
        : lines(hello, "", `The total for your order *${reference}* is *${total}*.`, "",
          paymentDetails ? `Pay by UPI or bank transfer:\n${paymentDetails}` : "I am sending the QR code next.",
          "", "Send a screenshot here once you have paid and we will pack your order.");
    case "dispatched":
      return lines(hello, "", `Your JITTOK order *${reference}* is on its way.`, "",
        order.courier && `Courier: ${order.courier}`,
        order.trackingNumber && `Tracking ID: *${order.trackingNumber}*`,
        order.trackingUrl && `Track it: ${order.trackingUrl}`,
        `Order status: ${track}`,
        cod && `\nPlease keep *${total}* ready for the delivery.`);
    case "delivered":
      return lines(hello, "", `Your JITTOK order *${reference}* has been delivered. We hope you love it.`, "",
        "If the size is not right, reply here within 7 days and keep the item unworn and unwashed with its tags.");
    case "review":
      return lines(hello, "", "How is your JITTOK fit? A short review or a photo here would help us a lot.", "",
        "Thank you for wearing JITTOK. We will tell you first when the next drop is ready.", "", SITE_URL);
  }
}

// WhatsApp uses *stars* for bold, which look wrong in an email.
export function plainText(message: string) {
  return message.replace(/\*([^*\n]+)\*/g, "$1");
}
