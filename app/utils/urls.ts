/**
 * URL helpers. Every external or image URL coming from data is validated here
 * before it reaches the DOM.
 */

const LOCAL_IMAGE_PATTERN = /^\/images\/(?:[\w-]+\/)*[\w.-]+\.(?:webp|png|jpe?g|svg|avif)$/i
const TELEGRAM_HOSTS = new Set(['t.me', 'telegram.me'])
/** Telegram path segments that are not public usernames (invites, share links, etc.). */
const TELEGRAM_RESERVED = new Set(['share', 'joinchat', 'addstickers', 'addemoji', 'proxy', 'socks', 'c', 's', 'iv', 'login', 'setlanguage', 'addtheme', 'invoice', 'boost', 'contact'])
const TELEGRAM_USERNAME = /^[a-z]\w{4,31}$/i

function parseUrl(value: string): URL | null {
  try {
    return new URL(value)
  }
  catch {
    return null
  }
}

/** Absolute http(s) URL with a host and no embedded credentials. */
export function isSafeExternalUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.trim() !== value || value.length === 0) return false
  const url = parseUrl(value)
  if (!url) return false
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false
  if (!url.hostname || url.username || url.password) return false
  return true
}

/** Returns the URL when it is a safe external URL, otherwise `null`. */
export function safeExternalUrl(value: unknown): string | null {
  return isSafeExternalUrl(value) ? value : null
}

/** Local image under `/images/` with an allowed extension and no traversal. */
export function isSafeLocalImagePath(value: unknown): value is string {
  return typeof value === 'string' && !value.includes('..') && !value.includes('//') && LOCAL_IMAGE_PATTERN.test(value)
}

export function isTelegramUrl(value: unknown): value is string {
  if (!isSafeExternalUrl(value)) return false
  const url = new URL(value)
  return url.protocol === 'https:' && TELEGRAM_HOSTS.has(url.hostname.toLowerCase()) && url.pathname.length > 1
}

/** Returns the URL when it is a valid https Telegram link, otherwise `null`. */
export function safeTelegramUrl(value: unknown): string | null {
  return isTelegramUrl(value) ? value : null
}

/**
 * True when the link points to a public username (t.me/<username>), which
 * accepts a `text` parameter to prefill (not send) a message.
 */
export function supportsTelegramPrefill(value: string): boolean {
  if (!isTelegramUrl(value)) return false
  const url = new URL(value)
  const segments = url.pathname.split('/').filter(Boolean)
  if (segments.length !== 1) return false
  const username = segments[0]!
  return !username.startsWith('+') && !TELEGRAM_RESERVED.has(username.toLowerCase()) && TELEGRAM_USERNAME.test(username)
}

export function buildProductInquiryMessage(productName: string): string {
  return `Hello, I am interested in your ${productName}. Could you provide more information?`
}

const YOUTUBE_EMBED_BASE = 'https://www.youtube-nocookie.com/embed/'

/**
 * Converts a YouTube watch/short/youtu.be link into a privacy-enhanced embed
 * URL. Returns `null` for other (non-embeddable) URLs.
 */
export function youtubeEmbedUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const url = parseUrl(value)
  if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:')) return null
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  let id: string | null = null
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    id = url.searchParams.get('v') ?? (url.pathname.startsWith('/shorts/') ? url.pathname.split('/')[2] ?? null : null)
  }
  else if (host === 'youtu.be') {
    id = url.pathname.split('/')[1] ?? null
  }
  // Only a plain video id is embedded (no slashes); ids are alphanumerics, dash or underscore.
  return id && /^[\w-]+$/.test(id) ? `${YOUTUBE_EMBED_BASE}${id}` : null
}

/**
 * Resolves the Telegram link for a product: the product's own contact link
 * first, then the global Telegram link. Adds a prefilled inquiry when supported.
 * Returns `null` when no valid Telegram link is configured.
 */
export function resolveProductContactUrl(productContactUrl: string | null, globalTelegramUrl: string | null, productName: string): string | null {
  const base = safeTelegramUrl(productContactUrl) ?? safeTelegramUrl(globalTelegramUrl)
  if (!base) return null
  if (!supportsTelegramPrefill(base)) return base
  const url = new URL(base)
  url.searchParams.set('text', buildProductInquiryMessage(productName))
  return url.toString()
}

/** Joins a site origin and a root-relative path into an absolute URL. */
export function absoluteUrl(siteUrl: string, path: string): string {
  return new URL(path, siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`).toString()
}
