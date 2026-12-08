import { describe, expect, it } from 'vitest'
import {
  absoluteUrl,
  isSafeExternalUrl,
  isSafeLocalImagePath,
  isTelegramUrl,
  resolveProductContactUrl,
  supportsTelegramPrefill,
} from '~/utils/urls'

describe('isSafeExternalUrl', () => {
  it('accepts http(s) URLs', () => {
    expect(isSafeExternalUrl('https://www.facebook.com/ReanComputerKH09')).toBe(true)
    expect(isSafeExternalUrl('http://example.com')).toBe(true)
  })
  it('rejects unsafe protocols and malformed values', () => {
    for (const value of ['javascript:alert(1)', 'data:text/html,hi', 'ftp://x.com', '//example.com', '/relative', ' https://x.com', 'https://user:pass@x.com', '', null, 42]) {
      expect(isSafeExternalUrl(value)).toBe(false)
    }
  })
})

describe('isSafeLocalImagePath', () => {
  it('accepts local images under /images', () => {
    expect(isSafeLocalImagePath('/images/excel/stock-management.webp')).toBe(true)
    expect(isSafeLocalImagePath('/images/placeholder.webp')).toBe(true)
    expect(isSafeLocalImagePath('/images/brand/logo.SVG')).toBe(true)
  })
  it('rejects remote URLs, traversal and other extensions', () => {
    for (const value of ['https://cdn.example.com/a.webp', '/images/../secret.webp', '/images//a.webp', 'images/a.webp', '/data/site.json', '/images/a.gif', '/images/a.webp?x=1', null]) {
      expect(isSafeLocalImagePath(value)).toBe(false)
    }
  })
})

describe('Telegram links', () => {
  it('recognises https t.me links only', () => {
    expect(isTelegramUrl('https://t.me/reancomputer')).toBe(true)
    expect(isTelegramUrl('https://telegram.me/reancomputer')).toBe(true)
    expect(isTelegramUrl('http://t.me/reancomputer')).toBe(false)
    expect(isTelegramUrl('https://t.me/')).toBe(false)
    expect(isTelegramUrl('https://example.com/reancomputer')).toBe(false)
    expect(isTelegramUrl('tg://resolve?domain=x')).toBe(false)
  })

  it('supports a prefilled message only for public usernames', () => {
    expect(supportsTelegramPrefill('https://t.me/reancomputer')).toBe(true)
    expect(supportsTelegramPrefill('https://t.me/+AbCdEfGh')).toBe(false)
    expect(supportsTelegramPrefill('https://t.me/joinchat/abc')).toBe(false)
    expect(supportsTelegramPrefill('https://t.me/channel/123')).toBe(false)
    expect(supportsTelegramPrefill('https://t.me/abc')).toBe(false)
  })

  it('prefers the product link, then the global link, and adds the inquiry text when supported', () => {
    const url = resolveProductContactUrl(null, 'https://t.me/reancomputer', 'Stock Management System')
    expect(url).toBe('https://t.me/reancomputer?text=Hello%2C+I+am+interested+in+your+Stock+Management+System.+Could+you+provide+more+information%3F')

    expect(resolveProductContactUrl('https://t.me/+invite', 'https://t.me/reancomputer', 'X')).toBe('https://t.me/+invite')
    expect(resolveProductContactUrl('javascript:alert(1)', 'https://t.me/reancomputer', 'X')).toContain('https://t.me/reancomputer?text=')
  })

  it('returns null when no valid Telegram link is configured', () => {
    expect(resolveProductContactUrl(null, null, 'X')).toBeNull()
    expect(resolveProductContactUrl('https://example.com', 'https://facebook.com/x', 'X')).toBeNull()
  })
})

describe('absoluteUrl', () => {
  it('joins site URL and path', () => {
    expect(absoluteUrl('https://smemini.online', '/images/brand/og-image.webp')).toBe('https://smemini.online/images/brand/og-image.webp')
    expect(absoluteUrl('https://smemini.online/', '/')).toBe('https://smemini.online/')
  })
})
