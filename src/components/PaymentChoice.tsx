"use client";

import { getQuote, type CheckoutSettings, type PaymentMethod } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";

export default function PaymentChoice({ subtotal, settings, value, onChange, name }: {
  subtotal: number; settings: CheckoutSettings; value: PaymentMethod; onChange: (method: PaymentMethod) => void; name: string;
}) {
  const options: Array<{ method: PaymentMethod; title: string; enabled: boolean }> = [
    { method: "prepaid", title: "Prepaid", enabled: settings.prepaidEnabled },
    { method: "cod", title: "Cash on delivery", enabled: settings.codEnabled },
  ];

  function describe(method: PaymentMethod) {
    const quote = getQuote(subtotal, method, settings);
    const shipping = quote.shipping === 0 ? "Free shipping" : `Includes ${formatPrice(quote.shipping)} shipping`;
    if (quote.discount > 0) return `${settings.prepaidDiscountPercent}% prepaid offer, ${shipping.toLowerCase()}`;
    return method === "cod" ? `${shipping}. Pay when it arrives, on eligible pincodes.` : `${shipping}. Pay by UPI or bank transfer on WhatsApp.`;
  }

  return <fieldset className="jt-pay">
    <legend>How would you like to pay?</legend>
    {options.filter((option) => option.enabled).map(({ method, title }) => (
      <label key={method}>
        <input type="radio" name={name} checked={value === method} onChange={() => onChange(method)} />
        <strong>{title}</strong>
        <b>{formatPrice(getQuote(subtotal, method, settings).total)}</b>
        <small>{describe(method)}</small>
      </label>
    ))}
  </fieldset>;
}
