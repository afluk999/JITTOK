import type { Order, OrderStatus } from "@/lib/orderService";

/*
 * Profit = what the customer pays, minus product, delivery, payment and
 * other costs. Costs saved on an order win over the shop-wide estimates.
 */
export type OrderCosts = { product: number; shipping: number; payment: number; other: number };

export type CostSettings = {
  unitCosts: Record<string, number>;
  shippingCost: number;
  codCharge: number;
  prepaidPercent: number;
};

export const defaultCostSettings: CostSettings = { unitCosts: {}, shippingCost: 0, codCharge: 0, prepaidPercent: 0 };

// Only orders you have confirmed are sales. "New" ones are still enquiries.
export const SALE_STATUSES: OrderStatus[] = ["confirmed", "processing", "shipped", "delivered"];

function positive(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

export function normaliseCostSettings(value: unknown): CostSettings {
  const data = value && typeof value === "object" ? (value as Partial<CostSettings>) : {};
  return {
    unitCosts: Object.fromEntries(
      Object.entries(data.unitCosts ?? {}).map(([id, cost]) => [id, positive(cost)]).filter(([, cost]) => cost !== 0),
    ) as Record<string, number>,
    shippingCost: positive(data.shippingCost),
    codCharge: positive(data.codCharge),
    prepaidPercent: Math.min(positive(data.prepaidPercent), 100),
  };
}

export function estimateCosts(order: Pick<Order, "items" | "total" | "paymentMethod">, settings: CostSettings): OrderCosts {
  const product = order.items.reduce((sum, item) => sum + (settings.unitCosts[item.productId] ?? 0) * item.quantity, 0);
  const payment = order.paymentMethod === "cod" ? settings.codCharge
    : order.paymentMethod === "prepaid" ? Math.round((order.total * settings.prepaidPercent) / 100) : 0;
  return { product, shipping: settings.shippingCost, payment, other: 0 };
}

export function getOrderCosts(order: Order, settings: CostSettings): OrderCosts {
  return order.costs ?? estimateCosts(order, settings);
}

export function getOrderProfit(order: Order, settings: CostSettings) {
  const costs = getOrderCosts(order, settings);
  return order.total - costs.product - costs.shipping - costs.payment - costs.other;
}

// True when the profit would look too high because a product cost is unknown.
export function isMissingProductCost(order: Order, settings: CostSettings) {
  if (order.costs) return order.costs.product <= 0;
  return order.items.some((item) => !settings.unitCosts[item.productId]);
}

export function summariseProfit(orders: Order[], settings: CostSettings) {
  const sales = orders.filter((order) => SALE_STATUSES.includes(order.status));
  const summary = { orders: sales.length, revenue: 0, discount: 0, product: 0, shipping: 0, payment: 0, other: 0, profit: 0, missingCosts: 0 };
  for (const order of sales) {
    const costs = getOrderCosts(order, settings);
    summary.revenue += order.total;
    summary.discount += order.discount ?? 0;
    summary.product += costs.product;
    summary.shipping += costs.shipping;
    summary.payment += costs.payment;
    summary.other += costs.other;
    summary.profit += getOrderProfit(order, settings);
    if (isMissingProductCost(order, settings)) summary.missingCosts += 1;
  }
  return summary;
}
