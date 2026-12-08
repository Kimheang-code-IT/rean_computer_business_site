import { describe, expect, it } from 'vitest'
import type { Category } from '~/types/catalog'
import { CatalogDataError, selectVisible, validateCategories, validateProducts, validateSiteConfig } from '~/utils/validation'

const baseProduct = { id: 'P1', slug: 'p-one', categoryId: 'excel', name: { en: 'Product One' }, status: 'available', active: true, order: 1 }
const categories: Category[] = [
  { id: 'excel', name: { en: 'Excel Templates' }, icon: 'i-lucide-file-spreadsheet', order: 2, active: true },
  { id: 'book', name: { en: 'Books' }, icon: null, order: 1, active: true },
  { id: 'system', name: { en: 'Systems' }, icon: null, order: 3, active: false },
]

describe('validateSiteConfig', () => {
  it('normalizes a valid config and keeps null socials hidden', () => {
    const { site, issues } = validateSiteConfig({
      name: ' Rean Computer ',
      domain: 'https://smemini.online',
      currency: 'USD',
      logo: '/images/brand/logo.webp',
      socials: { facebook: 'https://www.facebook.com/ReanComputerKH09', telegram: null },
      seo: { title: 'T', description: 'D', image: '/images/brand/og-image.webp' },
    })
    expect(issues).toEqual([])
    expect(site.name).toBe('Rean Computer')
    expect(site.socials).toEqual({ facebook: 'https://www.facebook.com/ReanComputerKH09', telegram: null, tiktok: null, youtube: null })
  })

  it('drops unsafe URLs, non-Telegram telegram links and remote images with issues', () => {
    const { site, issues } = validateSiteConfig({
      name: 'X',
      domain: 'https://smemini.online',
      logo: 'https://remote.example.com/logo.png',
      socials: { facebook: 'javascript:alert(1)', telegram: 'https://example.com/chat', youtube: 'https://youtube.com/@x' },
    })
    expect(site.logo).toBeNull()
    expect(site.socials.facebook).toBeNull()
    expect(site.socials.telegram).toBeNull()
    expect(site.socials.youtube).toBe('https://youtube.com/@x')
    expect(issues).toHaveLength(3)
  })

  it('falls back to USD for invalid currency and defaults SEO fields', () => {
    const { site, issues } = validateSiteConfig({ name: 'X', domain: 'https://smemini.online', currency: 'dollars', description: 'Desc' })
    expect(site.currency).toBe('USD')
    expect(site.seo).toEqual({ title: { km: 'X', en: 'X' }, description: { km: null, en: 'Desc' }, image: null })
    expect(issues.some(issue => issue.message.includes('currency'))).toBe(true)
  })

  it('throws on structurally invalid data', () => {
    expect(() => validateSiteConfig(null)).toThrow(CatalogDataError)
    expect(() => validateSiteConfig([])).toThrow(CatalogDataError)
    expect(() => validateSiteConfig('<html>')).toThrow(CatalogDataError)
    expect(() => validateSiteConfig({ name: '' })).toThrow(/name/)
  })
})

describe('validateCategories', () => {
  it('stores legacy plain names as English and localized objects as given', () => {
    const { categories: result } = validateCategories([
      { id: 'legacy', name: 'Legacy Name', order: 1, active: true },
      { id: 'bi', name: { km: 'ខ្មែរ', en: 'English' }, order: 2, active: true },
      { id: 'kmonly', name: { km: 'តែខ្មែរ' }, order: 3, active: true },
    ])
    expect(result[0]!.name).toEqual({ km: null, en: 'Legacy Name' })
    expect(result[1]!.name).toEqual({ km: 'ខ្មែរ', en: 'English' })
    expect(result[2]!.name).toEqual({ km: 'តែខ្មែរ', en: null })
  })

  it('skips duplicates and invalid records, keeps valid ones', () => {
    const { categories: result, issues } = validateCategories([
      { id: 'book', name: 'Books', icon: 'i-lucide-book-open', order: 1, active: true },
      { id: 'book', name: 'Dup', order: 2, active: true },
      { id: 'bad id!', name: 'Bad', order: 3, active: true },
      { id: 'noname', order: 4, active: true },
      { id: 'noactive', name: 'No active', order: 5 },
      { id: 'badicon', name: 'Bad icon', icon: '<svg>', order: 6, active: true },
      'string',
    ])
    expect(result.map(c => c.id)).toEqual(['book', 'badicon'])
    expect(result[1]!.icon).toBeNull()
    expect(issues).toHaveLength(6)
  })

  it('throws when the file is not an array', () => {
    expect(() => validateCategories({})).toThrow(CatalogDataError)
  })
})

describe('validateProducts', () => {
  it('stores legacy plain names as English and drops features without any translation', () => {
    const { products, issues } = validateProducts([{
      ...baseProduct,
      features: [{ km: 'ខ្មែរ', en: 'English' }, { km: '', en: '' }, 'legacy'],
    }], categories)
    expect(products).toHaveLength(1)
    expect(products[0]!.features).toEqual([{ km: 'ខ្មែរ', en: 'English' }, { km: null, en: 'legacy' }])
    expect(issues).toEqual([])
  })

  it('normalizes optional fields to safe defaults', () => {
    const { products, issues } = validateProducts([baseProduct], categories, 'USD')
    expect(issues).toEqual([])
    expect(products[0]).toMatchObject({
      description: null, details: null, image: null, gallery: [], price: null, originalPrice: null,
      currency: 'USD', platform: null, languages: [], features: [], demoUrl: null, videoUrl: null, contactUrl: null,
    })
  })

  it('rejects duplicate ids and slugs, unknown categories and unsupported statuses', () => {
    const { products, issues } = validateProducts([
      baseProduct,
      { ...baseProduct, slug: 'other' },
      { ...baseProduct, id: 'P2' },
      { ...baseProduct, id: 'P3', slug: 'p-three', categoryId: 'missing' },
      { ...baseProduct, id: 'P4', slug: 'p-four', status: 'sold-out' },
      { ...baseProduct, id: 'P5', slug: 'Bad Slug' },
    ], categories)
    expect(products.map(p => p.id)).toEqual(['P1'])
    expect(issues).toHaveLength(5)
  })

  it('hides products with negative or invalid prices but keeps zero and null', () => {
    const { products } = validateProducts([
      { ...baseProduct, id: 'free', slug: 'free', price: 0 },
      { ...baseProduct, id: 'contact', slug: 'contact', price: null },
      { ...baseProduct, id: 'neg', slug: 'neg', price: -1 },
      { ...baseProduct, id: 'str', slug: 'str', price: '10' },
    ], categories)
    expect(products.map(p => p.id)).toEqual(['free', 'contact'])
  })

  it('ignores invalid original prices and unsafe URLs/images', () => {
    const { products, issues } = validateProducts([{
      ...baseProduct,
      price: 10,
      originalPrice: -3,
      image: 'https://remote.example.com/a.webp',
      gallery: ['/images/a.webp', '../etc/passwd', 'https://x.com/b.png'],
      demoUrl: 'javascript:alert(1)',
      videoUrl: 'https://www.youtube.com/watch?v=1',
      contactUrl: 'https://example.com',
    }], categories)
    expect(products[0]).toMatchObject({
      originalPrice: null, image: null, gallery: ['/images/a.webp'], demoUrl: null,
      videoUrl: 'https://www.youtube.com/watch?v=1', contactUrl: null,
    })
    expect(issues).toHaveLength(6)
  })

  it('rejects products with an invalid currency', () => {
    const { products } = validateProducts([{ ...baseProduct, price: 5, currency: 'XYZ1' }], categories)
    expect(products).toHaveLength(0)
  })

  it('throws when the file is not an array', () => {
    expect(() => validateProducts(null, categories)).toThrow(CatalogDataError)
  })
})

describe('selectVisible', () => {
  it('keeps active products in active categories, hides empty categories, sorts by order', () => {
    const { products } = validateProducts([
      { ...baseProduct, id: 'b', slug: 'b', order: 2 },
      { ...baseProduct, id: 'a', slug: 'a', order: 1 },
      { ...baseProduct, id: 'hidden', slug: 'hidden', active: false },
      { ...baseProduct, id: 'sys', slug: 'sys', categoryId: 'system' },
    ], categories)
    const visible = selectVisible(categories, products)
    expect(visible.products.map(p => p.id)).toEqual(['a', 'b'])
    expect(visible.categories.map(c => c.id)).toEqual(['excel'])
  })

  it('handles an empty catalog', () => {
    expect(selectVisible(categories, [])).toEqual({ categories: [], products: [] })
  })
})
