/**
 * Price helpers. Prices are validated before they get here; these functions
 * still defend against bad input so nothing misleading is displayed.
 */

export const DEFAULT_CURRENCY = 'USD'

/** ISO 4217 style code that Intl accepts. */
export function isValidCurrencyCode(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[A-Z]{3}$/.test(value)) return false
  try {
    new Intl.NumberFormat('en-US', { style: 'currency', currency: value })
    return true
  }
  catch {
    return false
  }
}

export function isValidPrice(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

export function formatMoney(amount: number, currency: string = DEFAULT_CURRENCY): string {
  const code = isValidCurrencyCode(currency) ? currency : DEFAULT_CURRENCY
  const fractionDigits = Number.isInteger(amount) ? 0 : 2
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: code,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: 2,
  }).format(amount)
}

export type PriceKind = 'free' | 'contact' | 'paid'

export interface PriceDisplay {
  kind: PriceKind
  /** Main label: formatted price, "Free" or "Contact for pricing". */
  label: string
  /** Formatted original price, only when it exceeds the current price. */
  originalLabel: string | null
  /** Whole-number discount percentage, only when a real discount exists. */
  discountPercent: number | null
}

/** Discount percentage rounded to the nearest whole number, or `null` when not a valid discount. */
export function discountPercent(price: number | null, originalPrice: number | null): number | null {
  if (!isValidPrice(price) || !isValidPrice(originalPrice) || originalPrice <= price) return null
  const percent = Math.round(((originalPrice - price) / originalPrice) * 100)
  return percent > 0 ? percent : null
}

export function getPriceDisplay(price: number | null, originalPrice: number | null, currency: string = DEFAULT_CURRENCY): PriceDisplay {
  if (!isValidPrice(price)) {
    return { kind: 'contact', label: 'Contact for pricing', originalLabel: null, discountPercent: null }
  }
  const discount = discountPercent(price, originalPrice)
  const originalLabel = discount !== null ? formatMoney(originalPrice as number, currency) : null
  if (price === 0) {
    return { kind: 'free', label: 'Free', originalLabel, discountPercent: null }
  }
  return { kind: 'paid', label: formatMoney(price, currency), originalLabel, discountPercent: discount }
}
