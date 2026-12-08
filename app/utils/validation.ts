/**
 * Runtime validation and normalization for catalog data.
 *
 * - Structural problems (file is not an object/array, site has no name) throw,
 *   because the page cannot render meaningfully without them.
 * - Problems in a single record are reported as issues and that record (or just
 *   the bad optional field) is skipped, so one malformed product never breaks the site.
 */
import type { Category, LocalizedText, Product, SiteConfig, SocialLinks, ValidationIssue } from '../types/catalog'
import { PRODUCT_STATUSES } from '../types/catalog'
import { DEFAULT_CURRENCY, isValidCurrencyCode, isValidPrice } from './currency'
import { isSafeExternalUrl, isSafeLocalImagePath, isTelegramUrl } from './urls'

export class CatalogDataError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CatalogDataError'
  }
}

const ID_PATTERN = /^[\w-]+$/
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const ICON_PATTERN = /^i-[a-z0-9]+(?:-[a-z0-9]+)+$/
const FAVICON_PATTERN = /^\/(?:[\w-]+\/)*[\w-]+\.(?:ico|png|svg|webp)$/

type Raw = Record<string, unknown>

function isRecord(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function text(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function textList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map(text).filter((item): item is string => item !== null)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

class IssueCollector {
  readonly issues: ValidationIssue[] = []
  constructor(private readonly source: ValidationIssue['source']) {}
  add(message: string, record?: string) {
    this.issues.push({ source: this.source, record, message })
  }
}

/** Optional external URL: valid → kept, missing → null, invalid → null + issue. */
function optionalUrl(value: unknown, field: string, issues: IssueCollector, record?: string, check: (v: unknown) => boolean = isSafeExternalUrl): string | null {
  if (value === null || value === undefined || value === '') return null
  if (check(value)) return value as string
  issues.add(`Invalid ${field} URL ignored`, record)
  return null
}

/**
 * A localized `{ km, en }` text. Legacy plain strings are accepted and stored
 * as English (the last fallback), so single-language data still displays.
 * Optional fields with no usable language become `null` instead of `[object Object]`.
 */
function localizedText(value: unknown, options: { required?: boolean, field: string, issues: IssueCollector, record?: string }): LocalizedText | null {
  const { required = false, field, issues, record } = options

  if (value === null || value === undefined || value === '') {
    if (required) issues.add(`Missing "${field}"`, record)
    return null
  }

  if (typeof value === 'string') return { km: null, en: text(value) }

  if (!isRecord(value)) {
    if (required) issues.add(`Invalid "${field}" (must be a text or a { km, en } object)`, record)
    return null
  }

  const result: LocalizedText = { km: text(value.km), en: text(value.en) }
  if (result.km === null && result.en === null) {
    if (required) issues.add(`"${field}" has no usable translation`, record)
    return null
  }
  return result
}

function optionalImage(value: unknown, field: string, issues: IssueCollector, record?: string): string | null {
  if (value === null || value === undefined || value === '') return null
  if (isSafeLocalImagePath(value)) return value
  issues.add(`Invalid ${field} path ignored (must be a local /images/ file)`, record)
  return null
}

export function validateSiteConfig(raw: unknown): { site: SiteConfig, issues: ValidationIssue[] } {
  const issues = new IssueCollector('site')
  if (!isRecord(raw)) throw new CatalogDataError('site.json must contain an object')
  const name = text(raw.name)
  if (!name) throw new CatalogDataError('site.json is missing the required "name" field')

  let currency = DEFAULT_CURRENCY
  if (raw.currency !== undefined) {
    if (isValidCurrencyCode(raw.currency)) currency = raw.currency
    else issues.add(`Invalid currency "${String(raw.currency)}", using ${DEFAULT_CURRENCY}`)
  }

  const domain = isSafeExternalUrl(raw.domain) ? raw.domain : null
  if (!domain) issues.add('Missing or invalid "domain"')

  const rawSocials = isRecord(raw.socials) ? raw.socials : {}
  const socials: SocialLinks = {
    facebook: optionalUrl(rawSocials.facebook, 'Facebook', issues),
    telegram: optionalUrl(rawSocials.telegram, 'Telegram', issues, undefined, isTelegramUrl),
    tiktok: optionalUrl(rawSocials.tiktok, 'TikTok', issues),
    youtube: optionalUrl(rawSocials.youtube, 'YouTube', issues),
  }

  const description = localizedText(raw.description, { field: 'description', issues })
  const rawSeo = isRecord(raw.seo) ? raw.seo : {}
  let favicon: string | null = null
  if (raw.favicon !== undefined && raw.favicon !== null) {
    if (typeof raw.favicon === 'string' && FAVICON_PATTERN.test(raw.favicon)) favicon = raw.favicon
    else issues.add('Invalid favicon path ignored')
  }

  // SEO defaults fall back to the business name in both languages.
  const seoTitle = localizedText(rawSeo.title, { field: 'seo.title', issues })
    ?? { km: text(raw.nameKm) ?? name, en: name }
  const seoDescription = localizedText(rawSeo.description, { field: 'seo.description', issues })
    ?? description
    ?? { km: text(raw.nameKm) ?? name, en: name }

  const site: SiteConfig = {
    name,
    nameKm: text(raw.nameKm),
    slogan: localizedText(raw.slogan, { field: 'slogan', issues }),
    description,
    domain: domain ?? 'https://rean-computer.smemini.online',
    region: text(raw.region),
    logo: optionalImage(raw.logo, 'logo', issues),
    favicon,
    currency,
    socials,
    seo: {
      title: seoTitle,
      description: seoDescription,
      image: optionalImage(rawSeo.image, 'SEO image', issues),
    },
  }
  return { site, issues: issues.issues }
}

export function validateCategories(raw: unknown): { categories: Category[], issues: ValidationIssue[] } {
  const issues = new IssueCollector('categories')
  if (!Array.isArray(raw)) throw new CatalogDataError('categories.json must contain an array')
  const seen = new Set<string>()
  const categories: Category[] = []

  raw.forEach((item, index) => {
    const label = isRecord(item) && typeof item.id === 'string' ? item.id : `#${index}`
    if (!isRecord(item)) return issues.add('Category is not an object', label)
    const id = text(item.id)
    if (!id || !ID_PATTERN.test(id)) return issues.add('Missing or invalid "id"', label)
    if (seen.has(id)) return issues.add('Duplicate category id skipped', id)
    seen.add(id)
    // localizedText already reports a missing name; just stop here.
    const name = localizedText(item.name, { field: 'name', issues, record: id, required: true })
    if (!name) return
    if (typeof item.active !== 'boolean') return issues.add('Missing or invalid "active" (must be true or false)', id)

    let icon: string | null = null
    if (item.icon !== undefined && item.icon !== null) {
      if (typeof item.icon === 'string' && ICON_PATTERN.test(item.icon)) icon = item.icon
      else issues.add('Invalid icon name ignored', id)
    }
    let order = Number.MAX_SAFE_INTEGER
    if (isFiniteNumber(item.order)) order = item.order
    else issues.add('Missing or invalid "order", sorted last', id)

    categories.push({ id, name, icon, order, active: item.active })
  })

  return { categories, issues: issues.issues }
}

export function validateProducts(raw: unknown, categories: Category[], defaultCurrency: string = DEFAULT_CURRENCY): { products: Product[], issues: ValidationIssue[] } {
  const issues = new IssueCollector('products')
  if (!Array.isArray(raw)) throw new CatalogDataError('products.json must contain an array')
  const categoryIds = new Set(categories.map(category => category.id))
  const seenIds = new Set<string>()
  const seenSlugs = new Set<string>()
  const products: Product[] = []

  raw.forEach((item, index) => {
    const label = isRecord(item) && typeof item.id === 'string' ? item.id : `#${index}`
    if (!isRecord(item)) return issues.add('Product is not an object', label)

    const id = text(item.id)
    if (!id || !ID_PATTERN.test(id)) return issues.add('Missing or invalid "id"', label)
    if (seenIds.has(id)) return issues.add('Duplicate product id skipped', id)
    seenIds.add(id)

    const slug = text(item.slug)
    if (!slug || !SLUG_PATTERN.test(slug)) return issues.add('Missing or invalid "slug" (use lowercase-words-with-dashes)', id)
    if (seenSlugs.has(slug)) return issues.add(`Duplicate slug "${slug}" skipped`, id)
    seenSlugs.add(slug)

    const name = localizedText(item.name, { field: 'name', issues, record: id, required: true })
    if (!name) return

    const categoryId = text(item.categoryId)
    if (!categoryId || !categoryIds.has(categoryId)) return issues.add(`Unknown category "${String(item.categoryId)}"`, id)

    const status = item.status ?? 'available'
    if (!PRODUCT_STATUSES.includes(status as Product['status'])) return issues.add(`Unsupported status "${String(status)}"`, id)

    if (typeof item.active !== 'boolean') return issues.add('Missing or invalid "active" (must be true or false)', id)

    // Prices: null/missing = contact for pricing. Anything else must be a non-negative number.
    let price: number | null = null
    if (item.price !== null && item.price !== undefined) {
      if (!isValidPrice(item.price)) return issues.add(`Invalid price "${String(item.price)}" — product hidden to avoid showing a wrong price`, id)
      price = item.price
    }
    let originalPrice: number | null = null
    if (item.originalPrice !== null && item.originalPrice !== undefined) {
      if (isValidPrice(item.originalPrice)) originalPrice = item.originalPrice
      else issues.add(`Invalid originalPrice "${String(item.originalPrice)}" ignored`, id)
    }
    if (originalPrice !== null && price === null) {
      issues.add('originalPrice ignored because price is not set', id)
      originalPrice = null
    }

    let currency = defaultCurrency
    if (item.currency !== undefined && item.currency !== null) {
      if (!isValidCurrencyCode(item.currency)) return issues.add(`Invalid currency "${String(item.currency)}"`, id)
      currency = item.currency
    }

    let order = Number.MAX_SAFE_INTEGER
    if (isFiniteNumber(item.order)) order = item.order
    else issues.add('Missing or invalid "order", sorted last', id)

    const gallery: string[] = []
    if (Array.isArray(item.gallery)) {
      for (const path of item.gallery) {
        if (isSafeLocalImagePath(path)) gallery.push(path)
        else issues.add('Invalid gallery image path ignored', id)
      }
    }

    // Features: list of localized texts; items without any usable language are skipped.
    const features: LocalizedText[] = []
    if (Array.isArray(item.features)) {
      item.features.forEach((feature, featureIndex) => {
        const resolved = localizedText(feature, { field: `features[${featureIndex}]`, issues, record: id })
        if (resolved) features.push(resolved)
      })
    }
    else if (item.features !== undefined && item.features !== null) {
      issues.add('Invalid "features" (must be a list of texts)', id)
    }

    products.push({
      id,
      slug,
      categoryId,
      name,
      description: localizedText(item.description, { field: 'description', issues, record: id }),
      details: localizedText(item.details, { field: 'details', issues, record: id }),
      image: optionalImage(item.image, 'image', issues, id),
      gallery,
      price,
      originalPrice,
      currency,
      platform: text(item.platform),
      languages: textList(item.languages),
      features,
      demoUrl: optionalUrl(item.demoUrl, 'demo', issues, id),
      videoUrl: optionalUrl(item.videoUrl, 'video', issues, id),
      contactUrl: optionalUrl(item.contactUrl, 'Telegram contact', issues, id, isTelegramUrl),
      status: status as Product['status'],
      active: item.active,
      order,
    })
  })

  return { products, issues: issues.issues }
}

function byOrder<T extends { order: number }>(a: T, b: T): number {
  return a.order - b.order
}

/**
 * Applies visibility rules: only active products in active categories,
 * and only categories that have at least one visible product. Both sorted by order.
 */
export function selectVisible(categories: Category[], products: Product[]): { categories: Category[], products: Product[] } {
  const activeCategoryIds = new Set(categories.filter(category => category.active).map(category => category.id))
  const visibleProducts = products
    .filter(product => product.active && activeCategoryIds.has(product.categoryId))
    .sort(byOrder)
  const usedCategoryIds = new Set(visibleProducts.map(product => product.categoryId))
  const visibleCategories = categories
    .filter(category => category.active && usedCategoryIds.has(category.id))
    .sort(byOrder)
  return { categories: visibleCategories, products: visibleProducts }
}
