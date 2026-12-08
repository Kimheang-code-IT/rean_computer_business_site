/**
 * Builds JSON-LD structured data (schema.org @graph) from the validated
 * catalog data. Only facts from site.json / categories.json / products.json
 * are used — no invented ratings, reviews or statistics.
 *
 * Text is rendered in the site's default language (Khmer) with the English
 * business name as alternateName, matching the prerendered HTML.
 */
import type { Category, Product, SiteConfig } from '~/types/catalog'
import { resolveText } from '~/utils/localized'
import { absoluteUrl } from '~/utils/urls'

const SCHEMA = 'https://schema.org/'

/** Maps a product's own language names to BCP-47 tags (displayed as-is in data). */
const LANGUAGE_TAGS: Record<string, string> = { khmer: 'km', english: 'en' }

function productType(categoryId: string): 'Book' | 'Course' | 'SoftwareApplication' {
  if (categoryId === 'book') return 'Book'
  if (categoryId === 'course') return 'Course'
  return 'SoftwareApplication'
}

function availabilitySchema(status: Product['status']): string | null {
  switch (status) {
    case 'available': return `${SCHEMA}InStock`
    case 'coming-soon': return `${SCHEMA}PreOrder`
    default: return `${SCHEMA}OutOfStock`
  }
}

export function buildCatalogGraph(options: {
  site: SiteConfig
  categories: Category[]
  products: Product[]
  siteUrl: string
}): Array<Record<string, unknown>> {
  const { site, categories, products, siteUrl } = options
  const base = siteUrl.replace(/\/+$/, '')
  const brand = site.nameKm ?? site.name
  const socialUrls = Object.values(site.socials).filter((url): url is string => Boolean(url))
  const categoryById = new Map(categories.map(category => [category.id, category]))
  const pageUrl = `${base}/`

  const organization: Record<string, unknown> = {
    '@type': 'Organization',
    '@id': `${base}/#organization`,
    'name': brand,
    ...(site.name ? { alternateName: site.name } : {}),
    'url': pageUrl,
    ...(site.logo ? { logo: absoluteUrl(base, site.logo) } : {}),
    ...(site.description ? { description: resolveText(site.description, 'km') } : {}),
    ...(socialUrls.length ? { sameAs: socialUrls } : {}),
  }

  const website: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': `${base}/#website`,
    'name': brand,
    'url': pageUrl,
    'inLanguage': 'km',
    'publisher': { '@id': `${base}/#organization` },
  }

  const productNodes: Array<Record<string, unknown>> = []
  const listItems: Array<Record<string, unknown>> = []

  for (const [index, product] of products.entries()) {
    const name = resolveText(product.name, 'km')
    const description = product.description ? resolveText(product.description, 'km') : undefined
    const productId = `${base}/#${product.slug}`
    const category = categoryById.get(product.categoryId)

    const node: Record<string, unknown> = {
      '@type': productType(product.categoryId),
      '@id': productId,
      name,
      ...(description ? { description } : {}),
      ...(product.image ? { image: absoluteUrl(base, product.image) } : {}),
      'sku': product.id,
      ...(category ? { category: resolveText(category.name, 'km') } : {}),
      'url': pageUrl,
    }

    if (product.status !== 'unavailable' && product.price !== null) {
      node.offers = {
        '@type': 'Offer',
        'price': product.price,
        'priceCurrency': product.currency,
        'availability': availabilitySchema(product.status),
        'url': pageUrl,
      }
    }

    if (product.features.length > 0) {
      node.additionalProperty = product.features.map(feature => ({
        '@type': 'PropertyValue',
        'name': 'Feature',
        'value': resolveText(feature, 'km'),
      }))
    }

    const languages = product.languages
      .map(language => LANGUAGE_TAGS[language.toLowerCase()])
      .filter((tag): tag is string => Boolean(tag))
    if (languages.length > 0) node.inLanguage = languages

    if (productType(product.categoryId) === 'SoftwareApplication') {
      node.applicationCategory = 'BusinessApplication'
      if (product.platform) node.operatingSystem = product.platform
    }

    if (product.videoUrl) {
      node.video = {
        '@type': 'VideoObject',
        name,
        ...(product.image ? { thumbnailUrl: absoluteUrl(base, product.image) } : {}),
        'contentUrl': product.videoUrl,
      }
    }

    productNodes.push(node)
    listItems.push({
      '@type': 'ListItem',
      'position': index + 1,
      'item': { '@id': productId, name },
    })
  }

  const itemList: Record<string, unknown> = {
    '@type': 'ItemList',
    '@id': `${base}/#products`,
    'name': brand,
    'itemListElement': listItems,
  }

  return [organization, website, itemList, ...productNodes]
}
