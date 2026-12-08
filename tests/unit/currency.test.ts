import { describe, expect, it } from 'vitest'
import { discountPercent, formatMoney, getPriceDisplay, isValidCurrencyCode, isValidPrice } from '~/utils/currency'

describe('isValidPrice', () => {
  it('accepts zero and positive finite numbers', () => {
    expect(isValidPrice(0)).toBe(true)
    expect(isValidPrice(9.99)).toBe(true)
  })
  it('rejects negative, non-finite and non-number values', () => {
    for (const value of [-1, Number.NaN, Number.POSITIVE_INFINITY, '10', null, undefined]) {
      expect(isValidPrice(value)).toBe(false)
    }
  })
})

describe('isValidCurrencyCode', () => {
  it('accepts ISO codes', () => {
    expect(isValidCurrencyCode('USD')).toBe(true)
    expect(isValidCurrencyCode('KHR')).toBe(true)
  })
  it('rejects malformed codes', () => {
    for (const value of ['usd', 'US', 'DOLLAR', '', 5, null]) expect(isValidCurrencyCode(value)).toBe(false)
  })
})

describe('formatMoney', () => {
  it('omits decimals for whole amounts and keeps two otherwise', () => {
    expect(formatMoney(15, 'USD')).toBe('$15')
    expect(formatMoney(9.5, 'USD')).toBe('$9.50')
  })
  it('falls back to USD for an invalid currency', () => {
    expect(formatMoney(10, 'XX')).toBe('$10')
  })
})

describe('discountPercent', () => {
  it('calculates a rounded percentage', () => {
    expect(discountPercent(15, 25)).toBe(40)
    expect(discountPercent(19.99, 29.99)).toBe(33)
  })
  it('returns null when there is no real discount', () => {
    expect(discountPercent(10, 10)).toBeNull()
    expect(discountPercent(10, 5)).toBeNull()
    expect(discountPercent(10, null)).toBeNull()
    expect(discountPercent(null, 10)).toBeNull()
    expect(discountPercent(-1, 10)).toBeNull()
  })
})

describe('getPriceDisplay', () => {
  it('shows "Contact for pricing" when price is null', () => {
    expect(getPriceDisplay(null, null, 'USD')).toEqual({ kind: 'contact', label: 'Contact for pricing', originalLabel: null, discountPercent: null })
  })
  it('shows "Free" for zero', () => {
    expect(getPriceDisplay(0, null, 'USD')).toMatchObject({ kind: 'free', label: 'Free', discountPercent: null })
  })
  it('shows original price and discount only when original exceeds price', () => {
    expect(getPriceDisplay(15, 25, 'USD')).toEqual({ kind: 'paid', label: '$15', originalLabel: '$25', discountPercent: 40 })
    expect(getPriceDisplay(15, 15, 'USD')).toEqual({ kind: 'paid', label: '$15', originalLabel: null, discountPercent: null })
  })
  it('never displays an invalid price', () => {
    expect(getPriceDisplay(-5 as number, null, 'USD').kind).toBe('contact')
  })
})
