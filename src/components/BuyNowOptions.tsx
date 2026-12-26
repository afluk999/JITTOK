"use client";

import { X } from "lucide-react";
import Modal from "@/components/Modal";
import { getQuote, type CheckoutSettings, type PaymentMethod } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";

// Buy now asks one question, how to pay, then goes straight to checkout.
export default function BuyNowOptions({ subtotal, settings, onChoose, onClose }: {
  subtotal: number; settings: CheckoutSettings; onChoose: (method: PaymentMethod) => void; onClose: () => void;
}) {
  const cod = getQuote(subtotal, "cod", settings);
  const prepaid = getQuote(subtotal, "prepaid", settings);

  return <Modal label="Choose how to order" onClose={onClose}>
    <div className="jt-paybox">
      <button type="button" className="jt-icon-btn jt-quick__close" aria-label="Close" onClick={onClose}><X size={20} /></button>
      <h2>Choose how to order</h2>
      <div className="jt-paybox__options">
        {settings.codEnabled ? <button type="button" onClick={() => onChoose("cod")}>
          <span>Cash on delivery</span>
          <b>{formatPrice(cod.total)}</b>
          <ul>
            <li>{cod.shipping > 0 ? `${formatPrice(subtotal)} + ${formatPrice(cod.shipping)} shipping` : "Free shipping"}</li>
            <li>Pay when it arrives, on eligible pincodes</li>
          </ul>
          <i>Order with COD</i>
        </button> : null}
        {settings.prepaidEnabled ? <button type="button" data-best="true" onClick={() => onChoose("prepaid")}>
          <span>Prepaid order</span>
          <b>{formatPrice(prepaid.total)}</b>
          <ul>
            {prepaid.discount > 0 ? <li>{settings.prepaidDiscountPercent}% prepaid offer included</li> : null}
            <li>{prepaid.shipping > 0 ? `Includes ${formatPrice(prepaid.shipping)} shipping` : "Free shipping"}</li>
            {prepaid.shipping === 0 && settings.shippingValue > 0 ? <li><em>Save {formatPrice(settings.shippingValue)} on shipping</em></li> : null}
          </ul>
          <i>Order prepaid</i>
        </button> : null}
      </div>
      <p className="jt-note">Prepaid orders are paid by UPI or bank transfer on WhatsApp, after we confirm your size.</p>
    </div>
  </Modal>;
}
