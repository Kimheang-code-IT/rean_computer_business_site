<script setup lang="ts">
import type { Product } from '~/types/catalog'

const props = defineProps<{
  product: Product
  categoryName: string | null
  priority?: boolean
}>()

const emit = defineEmits<{ view: [product: Product] }>()

const { telegramUrl } = useSite()
const { locale, t } = useI18n()

const productName = computed(() => resolveText(props.product.name, locale.value))
const productFeatures = computed(() => resolveTextList(props.product.features, locale.value))
const contactUrl = computed(() => resolveProductContactUrl(props.product.contactUrl, telegramUrl.value, productName.value))

// YouTube video dialog: only embeddable (youtube.com / youtu.be) links open the player.
const videoOpen = ref(false)
const videoEmbedUrl = computed(() => youtubeEmbedUrl(props.product.videoUrl))

/** One badge per card: sold out > coming soon > sale. */
const badge = computed(() => {
  const product = props.product
  if (product.status === 'unavailable') {
    return { label: t('statusUnavailable'), class: 'bg-default text-default ring-1 ring-default' }
  }
  if (product.status === 'coming-soon') {
    return { label: t('statusComingSoon'), class: '' }
  }
  if (product.price !== null && product.originalPrice !== null && product.originalPrice > product.price) {
    return { label: t('sale'), class: '' }
  }
  return null
})
</script>

<template>
  <UCard
    as="article"
    :ui="{
      root: 'flex h-full flex-col overflow-hidden bg-default',
      header: 'p-0 sm:p-0',
      body: 'flex flex-1 flex-col gap-1 p-3 sm:p-3.5',
      footer: 'p-3 pt-0 sm:p-3.5 sm:pt-0 border-t-0 bg-default',
    }"
    :data-testid="`product-card-${product.slug}`"
  >
    <template #header>
      <div class="relative">
        <ProductImage
          :src="product.image"
          :alt="productName"
          :eager="priority"
          contain
        />
        <UBadge
          v-if="badge"
          color="neutral"
          variant="solid"
          size="sm"
          class="absolute start-2 top-2 px-1.5 py-0 text-[0.6rem] font-semibold uppercase tracking-wide"
          :class="badge.class"
        >
          {{ badge.label }}
        </UBadge>
        <!-- Category label, opposite corner of the status badge -->
        <UBadge
          v-if="categoryName"
          color="neutral"
          variant="subtle"
          size="sm"
          class="absolute end-2 top-2 px-1.5 py-0 text-[0.6rem] font-semibold uppercase tracking-wide"
        >
          {{ categoryName }}
        </UBadge>
      </div>
    </template>

    <h3 class="truncate text-sm font-semibold leading-relaxed text-highlighted">
      {{ productName }}
    </h3>

    <!-- Features from products.json; at most five, one line each. The dialog shows the full list. -->
    <ul
      v-if="productFeatures.length"
      class="space-y-1"
    >
      <li
        v-for="feature in productFeatures.slice(0, 5)"
        :key="feature"
        class="flex items-center gap-1.5 text-xs text-toned"
      >
        <UIcon
          name="i-lucide-check"
          class="size-3 shrink-0 text-primary"
          aria-hidden="true"
        />
        <span class="min-w-0 truncate">{{ feature }}</span>
      </li>
    </ul>

    <ProductPrice
      class="mt-auto pt-1.5"
      :price="product.price"
      :original-price="product.originalPrice"
      :currency="product.currency"
    />

    <template #footer>
      <div class="flex items-center gap-1.5">
        <UButton
          color="neutral"
          variant="outline"
          size="md"
          class="min-w-0 flex-1 justify-center"
          :aria-label="t('viewDetailsFor', { name: productName })"
          @click="emit('view', product)"
        >
          <span class="truncate">{{ t('viewDetails') }}</span>
        </UButton>
        <UTooltip
          v-if="videoEmbedUrl"
          :text="t('watchVideo')"
        >
          <UButton
            color="neutral"
            variant="outline"
            size="md"
            icon="i-lucide-play"
            class="size-8 shrink-0 justify-center p-0"
            :aria-label="t('watchVideo')"
            @click="videoOpen = true"
          />
        </UTooltip>
        <UTooltip
          v-if="contactUrl"
          :text="t('askTelegram')"
        >
          <UButton
            :to="contactUrl"
            target="_blank"
            rel="noopener noreferrer"
            icon="i-simple-icons-telegram"
            size="md"
            class="size-8 shrink-0 justify-center p-0 bg-telegram text-white hover:bg-telegram-hover focus-visible:outline-telegram"
            :aria-label="t('askTelegramAbout', { name: productName })"
          />
        </UTooltip>
      </div>
    </template>

    <!-- YouTube video dialog, opened from the play button -->
    <UModal
      v-model:open="videoOpen"
      :title="productName"
      :ui="{ content: 'w-[calc(100vw-2rem)]! max-w-3xl!', body: 'overflow-y-auto p-3 sm:p-5' }"
    >
      <template #body>
        <div
          v-if="videoEmbedUrl"
          class="aspect-video w-full overflow-hidden bg-black"
        >
          <iframe
            :src="videoEmbedUrl"
            :title="t('watchVideo')"
            class="size-full"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowfullscreen
            referrerpolicy="strict-origin-when-cross-origin"
          />
        </div>
      </template>
    </UModal>
  </UCard>
</template>
