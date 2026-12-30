"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Minus, Plus } from "lucide-react";
import Footer from "@/components/Footer";
import OrderTotals from "@/components/OrderTotals";
import PaymentChoice from "@/components/PaymentChoice";
import ProductImage from "@/components/ProductImage";
import { getItemLimit, getItemProblem, getProductId, useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format";
import { getProductSellingPrice } from "@/lib/productService";
import { useShopInfo } from "@/context/ShopInfoContext";

export default function CartPage() {
  const { deliveryTime } = useShopInfo();
  const { cartItems, cartCount, subtotal, quote, checkout, paymentMethod, setPaymentMethod, increaseQuantity, decreaseQuantity, removeFromCart, refreshCart } = useCart();

  useEffect(() => { void refreshCart().catch(() => {}); }, [refreshCart]);

  if (cartItems.length === 0) return <>
    <main className="jt jt-page"><div className="jt-wrap">
      <div className="jt-shop"><h1 className="jt-heading">Your cart</h1></div>
      <div className="jt-empty">
        <h2>Your cart is empty</h2><p>Add a style you like and it stays here until you are ready.</p>
        <Link href="/collections" className="jt-btn">Shop all styles</Link>
      </div>
    </div></main>
    <Footer />
  </>;

  const blocked = cartItems.some(getItemProblem);

  return <>
    <main className="jt jt-page"><div className="jt-wrap">
      <div className="jt-shop"><h1 className="jt-heading">Your cart</h1><p>{cartCount} {cartCount === 1 ? "item" : "items"}</p></div>
      <div className="jt-cart jt-cart--clean">
        <div>
          <section className="jt-cart__block" aria-label="Items">
            {cartItems.map((item) => {
              const id = getProductId(item.product);
              const itemProblem = getItemProblem(item);
              return <article key={`${id}-${item.size}`} className="jt-item">
                <Link href={`/product/${item.product.slug}`} className="jt-item__photo" tabIndex={-1} aria-hidden="true"><ProductImage src={item.product.images?.[0]} alt="" sizes="112px" /></Link>
                <div>
                  <h2 className="jt-item__name"><Link href={`/product/${item.product.slug}`}>{item.product.name}</Link></h2>
                  {item.product.variant ? <p>{item.product.variant}</p> : null}
                  <p>Size {item.size}</p>
                  <div className="jt-item__tools">
                    <div className="jt-qty" role="group" aria-label={`Quantity of ${item.product.name}`}>
                      <button type="button" aria-label="One less" disabled={item.quantity <= 1} onClick={() => decreaseQuantity(id, item.size)}><Minus size={15} /></button>
                      <span aria-live="polite">{item.quantity}</span>
                      <button type="button" aria-label="One more" disabled={item.quantity >= getItemLimit(item.product, item.size)} onClick={() => increaseQuantity(id, item.size)}><Plus size={15} /></button>
                    </div>
                    <button type="button" className="jt-item__remove" aria-label={`Remove ${item.product.name}, size ${item.size}`} onClick={() => removeFromCart(id, item.size)}>Remove</button>
                  </div>
                  {itemProblem ? <p className="jt-error" role="alert">{itemProblem}</p> : null}
                </div>
                <span className="jt-item__total">{formatPrice(getProductSellingPrice(item.product) * item.quantity)}</span>
              </article>;
            })}
          </section>
        </div>

        <aside className="jt-summary" aria-label="Order summary">
          <h2>Order summary</h2>
          <PaymentChoice subtotal={subtotal} settings={checkout} value={paymentMethod} onChange={setPaymentMethod} name="cart-payment" />
          <OrderTotals quote={quote} />
          {blocked ? <button type="button" className="jt-btn jt-btn--wide" disabled>Continue to checkout</button> : <Link href="/checkout" className="jt-btn jt-btn--wide">Continue to checkout</Link>}
          <p className="jt-note">Delivery in {deliveryTime}.</p>
        </aside>
      </div>
    </div></main>
    <Footer />
  </>;
}
