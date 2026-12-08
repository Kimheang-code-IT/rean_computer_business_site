/**
 * GET /llms.txt — a plain-text overview of the site for AI assistants.
 * Generated at build time (prerendered) from the validated catalog data only.
 * This is informational: there is no guarantee that AI systems read or honor it.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { resolveText } from '~/utils/localized'
import type { CatalogData } from '~/types/catalog'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const dataDir = config.catalogDataDir

  const read = async (name: string): Promise<unknown> => JSON.parse(await readFile(join(dataDir, name), 'utf8'))

  let catalog: CatalogData
  try {
    const [siteRaw, categoriesRaw, productsRaw] = await Promise.all([
      read('site.json'),
      read('categories.json'),
      read('products.json'),
    ])
    // Reuse the same validation as the page, so hidden/invalid records never appear.
    const { validateSiteConfig, validateCategories, validateProducts, selectVisible } = await import('~/utils/validation')
    const site = validateSiteConfig(siteRaw).site
    const categories = validateCategories(categoriesRaw).categories
    const products = validateProducts(productsRaw, categories, site.currency).products
    catalog = { site, ...selectVisible(categories, products), issues: [] }
  }
  catch {
    throw createError({ statusCode: 404, statusMessage: 'Catalog data unavailable' })
  }

  const base = config.public.siteUrl.replace(/\/+$/, '')
  const site = catalog.site
  const brand = site.nameKm ?? site.name
  const description = site.description ? resolveText(site.description, 'km') : ''
  const lines: string[] = []

  lines.push(`# ${brand} (Rean Computer)`)
  lines.push('')
  lines.push(`> ${description}`)
  lines.push('')
  lines.push(`Website: ${base}/ (single-page catalog; Khmer is the default language, English available via the language switch)`)
  lines.push('Currency: USD')
  lines.push('')
  lines.push('## Products')
  lines.push('')

  for (const product of catalog.products) {
    const name = resolveText(product.name, 'km')
    const englishName = resolveText(product.name, 'en')
    const title = englishName && englishName !== name ? `${name} / ${englishName}` : name
    const descriptionText = product.description ? resolveText(product.description, 'km') : ''
    const features = product.features.map(feature => resolveText(feature, 'km')).filter(Boolean)
    const category = catalog.categories.find(item => item.id === product.categoryId)
    const categoryName = category ? resolveText(category.name, 'km') : ''
    const price = product.price === null
      ? 'Contact for pricing'
      : product.price === 0
        ? 'Free'
        : `$${product.price} ${product.currency}`

    lines.push(`- [${title}](${base}/#${product.slug}): ${descriptionText}`)
    lines.push(`  - Category: ${categoryName}; Price: ${price}; Status: ${product.status.replace('-', ' ')}`)
    if (features.length > 0) lines.push(`  - Features: ${features.join('; ')}`)
  }

  lines.push('')
  lines.push('## Contact')
  lines.push('')
  for (const [network, url] of Object.entries(site.socials)) {
    if (url) lines.push(`- ${network.charAt(0).toUpperCase()}${network.slice(1)}: ${url}`)
  }
  if (site.region) lines.push(`- Region: ${site.region}`)

  setHeader(event, 'content-type', 'text/plain; charset=utf-8')
  setHeader(event, 'cache-control', 'public, max-age=0, must-revalidate')
  return lines.join('\n')
})
