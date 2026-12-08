/**
 * Catalog data service: loads raw data from a provider, then validates,
 * normalizes and applies visibility rules in one place.
 *
 * To add a REST API later: implement `CatalogProvider` (e.g. `providers/api.provider.ts`)
 * and return it from `createProvider()` when `dataSource === 'api'`.
 */
import type { CatalogData, CatalogProvider } from '../types/catalog'
import { CatalogDataError, selectVisible, validateCategories, validateProducts, validateSiteConfig } from '../utils/validation'
import { createJsonProvider, type Fetcher } from './providers/json.provider'

export interface ProviderOptions {
  dataSource: string
  dataPath: string
  fetcher: Fetcher
}

export function createProvider({ dataSource, dataPath, fetcher }: ProviderOptions): CatalogProvider {
  if (dataSource !== 'json') {
    // Only the JSON provider exists today. Fall back instead of breaking the site.
    console.warn(`[catalog] Data source "${dataSource}" is not implemented, using "json".`)
  }
  return createJsonProvider(fetcher, dataPath)
}

async function load<T>(label: string, task: () => Promise<T>): Promise<T> {
  try {
    return await task()
  }
  catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    throw new CatalogDataError(`Could not load ${label}: ${reason}`)
  }
}

export interface LoadOptions {
  /**
   * Optional check that a local image file exists. Used while prerendering so missing
   * images are replaced by the placeholder up front instead of failing in the browser.
   */
  imageExists?: (path: string) => Promise<boolean>
}

async function dropMissingImages(data: CatalogData, imageExists: (path: string) => Promise<boolean>): Promise<void> {
  const cache = new Map<string, Promise<boolean>>()
  const exists = (path: string) => {
    if (!cache.has(path)) cache.set(path, imageExists(path).catch(() => false))
    return cache.get(path)!
  }
  const issue = (source: 'site' | 'products', path: string, record?: string) =>
    data.issues.push({ source, record, message: `Image not found: ${path} (placeholder used)` })

  if (data.site.logo && !(await exists(data.site.logo))) {
    issue('site', data.site.logo)
    data.site.logo = null
  }
  if (data.site.seo.image && !(await exists(data.site.seo.image))) {
    issue('site', data.site.seo.image)
    data.site.seo.image = null
  }
  for (const product of data.products) {
    if (product.image && !(await exists(product.image))) {
      issue('products', product.image, product.id)
      product.image = null
    }
    const gallery: string[] = []
    for (const path of product.gallery) {
      if (await exists(path)) gallery.push(path)
      else issue('products', path, product.id)
    }
    product.gallery = gallery
  }
}

export async function loadCatalog(provider: CatalogProvider, options: LoadOptions = {}): Promise<CatalogData> {
  const [rawSite, rawCategories, rawProducts] = await Promise.all([
    load('site configuration', () => provider.getSiteConfig()),
    load('categories', () => provider.getCategories()),
    load('products', () => provider.getProducts()),
  ])

  const { site, issues: siteIssues } = validateSiteConfig(rawSite)
  const { categories, issues: categoryIssues } = validateCategories(rawCategories)
  const { products, issues: productIssues } = validateProducts(rawProducts, categories, site.currency)
  const visible = selectVisible(categories, products)

  const data: CatalogData = {
    site,
    categories: visible.categories,
    products: visible.products,
    issues: [...siteIssues, ...categoryIssues, ...productIssues],
  }
  if (options.imageExists) await dropMissingImages(data, options.imageExists)
  return data
}
