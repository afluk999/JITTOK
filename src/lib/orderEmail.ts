import { paymentLabels } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";
import { SITE_URL } from "@/lib/site";
import type { Order, OrderStatus } from "@/lib/orderService";

/*
 * The three emails a customer gets by itself: confirmed, shipped, delivered.
 * The owner changes the status in Admin > Orders and /api/order-email sends it.
 */
export type EmailStatus = "confirmed" | "shipped" | "delivered";
export type ShopFacts = { deliveryTime: string; exchangeText: string; supportEmail: string };

export function isEmailStatus(status: OrderStatus): status is EmailStatus {
  return status === "confirmed" || status === "shipped" || status === "delivered";
}

// createOrder adds these lines to the address when Firebase still has the older rules.
const addedNote = /^(Payment|Prepaid offer already taken off|Email): ?(.*)$/;

export function getOrderEmail(order: Pick<Order, "customerEmail" | "deliveryAddress">) {
  const noted = (order.deliveryAddress ?? "").split("\n").map((line) => addedNote.exec(line)).find((match) => match?.[1] === "Email")?.[2];
  const email = (order.customerEmail || noted || "").trim();
  return /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email) ? email : "";
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`);
}

export function buildOrderEmail(order: Order, status: EmailStatus, shop: ShopFacts) {
  const name = order.customerName?.trim().split(/\s+/)[0];
  const cod = order.paymentMethod === "cod";
  const total = formatPrice(order.total);
  const address = (order.deliveryAddress ?? "").split("\n").filter((line) => line.trim() && !addedNote.test(line));

  const words = {
    confirmed: {
      subject: "Your order is confirmed", title: "Your order is confirmed",
      text: [`Thank you for shopping with JITTOK. Delivery takes ${shop.deliveryTime}. We will email you again when your order is on its way.`],
    },
    shipped: {
      subject: "Your order is on its way", title: "Your order is on its way",
      text: ["Your order has been handed to the courier.", ...(cod ? [`Please keep ${total} ready for the delivery.`] : [])],
    },
    delivered: {
      subject: "Your order was delivered", title: "Your order was delivered",
      text: ["We hope you love it.", shop.exchangeText],
    },
  }[status];

  const facts: Array<[string, string]> = [["Order", order.orderReference]];
  if (status === "shipped") {
    if (order.courier) facts.push(["Courier", order.courier]);
    if (order.trackingNumber) facts.push(["Tracking number", order.trackingNumber]);
  }
  if (status === "confirmed") {
    if (order.paymentMethod) facts.push(["Payment", paymentLabels[order.paymentMethod]]);
    if (address.length > 0) facts.push(["Delivering to", [order.customerName, ...address, order.pincode].filter(Boolean).join("\n")]);
  }

  const items = order.items.map((item) => ({
    name: `${item.productName}${item.variant && item.variant !== "Standard" ? `, ${item.variant}` : ""}`,
    detail: `Size ${item.size}, quantity ${item.quantity}`, price: formatPrice(item.lineTotal),
  }));
  const totals: Array<[string, string]> = [
    ...(order.discount ? [["Discount", `-${formatPrice(order.discount)}`] as [string, string]] : []),
    ["Delivery", order.shipping ? formatPrice(order.shipping) : "Free"], ["Total", total],
  ];
  const courierLink = status === "shipped" && /^https:\/\/\S+$/.test(order.trackingUrl ?? "") ? order.trackingUrl : "";
  const button = courierLink ? { label: "Track with the courier", href: courierLink }
    : { label: "See your order status", href: `${SITE_URL}/orders?ref=${encodeURIComponent(order.orderReference)}` };
  const hello = `Hi${name ? ` ${name}` : ""},`;
  const help = `Questions? Reply to this email or write to ${shop.supportEmail}.`;

  const text = [
    hello, "", `${words.title}.`, "", words.text.join("\n\n"), "",
    ...facts.map(([label, value]) => `${label}: ${value.includes("\n") ? `\n${value}` : value}`), "",
    ...items.map((item) => `${item.name}\n${item.detail}, ${item.price}`), "",
    ...totals.map(([label, value]) => `${label}: ${value}`), "",
    `${button.label}: ${button.href}`, "", help, "", "JITTOK", SITE_URL,
  ].join("\n");

  // Email apps only understand simple tables with the styles written on each part.
  const e = escapeHtml;
  const cell = "padding:12px 0;border-top:1px solid #e4e4e4;font-size:15px;line-height:1.5;vertical-align:top;";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${e(words.title)}</title></head>
<body style="margin:0;background:#f3f3f3;color:#111;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f3f3;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;">
<tr><td style="background:#111;color:#fff;padding:20px 28px;font-size:22px;font-weight:bold;">JITTOK</td></tr>
<tr><td style="padding:30px 28px;">
<h1 style="margin:0 0 18px;font-size:26px;line-height:1.25;">${e(words.title)}</h1>
<p style="margin:0 0 12px;font-size:16px;line-height:1.6;">${e(hello)}</p>
${words.text.map((line) => `<p style="margin:0 0 12px;font-size:16px;line-height:1.6;">${e(line)}</p>`).join("\n")}
<p style="margin:22px 0 28px;"><a href="${e(button.href ?? "")}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:14px 24px;font-size:15px;font-weight:bold;">${e(button.label)}</a></p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${facts.map(([label, value]) => `<tr><td style="${cell}color:#666;padding-right:16px;width:120px;">${e(label)}</td><td style="${cell}">${e(value).replace(/\n/g, "<br>")}</td></tr>`).join("\n")}
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;">
${items.map((item) => `<tr><td style="${cell}"><strong>${e(item.name)}</strong><br><span style="color:#666;">${e(item.detail)}</span></td><td align="right" style="${cell}white-space:nowrap;">${item.price}</td></tr>`).join("\n")}
${totals.map(([label, value]) => `<tr><td style="${cell}${label === "Total" ? "font-weight:bold;" : ""}">${label}</td><td align="right" style="${cell}white-space:nowrap;${label === "Total" ? "font-weight:bold;" : ""}">${value}</td></tr>`).join("\n")}
</table>
<p style="margin:26px 0 0;font-size:14px;line-height:1.6;color:#666;">${e(help)}</p>
</td></tr></table></td></tr></table></body></html>`;

  return { subject: `${words.subject} (${order.orderReference})`, text, html };
}

// An invented order, only for the test email the owner sends to the shop's own inbox.
export const exampleOrder: Order = {
  orderReference: "JT-EXAMPLE", customerName: "Example Customer", deliveryAddress: "Example house, example street", pincode: "000000",
  items: [{ productId: "example", productName: "Example shirt", variant: "Black", slug: "example", size: "M", quantity: 1, unitPrice: 1000, lineTotal: 1000 }],
  subtotal: 1000, shipping: 0, total: 1000, status: "confirmed", source: "cart",
};
