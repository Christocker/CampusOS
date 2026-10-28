/** Keep digits and at most one decimal point (max two decimal places). */
export function sanitizeDecimal(value: string): string {
  const cleaned = value.replace(/[^0-9.]/g, "");
  const dot = cleaned.indexOf(".");
  if (dot === -1) return cleaned;

  const whole = cleaned.slice(0, dot);
  const fraction = cleaned.slice(dot + 1).replace(/\./g, "").slice(0, 2);
  return `${whole}.${fraction}`;
}

/** Keep digits only, so quantities remain whole activity counts. */
export function sanitizeInteger(value: string, maxLength = 2): string {
  return value.replace(/\D/g, "").slice(0, maxLength);
}

export function formatNumber(value: number | null, digits = 2): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return value.toFixed(digits);
}

/** Rounded number without trailing zeros: 100, 2.5, 33.33. */
export function formatCompact(value: number, digits = 2): string {
  const factor = 10 ** digits;
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return String(rounded);
}

/** Percent labels read naturally: 10%, 2.5%, 33.33%. */
export function formatPercent(value: number, digits = 2): string {
  return `${formatCompact(value, digits)}%`;
}
