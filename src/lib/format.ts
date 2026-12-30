// 919207300901 is shown as +91 92073 00901.
export function formatPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length === 12 ? `+${digits.slice(0, 2)} ${digits.slice(2, 7)} ${digits.slice(7)}` : `+${digits}`;
}

// Prices are shown one way everywhere: ₹999, or ₹1,299.50 when there are paise.
export function formatPrice(value: number) {
  const number = Number(value || 0);
  return `₹${number.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(number) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
