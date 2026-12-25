"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import Footer from "@/components/Footer";
import OrderTotals from "@/components/OrderTotals";
import PaymentChoice from "@/components/PaymentChoice";
import ProductImage from "@/components/ProductImage";
import { getItemLimit, getItemProblem, getProductId, useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format";
import { getProductSellingPrice } from "@/lib/productService";
import { DELIVERY_TIME } from "@/lib/site";

export default function CartPage() {
  const { cartItems, subtotal, quote, checkout, paymentMethod, setPaymentMethod, increaseQuantity, decreaseQuantity, removeFromCart, refreshCart } = useCart();

  useEffect(() => { void refreshCart().catch(() => {}); }, [refreshCart]);

  if (cartItems.length === 0) return <>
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
      <div className="jt-cart">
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
        </div>

        <aside className="jt-summary" aria-label="Order summary">
          <PaymentChoice subtotal={subtotal} settings={checkout} value={paymentMethod} onChange={setPaymentMethod} name="cart-payment" />
          <OrderTotals quote={quote} />
          {blocked ? <button type="button" className="jt-btn jt-btn--wide" disabled>Checkout</button> : <Link href="/checkout" className="jt-btn jt-btn--wide">Checkout</Link>}
          <p className="jt-note">Delivery takes {DELIVERY_TIME}.</p>
        </aside>
      </div>
    </div></main>
    <Footer />
  </>;
}
