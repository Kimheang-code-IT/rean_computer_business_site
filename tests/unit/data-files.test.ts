/**
 * Validates the real JSON files in public/data. Fails CI when an edit introduces
 * an invalid record, a duplicate, a broken category link or a missing image.
 */
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { validateCategories, validateProducts, validateSiteConfig } from '~/utils/validation'

const publicDir = fileURLToPath(new URL('../../public', import.meta.url))
const read = (name: string): unknown => JSON.parse(readFileSync(`${publicDir}/data/${name}`, 'utf8'))
const imageExists = (path: string) => existsSync(`${publicDir}${path}`)

describe('public/data', () => {
  const { site, issues: siteIssues } = validateSiteConfig(read('site.json'))
  const { categories, issues: categoryIssues } = validateCategories(read('categories.json'))
  const rawProducts = read('products.json') as unknown[]
  const { products, issues: productIssues } = validateProducts(rawProducts, categories, site.currency)

  it('site.json is valid', () => {
    expect(siteIssues).toEqual([])
    expect(site.domain).toBe('https://rean-computer.smemini.online')
  })

  it('categories.json is valid', () => {
    expect(categoryIssues).toEqual([])
    expect(categories.length).toBeGreaterThan(0)
  })

  it('products.json is valid and every record passed validation', () => {
    expect(productIssues).toEqual([])
    expect(products).toHaveLength(rawProducts.length)
  })

  it('brand images and the placeholder exist', () => {
    for (const path of [site.logo, site.seo.image, '/images/placeholder.webp']) {
      if (path) expect(imageExists(path), path).toBe(true)
    }
  })

  it('every active product image exists', () => {
    const missing = products
      .filter(product => product.active)
      .flatMap(product => [product.image, ...product.gallery])
      .filter((path): path is string => Boolean(path) && !imageExists(path!))
    expect(missing).toEqual([])
  })
})
