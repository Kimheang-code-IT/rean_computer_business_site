import { describe, expect, it } from 'vitest'
import type { Category, Product, SiteConfig } from '~/types/catalog'
import { buildCatalogGraph } from '~/utils/seo'

const site: SiteConfig = {
  name: 'Rean Computer',
  nameKm: 'រៀនកុំព្យូទ័រ',
  slogan: null,
  description: { km: 'គំនុរ', en: 'Test description' },
  domain: 'https://rean-computer.smemini.online',
  region: 'Cambodia',
  logo: '/images/brand/logo.webp',
  favicon: null,
  currency: 'USD',
  socials: { facebook: 'https://www.facebook.com/x', telegram: 'https://t.me/x', tiktok: null, youtube: 'https://youtube.com/@x' },
  seo: { title: { en: 'T' }, description: { en: 'D' }, image: null },
}

const categories: Category[] = [
  { id: 'book', name: { en: 'Books' }, icon: null, order: 1, active: true },
  { id: 'course', name: { en: 'Courses' }, icon: null, order: 2, active: true },
  { id: 'excel', name: { en: 'Excel Templates' }, icon: null, order: 3, active: true },
]

const base = { slug: 'p', categoryId: 'excel', status: 'available' as const, active: true, order: 1, image: null, features: [], languages: [], demoUrl: null, videoUrl: null, contactUrl: null, platform: null, originalPrice: null, currency: 'USD' }

const products: Product[] = [
  { ...base, id: 'B1', categoryId: 'book', name: { km: 'សៀវភៅ', en: 'A Book' }, price: 0, languages: ['Khmer'] },
  { ...base, id: 'C1', slug: 'course', categoryId: 'course', name: { km: 'វគ្គសិក្សា' }, price: 20, status: 'coming-soon', videoUrl: 'https://www.youtube.com/watch?v=abc123' },
  { ...base, id: 'S1', slug: 'app', categoryId: 'excel', name: { en: 'App only' }, price: null, status: 'unavailable', platform: 'Microsoft Excel' },
]

const SITE_URL = 'https://rean-computer.smemini.online'

describe('buildCatalogGraph', () => {
  const graph = buildCatalogGraph({ site, categories, products, siteUrl: SITE_URL })
  const byType = (type: string) => graph.filter(node => node['@type'] === type)

  it('includes Organization with Khmer brand, alternateName, logo and social links', () => {
    const [organization] = byType('Organization')
    expect(organization).toMatchObject({
      name: 'រៀនកុំព្យូទ័រ',
      alternateName: 'Rean Computer',
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/images/brand/logo.webp`,
      description: 'គំនុរ',
      sameAs: ['https://www.facebook.com/x', 'https://t.me/x', 'https://youtube.com/@x'],
    })
  })

  it('includes WebSite and an ItemList referencing every product', () => {
    expect(byType('WebSite')).toHaveLength(1)
    const [list] = byType('ItemList')
    expect(list!.itemListElement).toHaveLength(3)
  })

  it('maps product schema types by category', () => {
    expect(byType('Book')).toHaveLength(1)
    expect(byType('Course')).toHaveLength(1)
    expect(byType('SoftwareApplication')).toHaveLength(1)
    const [application] = byType('SoftwareApplication')
    expect(application).toMatchObject({ applicationCategory: 'BusinessApplication', operatingSystem: 'Microsoft Excel' })
  })

  it('renders offers only for priced products with the right availability', () => {
    const [book] = byType('Book')
    expect((book as Record<string, unknown>).offers).toMatchObject({ price: 0, priceCurrency: 'USD', availability: 'https://schema.org/InStock' })
    const [course] = byType('Course')
    expect((course as Record<string, unknown>).offers).toMatchObject({ availability: 'https://schema.org/PreOrder' })
    // Unavailable product without a price gets no Offer at all.
    const [application] = byType('SoftwareApplication')
    expect((application as Record<string, unknown>).offers).toBeUndefined()
  })

  it('adds VideoObject only for products with a video URL', () => {
    const [course] = byType('Course')
    expect((course as Record<string, unknown>).video).toMatchObject({ '@type': 'VideoObject', 'contentUrl': 'https://www.youtube.com/watch?v=abc123' })
    const [book] = byType('Book')
    expect((book as Record<string, unknown>).video).toBeUndefined()
  })

  it('never invents ratings or review counts', () => {
    for (const node of graph) {
      expect(node).not.toHaveProperty('aggregateRating')
      expect(node).not.toHaveProperty('review')
    }
  })
})
