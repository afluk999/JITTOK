/*
 * Checkout prices and customer details.
 * Everything here is a plain function so the cart, the product page and the
 * tests all work out the same totals.
 */
export type PaymentMethod = "prepaid" | "cod";

export type CheckoutSettings = {
  prepaidEnabled: boolean;
  prepaidShipping: number;
  prepaidDiscountPercent: number;
  codEnabled: boolean;
  codShipping: number;
  // Shipping is free from this subtotal upwards, for both methods. 0 = never.
  freeShippingOver: number;
  // What delivery would normally cost. Shown as the saving when prepaid ships free.
  shippingValue: number;
};

export const defaultCheckoutSettings: CheckoutSettings = {
  prepaidEnabled: true,
  prepaidShipping: 0,
  prepaidDiscountPercent: 0,
  codEnabled: true,
  codShipping: 100,
  freeShippingOver: 0,
  shippingValue: 199,
};

function amount(value: unknown, fallback: number, maximum = 100000) {
  const parsed = typeof value === "number" ? value : Number.NaN;
  return Number.isFinite(parsed) ? Math.min(Math.max(parsed, 0), maximum) : fallback;
}

export function normaliseCheckoutSettings(value: unknown): CheckoutSettings {
  const data = value && typeof value === "object" ? (value as Partial<CheckoutSettings>) : {};
  const defaults = defaultCheckoutSettings;
  const settings = {
    prepaidEnabled: data.prepaidEnabled !== false,
    prepaidShipping: amount(data.prepaidShipping, defaults.prepaidShipping),
    prepaidDiscountPercent: amount(data.prepaidDiscountPercent, defaults.prepaidDiscountPercent, 90),
    codEnabled: data.codEnabled !== false,
    codShipping: amount(data.codShipping, defaults.codShipping),
    freeShippingOver: amount(data.freeShippingOver, defaults.freeShippingOver),
    shippingValue: amount(data.shippingValue, defaults.shippingValue),
  };
  // A shop with no payment method cannot take orders, so prepaid stays on.
  if (!settings.prepaidEnabled && !settings.codEnabled) settings.prepaidEnabled = true;
  return settings;
}

export function resolvePaymentMethod(wanted: PaymentMethod, settings: CheckoutSettings): PaymentMethod {
  if (wanted === "cod") return settings.codEnabled ? "cod" : "prepaid";
  return settings.prepaidEnabled ? "prepaid" : "cod";
}

export type Quote = { subtotal: number; discount: number; shipping: number; total: number };

export function getQuote(subtotal: number, method: PaymentMethod, settings: CheckoutSettings): Quote {
  if (subtotal <= 0) return { subtotal: 0, discount: 0, shipping: 0, total: 0 };
  const discount = method === "prepaid" ? Math.round((subtotal * settings.prepaidDiscountPercent) / 100) : 0;
  const free = settings.freeShippingOver > 0 && subtotal >= settings.freeShippingOver;
  const shipping = free ? 0 : method === "prepaid" ? settings.prepaidShipping : settings.codShipping;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}

export const paymentLabels: Record<PaymentMethod, string> = {
  prepaid: "Prepaid (UPI / bank transfer)",
  cod: "Cash on delivery",
};

export type CustomerDetails = {
  name: string;
  phone: string;
  altPhone: string;
  email: string;
  address: string;
  city: string;
  pincode: string;
  state: string;
};

export const emptyCustomer: CustomerDetails = { name: "", address: "", email: "", phone: "", altPhone: "", pincode: "", state: "", city: "" };

export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
  "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

// Accepts 98765 43210, 098765 43210 and +91 98765 43210. Returns 10 digits or "".
export function cleanIndianMobile(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : "";
}

export function validateCustomer(customer: CustomerDetails) {
  const errors: Partial<Record<keyof CustomerDetails, string>> = {};
  if (customer.name.trim().length < 2) errors.name = "Enter your full name";
  if (!cleanIndianMobile(customer.phone)) errors.phone = "Enter a 10-digit mobile number";
  if (customer.altPhone.trim()) {
    const other = cleanIndianMobile(customer.altPhone);
    if (!other) errors.altPhone = "Enter a 10-digit mobile number, or leave it empty";
    else if (other === cleanIndianMobile(customer.phone)) errors.altPhone = "Use a different number, or leave it empty";
  }
  if (customer.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) errors.email = "Check this email address";
  if (customer.address.trim().length < 10) errors.address = "Enter your house, street and area";
  if (!/^[1-9]\d{5}$/.test(customer.pincode.trim())) errors.pincode = "Enter a 6-digit pincode";
  if (customer.city.trim().length < 2) errors.city = "Enter your city or town";
  if (!INDIAN_STATES.includes(customer.state)) errors.state = "Choose your state";
  return errors;
}
