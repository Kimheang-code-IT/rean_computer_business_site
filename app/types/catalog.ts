/**
 * Centralized catalog types shared by the data layer and the UI.
 * Presentation components depend on these types only, never on the data source.
 */

export type ProductStatus = 'available' | 'coming-soon' | 'unavailable'

export const PRODUCT_STATUSES: readonly ProductStatus[] = ['available', 'coming-soon', 'unavailable']

/**
 * A text in the site languages. Each language is optional; the display
 * resolver falls back to Khmer (the default language), then English.
 */
export interface LocalizedText {
  km?: string | null
  en?: string | null
}

export interface SocialLinks {
  facebook: string | null
  telegram: string | null
  tiktok: string | null
  youtube: string | null
}

export interface SeoConfig {
  title: LocalizedText
  description: LocalizedText
  image: string | null
}

export interface SiteConfig {
  /** Legal/business name in English (used for URLs, structured data `alternateName`). */
  name: string
  /** Brand name in Khmer, always shown in the tab, header and footer. */
  nameKm: string | null
  slogan: LocalizedText | null
  description: LocalizedText | null
  domain: string
  /** Country/region shown in the footer, e.g. "Cambodia". */
  region: string | null
  logo: string | null
  favicon: string | null
  currency: string
  socials: SocialLinks
  seo: SeoConfig
}

export interface Category {
  id: string
  name: LocalizedText
  icon: string | null
  order: number
  active: boolean
}

export interface Product {
  id: string
  slug: string
  categoryId: string
  name: LocalizedText
  description: LocalizedText | null
  details: LocalizedText | null
  image: string | null
  gallery: string[]
  /** `null` means "contact for pricing", `0` means free. */
  price: number | null
  originalPrice: number | null
  currency: string
  /** Displayed as-is (product language availability is not translated). */
  platform: string | null
  /** The languages the purchased product actually supports — never translated. */
  languages: string[]
  features: LocalizedText[]
  demoUrl: string | null
  videoUrl: string | null
  contactUrl: string | null
  status: ProductStatus
  active: boolean
  order: number
}

/** A problem found while validating data. Invalid records are skipped, not rendered. */
export interface ValidationIssue {
  source: 'site' | 'categories' | 'products'
  record?: string
  message: string
}

export interface CatalogData {
  site: SiteConfig
  /** Active categories that contain at least one visible product, sorted by order. */
  categories: Category[]
  /** Active, valid products in active categories, sorted by order. */
  products: Product[]
  issues: ValidationIssue[]
}

/**
 * Data source contract. The local JSON provider implements it today;
 * a REST API provider can implement the same interface later.
 * Providers return raw (unvalidated) data — validation happens in the service.
 */
export interface CatalogProvider {
  getSiteConfig(): Promise<unknown>
  getCategories(): Promise<unknown>
  getProducts(): Promise<unknown>
}
