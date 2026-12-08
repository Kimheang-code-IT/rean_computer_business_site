import type { Category, Product } from '~/types/catalog'
import { createProvider, loadCatalog, type LoadOptions } from '~/services/catalog.service'
import type { Fetcher } from '~/services/providers/json.provider'
import { resolveText } from '~/utils/localized'

export const ALL_CATEGORY_ID = 'all'
const CATALOG_KEY = 'catalog'

/**
 * Single shared request for all catalog data. Every caller uses the same key,
 * so the JSON files are fetched once (at build time for the static site) and
 * reused from the payload on the client.
 */
export function useCatalogData() {
  const config = useRuntimeConfig()
  return useAsyncData(CATALOG_KEY, async () => {
    let fetcher: Fetcher = url => $fetch(url)
    let options: LoadOptions = {}
    if (import.meta.server) {
      // Prerendering: read the same public/data files from disk and verify image files exist.
      const { createPublicFileFetcher, createPublicFileExists } = await import('~/services/providers/public-file.reader')
      fetcher = createPublicFileFetcher(config.catalogDataDir)
      options = { imageExists: createPublicFileExists(config.catalogPublicDirs) }
    }
    const provider = createProvider({
      dataSource: config.public.dataSource,
      dataPath: config.public.dataPath,
      fetcher,
    })
    const data = await loadCatalog(provider, options)
    if (import.meta.server && data.issues.length > 0) {
      // Shown in the build log so data problems are visible before deploying.
      console.warn(`[catalog] ${data.issues.length} data issue(s):\n${data.issues.map(i => `  - ${i.source}${i.record ? ` [${i.record}]` : ''}: ${i.message}`).join('\n')}`)
    }
    return data
  })
}

export interface CategoryOption {
  id: string
  name: string
  icon: string | null
  count: number
}

export function useCatalog() {
  const { data, status, error, refresh } = useCatalogData()
  const { locale, t } = useI18n()
  const selectedCategoryId = useState<string>('catalog-category', () => ALL_CATEGORY_ID)

  /** True until data or an error is available (derived from data so it is correct during SSR too). */
  const loading = computed(() => !data.value && !error.value)
  const categories = computed<Category[]>(() => data.value?.categories ?? [])
  const products = computed<Product[]>(() => data.value?.products ?? [])

  const categoryById = computed(() => new Map(categories.value.map(category => [category.id, category])))

  /** Category name in the active language (falls back to Khmer, then English). */
  function categoryLabel(category: Category): string {
    return resolveText(category.name, locale.value)
  }

  /** "All" is generated here; the rest come from data, already sorted. */
  const categoryOptions = computed<CategoryOption[]>(() => {
    const counts = new Map<string, number>()
    for (const product of products.value) counts.set(product.categoryId, (counts.get(product.categoryId) ?? 0) + 1)
    return [
      { id: ALL_CATEGORY_ID, name: t('all'), icon: 'i-lucide-layout-grid', count: products.value.length },
      ...categories.value.map(category => ({ id: category.id, name: categoryLabel(category), icon: category.icon, count: counts.get(category.id) ?? 0 })),
    ]
  })

  const filteredProducts = computed<Product[]>(() => {
    const id = selectedCategoryId.value
    if (id === ALL_CATEGORY_ID || !categoryById.value.has(id)) return products.value
    return products.value.filter(product => product.categoryId === id)
  })

  function selectCategory(id: string) {
    selectedCategoryId.value = id === ALL_CATEGORY_ID || categoryById.value.has(id) ? id : ALL_CATEGORY_ID
  }

  function getCategory(id: string): Category | undefined {
    return categoryById.value.get(id)
  }

  /** Localized category name for a product id, or `null` when unknown. */
  function categoryName(id: string): string | null {
    const category = categoryById.value.get(id)
    return category ? categoryLabel(category) || null : null
  }

  return {
    status,
    loading,
    error,
    refresh,
    categories,
    products,
    categoryOptions,
    filteredProducts,
    selectedCategoryId: readonly(selectedCategoryId),
    selectCategory,
    getCategory,
    categoryName,
  }
}
