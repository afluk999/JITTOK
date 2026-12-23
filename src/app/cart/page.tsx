"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import Footer from "@/components/Footer";
import PaymentChoice from "@/components/PaymentChoice";
import ProductImage from "@/components/ProductImage";
import { getItemLimit, getProductId, useCart, type CartItem } from "@/context/CartContext";
import { cleanIndianMobile, emptyCustomer, getQuote, INDIAN_STATES, validateCustomer, type CustomerDetails } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";
import { createOrder, generateOrderReference } from "@/lib/orderService";
import { getProductSellingPrice } from "@/lib/productService";
import { rememberOrder } from "@/lib/recentOrders";
import { DELIVERY_TIME } from "@/lib/site";
import { orderRequest } from "@/lib/whatsapp";

const SAVE_TIMEOUT = 8000;

function getItemProblem(item: CartItem) {
  const limit = getItemLimit(item.product, item.size);
  if (limit <= 0) return "Sold out. Remove it to continue.";
  if (item.quantity > limit) return `Only ${limit} left. Lower the quantity to continue.`;
  return "";
}

export default function CartPage() {
  const router = useRouter();
  const { cartItems, subtotal, quote, checkout, paymentMethod, setPaymentMethod, increaseQuantity, decreaseQuantity, removeFromCart, clearCart, refreshCart } = useCart();
  const [customer, setCustomer] = useState<CustomerDetails>(emptyCustomer);
  const [errors, setErrors] = useState<ReturnType<typeof validateCustomer>>({});
  const [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => { void refreshCart().catch(() => {}); }, [refreshCart]);

  function update(key: keyof CustomerDetails, value: string) {
    setCustomer((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const found = validateCustomer(customer);
    setErrors(found);
    const firstError = Object.keys(found)[0];
    if (firstError) { form.querySelector<HTMLElement>(`[name="${firstError}"]`)?.focus(); return; }

    setSending(true);
    setProblem("");

    // Check prices and stock once more, in case the page has been open a while.
    const fresh = await Promise.race([
      refreshCart().catch(() => cartItems),
      new Promise<CartItem[]>((resolve) => setTimeout(() => resolve(cartItems), SAVE_TIMEOUT)),
    ]);
    const freshSubtotal = fresh.reduce((sum, item) => sum + getProductSellingPrice(item.product) * item.quantity, 0);
    if (fresh.length === 0 || fresh.some(getItemProblem) || freshSubtotal !== subtotal) {
      setProblem("Something in your cart just changed. Check the items and the total, then order again.");
      setSending(false);
      return;
    }

    const orderReference = generateOrderReference();
    const finalQuote = getQuote(freshSubtotal, paymentMethod, checkout);
    const details = { ...customer, name: customer.name.trim(), phone: cleanIndianMobile(customer.phone), email: customer.email.trim(), address: customer.address.trim(), pincode: customer.pincode.trim() };
    const items = fresh.map(({ product, size, quantity }) => ({
      productId: getProductId(product), productName: product.name, variant: product.variant || "Standard", slug: product.slug,
      size, quantity, unitPrice: getProductSellingPrice(product), lineTotal: getProductSellingPrice(product) * quantity,
    }));

    // If saving fails or is slow, the WhatsApp message still carries the whole order.
    const saved = await Promise.race([
      createOrder({
        orderReference, items, ...finalQuote, paymentMethod, customerEmail: details.email, customerName: details.name,
        customerPhone: details.phone, deliveryAddress: `${details.address}\n${details.state}`, pincode: details.pincode, source: "cart",
      }).then(() => true).catch((error) => { console.error("CREATE ORDER ERROR:", error); return false; }),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), SAVE_TIMEOUT)),
    ]);

    rememberOrder({ reference: orderReference, name: details.name, total: finalQuote.total, paymentMethod, items, placedAt: Date.now() },
      orderRequest({ orderReference, items, quote: finalQuote, paymentMethod, customer: details }), saved);
    router.push(`/thank-you?ref=${orderReference}`);
    clearCart();
  }

  function field(key: keyof CustomerDetails, label: string, control: (props: Record<string, unknown>) => ReactNode, wide = false, hint = "") {
    const error = errors[key];
    return <label className={`jt-field${wide ? " jt-field--wide" : ""}`}>
      {label}
      {control({
        name: key, value: customer[key], "aria-invalid": Boolean(error), "aria-describedby": error ? `${key}-error` : undefined,
        onChange: (event: { target: { value: string } }) => update(key, event.target.value),
      })}
      {error ? <span className="jt-error" id={`${key}-error`}>{error}</span> : hint ? <small>{hint}</small> : null}
    </label>;
  }

  if (cartItems.length === 0 && !sending) return <>
    <main className="jt jt-page"><div className="jt-wrap">
      <h1 className="jt-title">Your cart</h1>
      <div className="jt-empty" style={{ marginTop: 34 }}>
        <h2>Nothing here yet</h2><p>Pick a tee and it will wait for you here.</p>
        <Link href="/collections" className="jt-btn">Shop the collection</Link>
      </div>
    </div></main>
    <Footer />
  </>;

  const blocked = cartItems.some(getItemProblem);

  return <>
    <main className="jt jt-page"><div className="jt-wrap">
      <h1 className="jt-title">Your cart</h1>
      <form className="jt-cart" onSubmit={(event) => void placeOrder(event)} noValidate>
        <div>
          <section className="jt-cart__block" aria-label="Items">
            {cartItems.map((item) => {
              const id = getProductId(item.product);
              const itemProblem = getItemProblem(item);
              return <article key={`${id}-${item.size}`} className="jt-item">
                <Link href={`/product/${item.product.slug}`} className="jt-item__photo" tabIndex={-1} aria-hidden="true"><ProductImage src={item.product.images?.[0]} alt="" sizes="112px" /></Link>
                <div>
                  <h2 className="jt-item__name"><Link href={`/product/${item.product.slug}`}>{item.product.name}</Link></h2>
                  <p>{item.product.variant ? `${item.product.variant}, ` : ""}size {item.size}</p>
                  <div className="jt-item__tools">
                    <div className="jt-qty" role="group" aria-label={`Quantity of ${item.product.name}`}>
                      <button type="button" aria-label="One less" disabled={item.quantity <= 1} onClick={() => decreaseQuantity(id, item.size)}><Minus size={15} /></button>
                      <span aria-live="polite">{item.quantity}</span>
                      <button type="button" aria-label="One more" disabled={item.quantity >= getItemLimit(item.product, item.size)} onClick={() => increaseQuantity(id, item.size)}><Plus size={15} /></button>
                    </div>
                    <button type="button" className="jt-icon-btn" aria-label={`Remove ${item.product.name}, size ${item.size}`} onClick={() => removeFromCart(id, item.size)}><Trash2 size={18} strokeWidth={1.7} /></button>
                  </div>
                  {itemProblem ? <p className="jt-error" role="alert">{itemProblem}</p> : null}
                </div>
                <span className="jt-item__total">{formatPrice(getProductSellingPrice(item.product) * item.quantity)}</span>
              </article>;
            })}
          </section>

          <section className="jt-cart__block" id="details" aria-labelledby="details-title">
            <h2 id="details-title">Where should we send it?</h2>
            <div className="jt-fields">
              {field("name", "Name", (props) => <input {...props} autoComplete="name" />, true)}
              {field("address", "Address", (props) => <textarea {...props} autoComplete="street-address" rows={3} placeholder="House, street, landmark, town" />, true)}
              {field("email", "Mail (optional)", (props) => <input {...props} type="email" inputMode="email" autoComplete="email" />)}
              {field("phone", "Phone", (props) => <input {...props} type="tel" inputMode="tel" autoComplete="tel" />, false, "We confirm your order on this WhatsApp number")}
              {field("pincode", "Pincode", (props) => <input {...props} inputMode="numeric" autoComplete="postal-code" maxLength={6} />)}
              {field("state", "State", (props) => <select {...props} autoComplete="address-level1"><option value="">Choose your state</option>{INDIAN_STATES.map((state) => <option key={state}>{state}</option>)}</select>)}
            </div>
          </section>
        </div>

        <aside className="jt-summary" aria-label="Order summary">
          <PaymentChoice subtotal={subtotal} settings={checkout} value={paymentMethod} onChange={setPaymentMethod} name="cart-payment" />
          <dl className="jt-rows">
            <div><dt>Subtotal</dt><dd>{formatPrice(quote.subtotal)}</dd></div>
            {quote.discount > 0 ? <div><dt>Prepaid offer</dt><dd>-{formatPrice(quote.discount)}</dd></div> : null}
            <div><dt>Shipping</dt><dd>{quote.shipping === 0 ? "Free" : formatPrice(quote.shipping)}</dd></div>
            <div className="is-total"><dt>Total</dt><dd>{formatPrice(quote.total)}</dd></div>
          </dl>
          {problem ? <p className="jt-error" role="alert" style={{ marginBottom: 14 }}>{problem}</p> : null}
          <button type="submit" className="jt-btn jt-btn--wide" disabled={sending || blocked}>{sending ? "Placing your order…" : "Order now"}</button>
          <p className="jt-note">You do not pay on this page. We check your size, then confirm the order with you on WhatsApp. Delivery takes {DELIVERY_TIME}.</p>
        </aside>
      </form>
    </div></main>
    <Footer />
  </>;
}
