/**
 * Formats a number with comma thousands and dot decimals.
 * Example: 1,100,000.00
 */
export function fmt(value: unknown, decimals = 2): string {
  const n = typeof value === "number" ? value : parseFloat(String(value ?? 0));
  if (!Number.isFinite(n)) return "0." + "0".repeat(decimals);
  return n.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
