<script setup lang="ts">
import type { Product } from '~/types/catalog'

const config = useRuntimeConfig()
// Wait for the shared catalog request so the prerendered HTML contains the products.
const { data: catalog } = await useCatalogData()
const { site } = useSite()
const { t, locale } = useI18n()
const {
  loading,
  error,
  refresh,
  categoryOptions,
  filteredProducts,
  selectedCategoryId,
  selectCategory,
  categoryName,
} = useCatalog()

// Product details modal
const selectedProduct = ref<Product | null>(null)
const detailOpen = ref(false)
function openProduct(product: Product) {
  selectedProduct.value = product
  detailOpen.value = true
}

// SEO — all values come from site.json, URLs are made absolute with the production site URL.
const siteUrl = config.public.siteUrl
const canonical = absoluteUrl(siteUrl, '/')
const ogImage = computed(() => (site.value?.seo.image ? absoluteUrl(siteUrl, site.value.seo.image) : undefined))
// Brand identity: the Khmer name is always used in the tab and social cards.
const brandName = computed(() => site.value?.nameKm ?? site.value?.name ?? '')
const seoDescription = computed(() => site.value ? resolveText(site.value.seo.description, locale.value) : undefined)

useSeoMeta({
  // The Khmer brand name is the site-wide brand title (tab, Open Graph, Twitter).
  title: () => brandName.value,
  description: () => seoDescription.value,
  ogTitle: () => brandName.value,
  ogDescription: () => seoDescription.value,
  ogImage: () => ogImage.value,
  ogImageAlt: () => brandName.value,
  ogUrl: canonical,
  ogType: 'website',
  ogSiteName: () => brandName.value,
  twitterCard: 'summary_large_image',
  twitterTitle: () => brandName.value,
  twitterDescription: () => seoDescription.value,
  twitterImage: () => ogImage.value,
  robots: config.public.indexable ? 'index, follow' : 'noindex, nofollow',
})

useHead({
  link: [
    { rel: 'canonical', href: canonical },
    // The local brand logo is the favicon; .ico remains as a fallback for older browsers.
    { rel: 'icon', href: () => site.value?.favicon ?? '/favicon.ico' },
    { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
  ],
  meta: [
    // Optional site-verification tags, provided via environment variables only.
    ...(config.public.bingSiteVerification
      ? [{ name: 'msvalidate.01', content: config.public.bingSiteVerification }]
      : []),
    ...(config.public.googleSiteVerification
      ? [{ name: 'google-site-verification', content: config.public.googleSiteVerification }]
      : []),
  ],
  script: [
    {
      type: 'application/ld+json',
      // Structured data from site.json / categories.json / products.json — no invented facts.
      innerHTML: () => (catalog.value
        ? JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': buildCatalogGraph({
              site: catalog.value.site,
              categories: catalog.value.categories,
              products: catalog.value.products,
              siteUrl,
            }),
          }).replace(/</g, '\\u003c')
        : ''),
    },
  ],
})
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <AppHeader />

    <!-- min-h-0 + flex-1: footer sits at the bottom of the viewport when there are few products. -->
    <UMain class="min-h-0 flex-1">
      <UContainer class="py-6 sm:py-8 lg:py-10">
        <section aria-labelledby="catalog-heading">
          <!-- Visually hidden: keeps one page heading for screen readers and search engines. -->
          <h1
            id="catalog-heading"
            class="sr-only"
          >
            {{ t('productsHeading', { name: brandName }) }}
          </h1>

          <UAlert
            v-if="error"
            color="error"
            variant="subtle"
            icon="i-lucide-circle-alert"
            :title="t('errorTitle')"
            :description="t('errorDescription')"
            :actions="[{ label: t('tryAgain'), icon: 'i-lucide-rotate-cw', color: 'error', variant: 'outline', onClick: () => refresh() }]"
            class="mb-6"
            data-testid="catalog-error"
          />

          <template v-else>
            <!-- Mobile / tablet: filters stay in the bottom navigation bar. The header shows them on large screens. -->
            <div
              v-if="!loading && categoryOptions.length > 1"
              class="lg:hidden"
            >
              <ProductFilter
                :options="categoryOptions"
                :selected="selectedCategoryId"
                placement="bottom"
                @select="selectCategory"
              />
            </div>

            <ProductGrid
              :products="filteredProducts"
              :loading="loading"
              :category-name="categoryName"
              @view="openProduct"
            />
          </template>
        </section>
      </UContainer>
    </UMain>

    <AppFooter />
    <TelegramButton />

    <!-- Lazy: modal + carousel code loads only when a product is first opened. -->
    <LazyProductDetail
      v-if="selectedProduct"
      v-model:open="detailOpen"
      :product="selectedProduct"
    />
  </div>
</template>
