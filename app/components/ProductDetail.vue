<script setup lang="ts">
import type { Product } from '~/types/catalog'

const props = defineProps<{
  product: Product | null
}>()

const open = defineModel<boolean>('open', { default: false })

const { telegramUrl } = useSite()
const { locale, t } = useI18n()

const productName = computed(() => props.product ? resolveText(props.product.name, locale.value) : '')
const productFeatures = computed(() => props.product ? resolveTextList(props.product.features, locale.value) : [])
const productDescription = computed(() => {
  if (!props.product) return null
  const source = props.product.details ?? props.product.description
  return source ? resolveText(source, locale.value) : null
})

const images = computed(() => {
  if (!props.product) return []
  const list = [props.product.image, ...props.product.gallery].filter((src): src is string => Boolean(src))
  return list.length > 0 ? [...new Set(list)] : [null]
})
const contactUrl = computed(() => props.product ? resolveProductContactUrl(props.product.contactUrl, telegramUrl.value, productName.value) : null)
const status = computed(() => props.product ? getStatusDisplay(props.product.status) : null)
</script>

<template>
  <UModal
    v-model:open="open"
    :title="productName || t('productDetails')"
    scrollable
    :ui="{
      // Mobile: full-screen sheet (100dvh, no margins, no rounding).
      // Tablet/desktop: centered modal, same as before.
      content: [
        'w-full! max-w-none! h-dvh! rounded-none! ring-0! shadow-none!',
        'sm:h-auto! sm:max-h-[calc(100dvh-4rem)]! sm:w-[calc(100vw-2rem)]! sm:max-w-3xl! sm:rounded-lg! sm:shadow-lg! sm:ring-1! sm:ring-default!',
      ].join(' '),
      // No overlay padding on mobile so the sheet spans the full viewport.
      overlay: 'p-0! sm:p-4! sm:py-8!',
      header: 'shrink-0 bg-default pe-12 pt-[max(1rem,env(safe-area-inset-top))]!',
      wrapper: 'min-w-0',
      title: 'text-lg font-semibold truncate',
      // Only the body scrolls, inside the fixed header/footer.
      body: 'min-h-0! flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-3 sm:p-5',
      footer: 'shrink-0 bg-default pb-[max(1rem,env(safe-area-inset-bottom))]! sm:pb-4!',
    }"
  >
    <template
      v-if="product"
      #body
    >
      <div
        class="grid gap-4 md:grid-cols-2 sm:gap-5"
        data-testid="product-detail"
      >
        <div class="min-w-0">
          <UCarousel
            v-if="images.length > 1"
            v-slot="{ item, index }"
            :items="images"
            arrows
            dots
            :prev="{ color: 'neutral', variant: 'solid' }"
            :next="{ color: 'neutral', variant: 'solid' }"
            :ui="{ prev: 'start-2 sm:start-2', next: 'end-2 sm:end-2', dots: 'relative bottom-0 mt-3' }"
            class="overflow-hidden rounded-md"
          >
            <ProductImage
              :src="item"
              :alt="t('imageAlt', { name: productName, index: index + 1, total: images.length })"
              :eager="index === 0"
              class="rounded-md"
            />
          </UCarousel>
          <ProductImage
            v-else
            :src="images[0] ?? null"
            :alt="productName"
            eager
            class="rounded-md"
          />
        </div>

        <div class="flex min-w-0 flex-col gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <UBadge
              v-if="status"
              :color="status.color"
              :icon="status.icon"
              variant="subtle"
            >
              {{ t(status.labelKey) }}
            </UBadge>
          </div>

          <ProductPrice
            :price="product.price"
            :original-price="product.originalPrice"
            :currency="product.currency"
            size="lg"
          />

          <p
            v-if="productDescription"
            class="text-base leading-relaxed break-words whitespace-pre-line text-toned"
          >
            {{ productDescription }}
          </p>

          <dl
            v-if="product.platform || product.languages.length"
            class="grid gap-2 text-base"
          >
            <div
              v-if="product.platform"
              class="flex items-center gap-2"
            >
              <dt class="flex shrink-0 items-center gap-1.5 text-muted">
                <UIcon
                  name="i-lucide-monitor-smartphone"
                  class="size-5"
                  aria-hidden="true"
                />
                {{ t('platform') }}
              </dt>
              <dd class="min-w-0 break-words text-default">
                {{ product.platform }}
              </dd>
            </div>
            <div
              v-if="product.languages.length"
              class="flex items-start gap-2"
            >
              <dt class="flex shrink-0 items-center gap-1.5 text-muted">
                <UIcon
                  name="i-lucide-languages"
                  class="size-5"
                  aria-hidden="true"
                />
                {{ t('languages') }}
              </dt>
              <dd class="min-w-0 break-words text-default">
                {{ product.languages.join(', ') }}
              </dd>
            </div>
          </dl>

          <div v-if="productFeatures.length">
            <h3 class="mb-2 text-lg font-semibold text-highlighted">
              {{ t('features') }}
            </h3>
            <ul class="space-y-1.5 text-base leading-relaxed">
              <li
                v-for="feature in productFeatures"
                :key="feature"
                class="flex gap-2"
              >
                <UIcon
                  name="i-lucide-check"
                  class="mt-1 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span class="min-w-0 break-words">{{ feature }}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </template>

    <template
      v-if="product && (contactUrl || product.demoUrl || product.videoUrl)"
      #footer
    >
      <div class="flex w-full flex-wrap justify-end gap-2">
        <UButton
          v-if="product.demoUrl"
          :to="product.demoUrl"
          target="_blank"
          rel="noopener noreferrer"
          color="neutral"
          variant="outline"
          icon="i-lucide-external-link"
          class="h-11 px-4 text-base"
        >
          {{ t('viewDemo') }}
        </UButton>
        <UButton
          v-if="product.videoUrl"
          :to="product.videoUrl"
          target="_blank"
          rel="noopener noreferrer"
          color="neutral"
          variant="outline"
          icon="i-lucide-play"
          class="h-11 px-4 text-base"
        >
          {{ t('watchVideo') }}
        </UButton>
        <UButton
          v-if="contactUrl"
          :to="contactUrl"
          target="_blank"
          rel="noopener noreferrer"
          icon="i-simple-icons-telegram"
          class="h-11 px-4 text-base bg-telegram text-white hover:bg-telegram-hover focus-visible:outline-telegram"
        >
          {{ t('askTelegram') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
