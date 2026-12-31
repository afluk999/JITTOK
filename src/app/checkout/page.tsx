"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import Footer from "@/components/Footer";
import OrderTotals from "@/components/OrderTotals";
import PaymentChoice from "@/components/PaymentChoice";
import ProductImage from "@/components/ProductImage";
import { getItemLimit, getItemProblem, getProductId, useCart, type CartItem } from "@/context/CartContext";
import { cleanIndianMobile, emptyCustomer, getQuote, INDIAN_STATES, validateCustomer, type CustomerDetails } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";
import { createOrder, generateOrderReference } from "@/lib/orderService";
import { getProductSellingPrice, getProductSizes } from "@/lib/productService";
import { rememberOrder } from "@/lib/recentOrders";
import { useShopInfo } from "@/context/ShopInfoContext";
import { orderRequest } from "@/lib/whatsapp";

const SAVE_TIMEOUT = 8000;

export default function CheckoutPage() {
  const router = useRouter();
  const { deliveryTime } = useShopInfo();
  const { cartItems, subtotal, quote, checkout, paymentMethod, setPaymentMethod, increaseQuantity, decreaseQuantity, changeSize, removeFromCart, clearCart, refreshCart } = useCart();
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
    const details = { ...customer, name: customer.name.trim(), phone: cleanIndianMobile(customer.phone), altPhone: cleanIndianMobile(customer.altPhone), city: customer.city.trim(), email: customer.email.trim(), address: customer.address.trim(), pincode: customer.pincode.trim() };
    const items = fresh.map(({ product, size, quantity }) => ({
      productId: getProductId(product), productName: product.name, variant: product.variant || "Standard", slug: product.slug,
      size, quantity, unitPrice: getProductSellingPrice(product), lineTotal: getProductSellingPrice(product) * quantity,
    }));

    // If saving fails or is slow, the WhatsApp message still carries the whole order.
    const saved = await Promise.race([
      createOrder({
        orderReference, items, ...finalQuote, paymentMethod, customerEmail: details.email, customerName: details.name,
        customerPhone: details.phone, deliveryAddress: [details.address, `${details.city}, ${details.state}`, details.altPhone && `Alternate phone: ${details.altPhone}`].filter(Boolean).join("\n"), pincode: details.pincode, source: "cart",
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
      <h1 className="jt-heading">Checkout</h1>
      <div className="jt-empty" style={{ marginTop: 34 }}>
        <h2>Nothing to check out yet</h2><p>Pick a shirt and a size first.</p>
        <Link href="/collections" className="jt-btn">Shop the collection</Link>
      </div>
    </div></main>
    <Footer />
  </>;

  const blocked = cartItems.some(getItemProblem);

  return <>
    <main className="jt jt-page"><div className="jt-wrap">
      <h1 className="jt-heading">Checkout</h1>
      <form className="jt-cart" onSubmit={(event) => void placeOrder(event)} noValidate>
        <section aria-labelledby="details-title">
          <h2 id="details-title">Your details</h2>
          <div className="jt-fields">
            {field("name", "Full name", (props) => <input {...props} autoComplete="name" />, true)}
            {field("address", "Complete address", (props) => <textarea {...props} autoComplete="street-address" rows={3} placeholder="House, street, area, landmark" />, true)}
            {field("email", "Email address (optional)", (props) => <input {...props} type="email" inputMode="email" autoComplete="email" />, true, "We email you when your order is confirmed, shipped and delivered")}
            {field("phone", "Phone number", (props) => <input {...props} type="tel" inputMode="tel" autoComplete="tel" />, false, "We confirm your order on this WhatsApp number")}
            {field("altPhone", "Alternate phone number (optional)", (props) => <input {...props} type="tel" inputMode="tel" autoComplete="off" />, false, "The courier can try this one too")}
            {field("pincode", "PIN code", (props) => <input {...props} inputMode="numeric" autoComplete="postal-code" maxLength={6} />)}
            {field("city", "City", (props) => <input {...props} autoComplete="address-level2" />)}
            {field("state", "State", (props) => <select {...props} autoComplete="address-level1"><option value="">Choose your state</option>{INDIAN_STATES.map((state) => <option key={state}>{state}</option>)}</select>, true)}
          </div>
        </section>

        <aside className="jt-summary" aria-labelledby="summary-title">
          <h2 id="summary-title">Your order</h2>
          {cartItems.map((item) => {
            const id = getProductId(item.product);
            const itemProblem = getItemProblem(item);
            return <article key={`${id}-${item.size}`} className="jt-pick">
              <div className="jt-pick__photo"><ProductImage src={item.product.images?.[0]} alt="" sizes="84px" /></div>
              <div>
                <div className="jt-pick__top"><h3>{item.product.name}</h3><span>{formatPrice(getProductSellingPrice(item.product) * item.quantity)}</span></div>
                {item.product.variant ? <p>{item.product.variant}</p> : null}
                <div className="jt-pick__tools">
                  <select className="jt-select" aria-label={`Size of ${item.product.name}`} value={item.size} onChange={(event) => changeSize(id, item.size, event.target.value)}>
                    {getProductSizes(item.product).map((size) => <option key={size} value={size} disabled={getItemLimit(item.product, size) <= 0}>Size {size}</option>)}
                  </select>
                  <div className="jt-qty" role="group" aria-label={`Quantity of ${item.product.name}`}>
                    <button type="button" aria-label="One less" disabled={item.quantity <= 1} onClick={() => decreaseQuantity(id, item.size)}><Minus size={15} /></button>
                    <span aria-live="polite">{item.quantity}</span>
                    <button type="button" aria-label="One more" disabled={item.quantity >= getItemLimit(item.product, item.size)} onClick={() => increaseQuantity(id, item.size)}><Plus size={15} /></button>
                  </div>
                  {cartItems.length > 1 || itemProblem ? <button type="button" className="jt-link" onClick={() => removeFromCart(id, item.size)}>Remove</button> : null}
                </div>
                {itemProblem ? <p className="jt-error" role="alert">{itemProblem}</p> : null}
              </div>
            </article>;
          })}
          <PaymentChoice subtotal={subtotal} settings={checkout} value={paymentMethod} onChange={setPaymentMethod} name="checkout-payment" />
          <OrderTotals quote={quote} />
          {problem ? <p className="jt-error" role="alert" style={{ marginBottom: 14 }}>{problem}</p> : null}
          <button type="submit" className="jt-btn jt-btn--wide jt-btn--big" disabled={sending || blocked}>{sending ? "Placing your order…" : "Order now"}</button>
          <p className="jt-note">You do not pay on this page. We check your size, then confirm the order with you on WhatsApp. Delivery takes {deliveryTime}.</p>
          <p className="jt-note">By ordering you agree to our <Link href="/terms" target="_blank">terms</Link> and <Link href="/privacy" target="_blank">privacy page</Link>.</p>
        </aside>
      </form>
    </div></main>
    <Footer />
  </>;
}
