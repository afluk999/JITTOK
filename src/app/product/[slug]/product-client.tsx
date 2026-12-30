"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Heart, Minus, Plus, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import BuyNowOptions from "@/components/BuyNowOptions";
import Footer from "@/components/Footer";
import Modal from "@/components/Modal";
import Price from "@/components/Price";
import ProductBoxes from "@/components/ProductBoxes";
import ProductImage from "@/components/ProductImage";
import SizeChart from "@/components/SizeChart";
import SizePicker from "@/components/SizePicker";
import { getItemLimit, getProductId, useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { sizeCharts } from "@/data/sizeCharts";
import { getQuote, type PaymentMethod } from "@/lib/checkout";
import {
  getProductCollection, getProductDescription, getProductSellingPrice, getProductSizes, isProductSoldOut, type FirebaseProduct,
} from "@/lib/productService";
import { getSearchName } from "@/lib/seo";
import { DELIVERY_TIME } from "@/lib/site";
import { useShopInfo } from "@/context/ShopInfoContext";
import { productEnquiry, whatsappLink } from "@/lib/whatsapp";

const DEFAULT_SHIPPING_RETURNS = `Free shipping on prepaid orders. Cash on delivery is available on eligible pincodes. Delivery takes ${DELIVERY_TIME}. Size exchanges are accepted within 7 days of delivery, as long as the item is unworn and unwashed.`;
const DEFAULT_MATERIAL_CARE = "Machine wash cold with similar colours. Do not bleach. Tumble dry low or hang dry. Iron on low heat if needed, avoiding any printed graphics.";
const DEFAULT_SIZE_GUIDE = "If you are between sizes, choose the bigger one for a relaxed, oversized look.";

// Uses what is saved in admin, unless it is only a filler word or two.
function written(saved: string | undefined, fallback: string) {
  const text = saved?.trim() ?? "";
  return text.length >= 15 ? text : fallback;
}

export default function ProductPage({ initialProduct: product, suggestions, colours }: {
  initialProduct: FirebaseProduct; suggestions: FirebaseProduct[]; colours: { slug: string; name: string }[];
}) {
  const router = useRouter();
  const { addToCart, setCartQuantity, setPaymentMethod, checkout } = useCart();
  const { toggle, isWishlisted } = useWishlist();
  const { whatsappNumber } = useShopInfo();

  const sizes = getProductSizes(product);
  const [size, setSize] = useState(sizes.length === 1 ? sizes[0] : "");
  const [quantity, setQuantity] = useState(1);
  const [needsSize, setNeedsSize] = useState(false);
  const [added, setAdded] = useState(false);
  const [choosingPayment, setChoosingPayment] = useState(false);
  const [zoomed, setZoomed] = useState<number | null>(null);
  const [slide, setSlide] = useState(0);
  const [barVisible, setBarVisible] = useState(false);
  const actions = useRef<HTMLDivElement>(null);
  const sizeArea = useRef<HTMLDivElement>(null);

  const images = product.images ?? [];
  const soldOut = isProductSoldOut(product);
  const price = getProductSellingPrice(product);
  const limit = size ? getItemLimit(product, size) : product.stock;
  const collection = getProductCollection(product);
  const chart = sizeCharts.find((item) => item.slug === collection);
  const description = getProductDescription(product);
  const details = (product.productDetails ?? "").split("\n").map((line) => line.trim()).filter((line) => line.length > 3);
  const liked = isWishlisted(getProductId(product));
  const prepaidShipping = getQuote(price, "prepaid", checkout).shipping;

  // The phone buy bar appears once the main buttons have scrolled away.
  useEffect(() => {
    const target = actions.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setBarVisible(!entry.isIntersecting),
      // Everything below the screen counts as "in view", so only scrolling past the buttons shows the bar.
      { rootMargin: "0px 0px 100000px 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  function sizeChosen() {
    if (size) return true;
    setNeedsSize(true);
    sizeArea.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    return false;
  }

  function add() {
    if (!sizeChosen()) return;
    addToCart(product, size, quantity);
    setAdded(true);
  }

  function buyNow() {
    if (sizeChosen()) setChoosingPayment(true);
  }

  function startOrder(method: PaymentMethod) {
    setCartQuantity(product, size, quantity);
    setPaymentMethod(method);
    router.push("/checkout");
  }

  function moveZoom(step: number) {
    setZoomed((current) => current === null ? null : (current + step + images.length) % images.length);
  }

  function zoomKeys(event: KeyboardEvent) {
    if (event.key === "ArrowLeft") moveZoom(-1);
    if (event.key === "ArrowRight") moveZoom(1);
  }

  return <>
    <main className="jt jt-page">
      <div className="jt-wrap">
        <nav className="jt-crumbs" aria-label="Breadcrumb">
          <Link href="/collections">Collection</Link><span aria-hidden="true">/</span>
          {collection ? <><Link href={`/collections/${collection}`} style={{ textTransform: "capitalize" }}>{collection}</Link><span aria-hidden="true">/</span></> : null}
          <span>{product.name}</span>
        </nav>

        <div className="jt-product">
          <div className="jt-shots-frame">
            <div className="jt-shots" onScroll={(event) => setSlide(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}>
              {images.map((image, index) => (
                <button key={image + index} type="button" className="jt-shot" aria-label={`Open photo ${index + 1} of ${images.length}`} onClick={() => setZoomed(index)}>
                  <ProductImage src={image} alt={`${getSearchName(product)}${product.variant ? ` in ${product.variant}` : ""}, photo ${index + 1}`} sizes="(max-width: 980px) 100vw, 38vw"
                    loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : "auto"} />
                </button>
              ))}
            </div>
            {images.length > 1 ? <span className="jt-shots__count" aria-hidden="true">{Math.min(slide + 1, images.length)} / {images.length}</span> : null}
          </div>

          <div className="jt-buy">
            <div>
              <div className="jt-buy__top">
                <h1>{product.name}</h1>
                <button type="button" className="jt-icon-btn" aria-pressed={liked} aria-label={liked ? "Remove from saved items" : "Save this item"} onClick={() => toggle(getProductId(product))}>
                  <Heart size={21} strokeWidth={1.7} fill={liked ? "currentColor" : "none"} />
                </button>
              </div>
              {product.variant ? <p className="jt-buy__meta">{product.variant}</p> : null}
              {colours.length > 1 ? <nav className="jt-colours" aria-label="Colour">
                {colours.map(({ slug, name }) => <Link key={slug} href={`/product/${slug}`} replace scroll={false} className="jt-colour" data-colour={name.toLowerCase()} aria-current={slug === product.slug ? "page" : undefined}>{name}</Link>)}
              </nav> : null}
              <Price product={product} />
              {checkout.prepaidEnabled && prepaidShipping === 0 ? <p className="jt-buy__offer">Free shipping on prepaid</p> : null}
            </div>

            <div ref={sizeArea}>
              <p className="jt-buy__label"><span>Size</span><a href="#size-chart" className="jt-link">Size chart</a></p>
              <SizePicker product={product} value={size} disabled={soldOut} onChange={(next) => {
                setSize(next); setNeedsSize(false); setAdded(false);
                setQuantity((current) => Math.min(current, Math.max(1, getItemLimit(product, next))));
              }} />
              {needsSize ? <p className="jt-error" role="alert" style={{ marginTop: 10 }}>Choose a size first</p> : null}
              {size && limit > 0 && limit <= 3 ? <p className="jt-note">Only {limit} left in {size}</p> : null}
            </div>

            <div className="jt-buy__actions" ref={actions}>
              <div className="jt-buy__row">
                <div className="jt-qty" role="group" aria-label="Quantity">
                  <button type="button" aria-label="One less" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}><Minus size={15} /></button>
                  <span aria-live="polite">{quantity}</span>
                  <button type="button" aria-label="One more" disabled={quantity >= limit} onClick={() => setQuantity(quantity + 1)}><Plus size={15} /></button>
                </div>
                {added ? <Link href="/cart" className="jt-btn jt-btn--line">Added. View cart</Link>
                  : <button type="button" className="jt-btn jt-btn--line" disabled={soldOut} onClick={add}>{soldOut ? "Sold out" : "Add to cart"}</button>}
              </div>
              <button type="button" className="jt-btn" disabled={soldOut} onClick={buyNow}>Buy now</button>
              <a className="jt-buy__ask" href={whatsappLink(whatsappNumber, productEnquiry(product, size, price))} target="_blank" rel="noopener noreferrer">
                <FaWhatsapp size={18} aria-hidden="true" /> Ask or order on WhatsApp
              </a>
            </div>

            {description ? <p className="jt-buy__text">{description}</p> : null}

            <div className="jt-details">
              {details.length > 0 ? <details open><summary>Details</summary><div><ul>{details.map((line) => <li key={line}>{line}</li>)}</ul></div></details> : null}
              <details id="size-chart" open><summary>Size chart</summary><div>
                {chart ? <SizeChart chart={chart} selected={size} sizes={sizes} /> : written(product.sizeGuideText, DEFAULT_SIZE_GUIDE)}
              </div></details>
              <details><summary>Shipping and returns</summary><div>{written(product.shippingReturns, DEFAULT_SHIPPING_RETURNS)}</div></details>
              <details><summary>Material and care</summary><div>{written(product.materialCare, DEFAULT_MATERIAL_CARE)}</div></details>
            </div>
          </div>
        </div>

        {suggestions.length > 0 ? <section className="jt-more" aria-labelledby="more">
          <div className="jt-shop"><h2 id="more" className="jt-heading">You might also like</h2><Link href="/collections" className="jt-link">View all</Link></div>
          <ProductBoxes products={suggestions} />
        </section> : null}
      </div>
    </main>
    <Footer />

    <div className="jt jt-buybar" data-on={barVisible}>
      <div style={{ minWidth: 0 }}><strong>{product.name}{size ? `, ${size}` : ""}</strong><Price product={product} /></div>
      <button type="button" className="jt-btn" disabled={soldOut} onClick={buyNow}>{soldOut ? "Sold out" : "Buy now"}</button>
    </div>

    {choosingPayment ? <BuyNowOptions subtotal={price * quantity} settings={checkout} onChoose={startOrder} onClose={() => setChoosingPayment(false)} /> : null}

    {zoomed !== null ? <Modal label={`${product.name} photos`} className="jt-lightbox" onClose={() => setZoomed(null)}>
      <div onKeyDown={zoomKeys}>
        <ProductImage src={images[zoomed]} alt={`${product.name}, photo ${zoomed + 1} of ${images.length}`} width={1500} height={2000} sizes="100vw" />
        <button type="button" className="jt-icon-btn" style={{ top: 16, right: 16 }} aria-label="Close" onClick={() => setZoomed(null)}><X size={22} /></button>
        {images.length > 1 ? <>
          <button type="button" className="jt-icon-btn" style={{ left: 16, top: "50%" }} aria-label="Previous photo" onClick={() => moveZoom(-1)}><ChevronLeft size={24} /></button>
          <button type="button" className="jt-icon-btn" style={{ right: 16, top: "50%" }} aria-label="Next photo" onClick={() => moveZoom(1)}><ChevronRight size={24} /></button>
        </> : null}
      </div>
    </Modal> : null}
  </>;
}
