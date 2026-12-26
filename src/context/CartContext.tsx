"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  getQuote,
  resolvePaymentMethod,
  type CheckoutSettings,
  type PaymentMethod,
  type Quote,
} from "@/lib/checkout";
import { useShopInfo } from "@/context/ShopInfoContext";
import { getHomeContent } from "@/lib/contentService";
import {
  type FirebaseProduct,
  getProductSellingPrice,
  getPublicProducts,
  isProductSoldOut,
} from "@/lib/productService";

export type CartItem = {
  product: FirebaseProduct;
  size: string;
  quantity: number;
};

type CartContextType = {
  cartItems: CartItem[];
  cartCount: number;
  subtotal: number;
  checkout: CheckoutSettings;
  paymentMethod: PaymentMethod;
  setPaymentMethod: (method: PaymentMethod) => void;
  quote: Quote;
  addToCart: (product: FirebaseProduct, size: string, quantity?: number) => void;
  increaseQuantity: (productId: string, size: string) => void;
  decreaseQuantity: (productId: string, size: string) => void;
  removeFromCart: (productId: string, size: string) => void;
  clearCart: () => void;
  // Puts exactly this many in the cart, so pressing Buy now twice does not double the order.
  setCartQuantity: (product: FirebaseProduct, size: string, quantity: number) => void;
  // Brings saved items up to date with today's prices, photos and stock.
  changeSize: (productId: string, from: string, to: string) => void;
  refreshCart: () => Promise<CartItem[]>;
};

const CartContext = createContext<CartContextType | null>(null);

const STORAGE_KEY = "jittok-cart";
const PAYMENT_KEY = "jittok-payment";

// How many of this size can still be ordered.
export function getItemLimit(product: FirebaseProduct, size: string) {
  if (isProductSoldOut(product)) return 0;
  const sizeStock = product.sizeStock?.[size];
  return typeof sizeStock === "number" ? Math.min(sizeStock, product.stock) : product.stock;
}

// What is stopping this item from being ordered, or "" when nothing is.
export function getItemProblem(item: CartItem) {
  const limit = getItemLimit(item.product, item.size);
  if (limit <= 0) return "Sold out. Remove it to continue.";
  if (item.quantity > limit) return `Only ${limit} left. Lower the quantity to continue.`;
  return "";
}

export function getProductId(product: FirebaseProduct): string {
  // Firebase products use `id`, but fall back to slug just in case
  // an item was saved before `id` was consistently present.
  return product.id ?? product.slug;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [mounted, setMounted] = useState(false);
  const [checkout, setCheckout] = useState<CheckoutSettings>(useShopInfo().checkout);
  const [wantedPayment, setWantedPayment] = useState<PaymentMethod>("prepaid");

  useEffect(() => {
    setMounted(true);

    try {
      const savedCart = localStorage.getItem(STORAGE_KEY);
      if (savedCart) {
        setCartItems(JSON.parse(savedCart));
      }
      if (localStorage.getItem(PAYMENT_KEY) === "cod") setWantedPayment("cod");
    } catch {
      setCartItems([]);
    }
  }, []);

  function setPaymentMethod(method: PaymentMethod) {
    setWantedPayment(method);
    localStorage.setItem(PAYMENT_KEY, method);
  }

  function setCartQuantity(product: FirebaseProduct, size: string, quantity: number) {
    const productId = getProductId(product);
    setCartItems((prev) => [
      ...prev.filter((item) => !(getProductId(item.product) === productId && item.size === size)),
      { product, size, quantity },
    ]);
  }

  // Moves an item to another size, joining it with that size if it is already in the cart.
  function changeSize(productId: string, from: string, to: string) {
    if (from === to) return;
    setCartItems((prev) => {
      const moving = prev.find((item) => getProductId(item.product) === productId && item.size === from);
      if (!moving) return prev;
      const already = prev.find((item) => getProductId(item.product) === productId && item.size === to);
      return prev.filter((item) => item !== already)
        .map((item) => item === moving ? { ...item, size: to, quantity: item.quantity + (already?.quantity ?? 0) } : item);
    });
  }

  const refreshCart = useCallback(async () => {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]") as CartItem[];
    if (saved.length === 0) return saved;
    void getHomeContent().then((content) => setCheckout(content.checkout)).catch(() => {});
    const products = await getPublicProducts();
    const fresh = saved.map((item) => {
      const product = products.find((candidate) => getProductId(candidate) === getProductId(item.product));
      // A product taken off the site stays visible in the cart, marked sold out.
      return { ...item, product: product ?? { ...item.product, status: "sold-out" as const, stock: 0 } };
    });
    setCartItems(fresh);
    return fresh;
  }, []);

  useEffect(() => {
    if (!mounted) return;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(cartItems));

    // Keeps the Navbar cart badge in sync across the app.
    window.dispatchEvent(new Event("cart-updated"));
  }, [cartItems, mounted]);

  function addToCart(product: FirebaseProduct, size: string, quantity = 1) {
    const productId = getProductId(product);

    setCartItems((prev) => {
      const existingItem = prev.find(
        (item) => getProductId(item.product) === productId && item.size === size
      );

      if (existingItem) {
        return prev.map((item) =>
          getProductId(item.product) === productId && item.size === size
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }

      return [...prev, { product, size, quantity }];
    });
  }

  function increaseQuantity(productId: string, size: string) {
    setCartItems((prev) =>
      prev.map((item) =>
        getProductId(item.product) === productId && item.size === size
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  }

  function decreaseQuantity(productId: string, size: string) {
    setCartItems((prev) =>
      prev.map((item) =>
        getProductId(item.product) === productId && item.size === size
          ? { ...item, quantity: Math.max(1, item.quantity - 1) }
          : item
      )
    );
  }

  function removeFromCart(productId: string, size: string) {
    setCartItems((prev) =>
      prev.filter(
        (item) => !(getProductId(item.product) === productId && item.size === size)
      )
    );
  }

  function clearCart() {
    setCartItems([]);
  }

  const cartCount = useMemo(() => {
    return cartItems.reduce((total, item) => total + item.quantity, 0);
  }, [cartItems]);

  const subtotal = useMemo(() => {
    return cartItems.reduce(
      (total, item) =>
        total + getProductSellingPrice(item.product) * item.quantity,
      0
    );
  }, [cartItems]);

  const paymentMethod = resolvePaymentMethod(wantedPayment, checkout);
  const quote = getQuote(subtotal, paymentMethod, checkout);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        subtotal,
        checkout,
        paymentMethod,
        setPaymentMethod,
        quote,
        addToCart,
        increaseQuantity,
        decreaseQuantity,
        removeFromCart,
        clearCart,
        setCartQuantity,
        changeSize,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}