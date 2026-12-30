import nodemailer from "nodemailer";
import { ADMIN_EMAIL } from "@/lib/adminAccess";
import { refuseUnlessAdmin } from "@/lib/adminRequest";
import { buildOrderEmail, exampleOrder, getOrderEmail, isEmailStatus } from "@/lib/orderEmail";
import { normaliseOrderReference, type Order } from "@/lib/orderService";
import { getServerHome } from "@/lib/serverCatalog";

export const runtime = "nodejs";
export const maxDuration = 45;

/*
 * Sends order emails from the shop's own Gmail. The only setting is
 * GMAIL_APP_PASSWORD in Vercel. Google shows it with spaces, which do not count.
 */
const password = () => (process.env.GMAIL_APP_PASSWORD ?? "").replace(/\s/g, "");
const refuse = (error: string, status: number) => Response.json({ error }, { status });

export async function GET(request: Request) {
  return (await refuseUnlessAdmin(request)) ?? Response.json({ ready: password() !== "" });
}

export async function POST(request: Request) {
  const refusal = await refuseUnlessAdmin(request);
  if (refusal) return refusal;
  if (!password()) return refuse("Automatic emails are not set up yet. Open Setup check in the menu.", 503);

  const body = await request.json().catch(() => null) as { test?: boolean; order?: Order } | null;
  const order = body?.test ? exampleOrder : body?.order;
  if (!order || !Array.isArray(order.items) || !isEmailStatus(order.status) || (!body?.test && !normaliseOrderReference(String(order.orderReference)))) {
    return refuse("This order has no email for its status.", 400);
  }
  const to = body?.test ? ADMIN_EMAIL : getOrderEmail(order);
  if (!to) return refuse("This order has no email address.", 400);

  try {
    const { content } = await getServerHome();
    const email = buildOrderEmail(order, order.status, content);
    // Wait for Gmail to accept it: Vercel may stop this code as soon as it answers.
    await nodemailer.createTransport({
      host: "smtp.gmail.com", port: 465, secure: true, auth: { user: ADMIN_EMAIL, pass: password() },
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    }).sendMail({
      from: { name: "JITTOK", address: ADMIN_EMAIL }, replyTo: content.supportEmail, to,
      subject: body?.test ? `Test: ${email.subject}` : email.subject, text: email.text, html: email.html,
    });
    return Response.json({ to });
  } catch (error) {
    const { code, responseCode } = error as { code?: string; responseCode?: number };
    // Only the codes: the full error can hold the customer's address.
    console.error("ORDER EMAIL ERROR:", code, responseCode);
    return refuse(code === "EAUTH" ? "Gmail refused the app password. Open Setup check in the menu and make a new one."
      : "Gmail did not accept the email. Check the address and try again.", 502);
  }
}
