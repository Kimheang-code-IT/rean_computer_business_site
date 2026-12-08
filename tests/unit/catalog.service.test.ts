import { describe, expect, it, vi } from 'vitest'
import { createProvider, loadCatalog } from '~/services/catalog.service'
import { createJsonProvider } from '~/services/providers/json.provider'
import type { CatalogProvider } from '~/types/catalog'

const site = { name: 'Rean Computer', domain: 'https://smemini.online', currency: 'USD', socials: {} }
const categories = [
  { id: 'excel', name: 'Excel Templates', icon: 'i-lucide-file-spreadsheet', order: 2, active: true },
  { id: 'book', name: 'Books', icon: 'i-lucide-book-open', order: 1, active: true },
]
const products = [
  { id: 'P2', slug: 'two', categoryId: 'excel', name: 'Two', image: '/images/excel/two.webp', gallery: ['/images/excel/missing.webp'], price: 5, status: 'available', active: true, order: 2 },
  { id: 'P1', slug: 'one', categoryId: 'book', name: 'One', price: 0, status: 'available', active: true, order: 1 },
  { id: 'P3', slug: 'three', categoryId: 'excel', name: 'Three', price: -1, status: 'available', active: true, order: 3 },
]

function provider(overrides: Partial<CatalogProvider> = {}): CatalogProvider {
  return {
    getSiteConfig: async () => site,
    getCategories: async () => categories,
    getProducts: async () => products,
    ...overrides,
  }
}

describe('createJsonProvider', () => {
  it('requests the three JSON files from the data path', async () => {
    const fetcher = vi.fn(async (url: string) => url)
    const json = createJsonProvider(fetcher as never, '/data/')
    await json.getSiteConfig()
    await json.getCategories()
    await json.getProducts()
    expect(fetcher.mock.calls.map(call => call[0])).toEqual(['/data/site.json', '/data/categories.json', '/data/products.json'])
  })
})

describe('createProvider', () => {
  it('falls back to JSON for unimplemented data sources', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const fetcher = vi.fn(async () => [])
    await createProvider({ dataSource: 'api', dataPath: '/data', fetcher: fetcher as never }).getProducts()
    expect(fetcher).toHaveBeenCalledWith('/data/products.json')
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })
})

describe('loadCatalog', () => {
  it('validates, filters and sorts in one pass', async () => {
    const data = await loadCatalog(provider())
    expect(data.site.name).toBe('Rean Computer')
    expect(data.categories.map(c => c.id)).toEqual(['book', 'excel'])
    expect(data.products.map(p => p.id)).toEqual(['P1', 'P2'])
    expect(data.issues).toHaveLength(1)
  })

  it('replaces missing images when an existence check is provided', async () => {
    const data = await loadCatalog(provider(), { imageExists: async path => path === '/images/excel/two.webp' })
    const two = data.products.find(p => p.id === 'P2')!
    expect(two.image).toBe('/images/excel/two.webp')
    expect(two.gallery).toEqual([])
    expect(data.issues.some(issue => issue.message.includes('missing.webp'))).toBe(true)
  })

  it('reports network failures with a clear error', async () => {
    await expect(loadCatalog(provider({ getProducts: async () => {
      throw new Error('[GET] "/data/products.json": 404')
    } }))).rejects.toThrow(/Could not load products/)
  })

  it('rejects files with invalid JSON (served as text)', async () => {
    await expect(loadCatalog(provider({ getCategories: async () => '{ not json' }))).rejects.toThrow(/categories.json must contain an array/)
  })
})
