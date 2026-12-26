import type { Quote } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";

export default function OrderTotals({ quote }: { quote: Quote }) {
  return <dl className="jt-rows">
    <div><dt>Product price</dt><dd>{formatPrice(quote.subtotal)}</dd></div>
    <div><dt>Shipping</dt><dd>{quote.shipping === 0 ? "Free" : formatPrice(quote.shipping)}</dd></div>
    {quote.discount > 0 ? <div><dt>Discount</dt><dd>-{formatPrice(quote.discount)}</dd></div> : null}
    <div className="is-total"><dt>Total</dt><dd>{formatPrice(quote.total)}</dd></div>
  </dl>;
}
