import type { Order } from "@/lib/orderService";

/* The admin panel's side of /api/order-email. */
async function ask(init: RequestInit): Promise<{ ready?: boolean; to?: string }> {
  const { requireAdmin } = await import("@/lib/adminAccess");
  const token = await (await requireAdmin()).getIdToken();
  const answer = await fetch("/api/order-email", { ...init, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(40000) })
    .catch(() => { throw new Error("No answer came back, so check the Sent folder in Gmail before sending again."); });
  const data = await answer.json().catch(() => ({}));
  if (!answer.ok) throw new Error(data.error ?? "The email could not be sent.");
  return data;
}

export const emailsAreReady = async () => Boolean((await ask({ method: "GET" })).ready);
export const sendTestEmail = async () => (await ask({ method: "POST", body: JSON.stringify({ test: true }) })).to ?? "";
export const sendOrderEmail = async (order: Order) => (await ask({ method: "POST", body: JSON.stringify({ order }) })).to ?? "";
