import type { CatalogProvider } from '../../types/catalog'

export type Fetcher = <T = unknown>(url: string) => Promise<T>

/**
 * Reads the catalog from the static JSON files in `public/data/`.
 * Returns raw data; validation happens in the catalog service.
 */
export function createJsonProvider(fetcher: Fetcher, basePath = '/data'): CatalogProvider {
  const base = basePath.replace(/\/+$/, '')
  return {
    getSiteConfig: () => fetcher(`${base}/site.json`),
    getCategories: () => fetcher(`${base}/categories.json`),
    getProducts: () => fetcher(`${base}/products.json`),
  }
}
