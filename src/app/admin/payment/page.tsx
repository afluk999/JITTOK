"use client";

import { useEffect, useState } from "react";
import { Amount, Card, errorText, Note, PageHead, Text, useSiteContent, type Notice } from "@/components/admin/ui";
import { explainAdminError, getAdminSettings, updateAdminSettings } from "@/lib/adminSettings";
import { getQuote, type CheckoutSettings } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";

const check = ({ checkout }: { checkout: CheckoutSettings }) => checkout.codEnabled || checkout.prepaidEnabled ? "" : "Keep at least one way to pay switched on.";

// Private: only the owner can read this, so it has its own save button.
function PaymentDetails() {
  const [details, setDetails] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { getAdminSettings().then((settings) => setDetails(settings.paymentDetails), (error) => setNotice({ text: explainAdminError(error), tone: "amber" })); }, []);

  async function save() {
    setSaving(true);
    try { await updateAdminSettings({ paymentDetails: details ?? "" }); setNotice({ text: "Saved.", tone: "green" }); }
    catch (error) { setNotice({ text: errorText(error), tone: "red" }); }
    finally { setSaving(false); }
  }

  return <Card title="Where customers pay you" text="Your UPI ID or bank details. They are put into the WhatsApp payment message on the Orders page, and are not shown on the website.">
    <Note notice={notice} />
    {details === null ? null : <>
      <Text label="UPI ID or bank details" rows={3} value={details} onChange={(value) => { setDetails(value); setNotice(null); }} />
      <div><button type="button" className="ad-btn" disabled={saving} onClick={() => void save()}>{saving ? "Saving" : "Save payment details"}</button></div>
    </>}
  </Card>;
}

export default function PaymentEditor() {
  const { content, set, loading, bar } = useSiteContent(check);
  if (!content) return loading;
  const { checkout } = content;
  const change = (patch: Partial<CheckoutSettings>) => set({ checkout: { ...checkout, ...patch } });
  const amount = (key: "codShipping" | "prepaidShipping" | "prepaidDiscountPercent" | "freeShippingOver" | "shippingValue") => ({ value: checkout[key] || undefined, onChange: (value: number | undefined) => change({ [key]: value ?? 0 }) });

  return <>
    <PageHead title="Payment and delivery" text="What customers can choose at checkout, and what they pay for delivery." />
    <Card title="Prepaid" text="The customer pays you before you send the order." words={["On", "Off"]} on={checkout.prepaidEnabled} onSwitch={(prepaidEnabled) => change({ prepaidEnabled })}>
      <div className="ad-grid">
        <Amount label="Delivery charge (₹)" {...amount("prepaidShipping")} hint="Empty means free" />
        <Amount label="Discount for paying first (%)" max={90} {...amount("prepaidDiscountPercent")} hint="Empty means none" />
        <Amount label="Delivery saving to show (₹)" {...amount("shippingValue")} hint="What delivery would normally cost. Empty hides it." />
      </div>
    </Card>
    <Card title="Cash on delivery" text="The customer pays the courier." words={["On", "Off"]} on={checkout.codEnabled} onSwitch={(codEnabled) => change({ codEnabled })}>
      <div className="ad-grid"><Amount label="Delivery charge (₹)" {...amount("codShipping")} hint="Empty means free" /></div>
    </Card>
    <Card title="Free delivery on big orders">
      <div className="ad-grid"><Amount label="Free delivery from (₹)" {...amount("freeShippingOver")} hint="Works for both ways to pay. Empty means off." /></div>
      <p className="ad-note" style={{ margin: 0 }}>With these settings, a ₹1,199 shirt costs {[checkout.prepaidEnabled ? `${formatPrice(getQuote(1199, "prepaid", checkout).total)} prepaid` : "", checkout.codEnabled ? `${formatPrice(getQuote(1199, "cod", checkout).total)} cash on delivery` : ""].filter(Boolean).join(" and ") || "nothing, because both ways to pay are off"}.</p>
    </Card>
    <PaymentDetails />
    {bar}
  </>;
}
