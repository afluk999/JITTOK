// Prices are shown one way everywhere: ₹999, or ₹1,299.50 when there are paise.
export function formatPrice(value: number) {
  const number = Number(value || 0);
  return `₹${number.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(number) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
