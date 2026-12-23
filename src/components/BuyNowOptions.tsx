"use client";

import { X } from "lucide-react";
import Modal from "@/components/Modal";
import { getQuote, type CheckoutSettings, type PaymentMethod } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";

// Buy now asks one question, how to pay, then goes straight to the order form.
export default function BuyNowOptions({ subtotal, settings, onChoose, onClose }: {
  subtotal: number; settings: CheckoutSettings; onChoose: (method: PaymentMethod) => void; onClose: () => void;
}) {
  const cod = getQuote(subtotal, "cod", settings);
  const prepaid = getQuote(subtotal, "prepaid", settings);

  function shippingText(shipping: number) {
    return shipping === 0 ? "Free shipping" : `Includes ${formatPrice(shipping)} shipping`;
  }

  return <Modal label="How would you like to pay?" onClose={onClose}>
    <div className="jt-paybox">
      <button type="button" className="jt-icon-btn jt-quick__close" aria-label="Close" onClick={onClose}><X size={20} /></button>
      <h2>How would you like to pay?</h2>
      <div className="jt-paybox__options">
        {settings.prepaidEnabled ? <button type="button" onClick={() => onChoose("prepaid")}>
          <span>Prepaid</span>
          <b>{formatPrice(prepaid.total)}</b>
          <small>{prepaid.discount > 0 ? `${settings.prepaidDiscountPercent}% off. ` : ""}{shippingText(prepaid.shipping)}. Pay by UPI on WhatsApp.</small>
          {prepaid.total < cod.total && settings.codEnabled ? <em>Save {formatPrice(cod.total - prepaid.total)}</em> : null}
        </button> : null}
        {settings.codEnabled ? <button type="button" onClick={() => onChoose("cod")}>
          <span>Cash on delivery</span>
          <b>{formatPrice(cod.total)}</b>
          <small>{shippingText(cod.shipping)}. Pay when it arrives, on eligible pincodes.</small>
        </button> : null}
      </div>
    </div>
  </Modal>;
}
