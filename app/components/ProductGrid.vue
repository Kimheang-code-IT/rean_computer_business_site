<script setup lang="ts">
import type { Product } from '~/types/catalog'

defineProps<{
  products: Product[]
  loading: boolean
  categoryName: (id: string) => string | null
}>()

const emit = defineEmits<{ view: [product: Product] }>()

const { t } = useI18n()

const gridClass = 'grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-4'
</script>

<template>
  <UPageGrid
    v-if="loading"
    :class="gridClass"
    aria-hidden="true"
  >
    <div
      v-for="n in 8"
      :key="n"
      class="overflow-hidden rounded-md border border-default"
    >
      <USkeleton class="aspect-[4/3] w-full rounded-none" />
      <div class="space-y-2 p-2.5 sm:p-3">
        <USkeleton class="h-3.5 w-1/3 rounded-none" />
        <USkeleton class="h-3.5 w-full rounded-none" />
        <USkeleton class="h-3.5 w-2/3 rounded-none" />
        <USkeleton class="mt-3 h-7 w-full rounded-none" />
      </div>
    </div>
  </UPageGrid>

  <UEmpty
    v-else-if="products.length === 0"
    icon="i-lucide-package-open"
    :title="t('noProductsTitle')"
    :description="t('noProductsDescription')"
    variant="naked"
    class="py-16"
  />

  <UPageGrid
    v-else
    :class="gridClass"
  >
    <ProductCard
      v-for="(product, index) in products"
      :key="product.id"
      :product="product"
      :category-name="categoryName(product.categoryId)"
      :priority="index < 4"
      @view="emit('view', $event)"
    />
  </UPageGrid>
</template>
