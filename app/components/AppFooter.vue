<script setup lang="ts">
import type { FooterColumn, FooterColumnLink } from '#ui/components/FooterColumns.vue'
import type { SocialLink } from '~/composables/useSite'

type FooterItem = FooterColumnLink

const { site, socialLinks, telegramUrl } = useSite()
const { t, locale } = useI18n()
const config = useRuntimeConfig()
const route = useRoute()
const { categories, selectCategory } = useCatalog()

// Business text from site.json in the active language (falls back to Khmer, then English).
const siteDescription = computed(() => site.value?.description ? resolveText(site.value.description, locale.value) : null)
const siteSlogan = computed(() => site.value?.slogan ? resolveText(site.value.slogan, locale.value) : null)

// Rendered with the build year, then updated after hydration so a static build never shows a stale year
// and never causes a hydration mismatch.
const year = ref(new Date().getFullYear())
onMounted(() => {
  year.value = new Date().getFullYear()
})

/** Category click filters the catalog on the current page, or opens the catalog first. */
function applyCategory(id: string) {
  selectCategory(id)
  if (route.path !== '/') void navigateTo('/')
}

/** Category name in the active language (falls back to Khmer, then English). */
function categoryLabel(category: { name: { km?: string | null, en?: string | null } }): string {
  return resolveText(category.name, locale.value)
}

/** Social column order as requested: Facebook, YouTube, TikTok, Telegram. */
const SOCIAL_ORDER: SocialLink['key'][] = ['facebook', 'youtube', 'tiktok', 'telegram']
const socialsOrdered = computed(() => [...socialLinks.value]
  .sort((a, b) => SOCIAL_ORDER.indexOf(a.key) - SOCIAL_ORDER.indexOf(b.key)))

/** `https://t.me/ReanComputerKH` → `@ReanComputerKH`, or null for invite links. */
function telegramHandle(url: string): string | null {
  try {
    const path = new URL(url).pathname.replace(/\/+$/, '')
    return /^\/[A-Za-z0-9_]+$/.test(path) ? `@${path.slice(1)}` : null
  }
  catch {
    return null
  }
}

const siteUrl = config.public.siteUrl
const siteHost = computed<string | null>(() => {
  try {
    return new URL(siteUrl).hostname
  }
  catch {
    return null
  }
})

const columns = computed<FooterColumn<FooterItem>[]>(() => {
  const products: FooterItem[] = categories.value
    .filter(category => category.active)
    .map(category => ({
      label: categoryLabel(category),
      icon: category.icon ?? undefined,
      to: '/',
      onClick: () => applyCategory(category.id),
    }))

  const socials: FooterItem[] = socialsOrdered.value.map(link => ({
    label: link.label,
    icon: link.icon,
    to: link.url,
    target: '_blank',
    rel: 'noopener noreferrer',
  }))

  const contact: FooterItem[] = []
  const handle = telegramUrl.value ? telegramHandle(telegramUrl.value) : null
  if (telegramUrl.value) {
    contact.push({
      label: handle ?? 'Telegram',
      icon: 'i-simple-icons-telegram',
      to: telegramUrl.value,
      target: '_blank',
      rel: 'noopener noreferrer',
    })
  }
  if (siteHost.value) {
    contact.push({
      label: siteHost.value,
      icon: 'i-lucide-globe',
      to: siteUrl,
      target: '_blank',
      rel: 'noopener noreferrer',
    })
  }

  return [
    { label: t('products'), children: products },
    { label: t('socialMedia'), children: socials },
    { label: t('contact'), children: contact },
  ].filter(column => column.children.length > 0)
})

const regionCurrency = computed(() => [site.value?.region, site.value?.currency].filter(Boolean).join(' · '))
</script>

<template>
  <USeparator />
  <UFooter
    :ui="{
      // Leave room for the bottom navigation (mobile) and the floating Telegram button.
      root: telegramUrl
        ? 'pb-[calc(9rem+env(safe-area-inset-bottom))] lg:pb-24'
        : 'pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0',
      top: 'border-t border-default py-8 lg:py-12',
      container: 'hidden',
      bottom: 'border-t border-default py-6 lg:py-8',
    }"
  >
    <!-- Top: brand column and the link columns -->
    <template #top>
      <UContainer class="w-full">
        <div class="grid gap-10 lg:grid-cols-3 lg:gap-8">
          <div class="min-w-0 space-y-3">
            <!-- Brand: logo + Khmer title on one line, linking to the catalog -->
            <ULink
              to="/"
              class="flex min-w-0 items-center gap-2.5"
            >
              <img
                v-if="site?.logo"
                :src="site.logo"
                alt=""
                width="36"
                height="36"
                loading="lazy"
                class="size-9 shrink-0 rounded-md object-contain"
              >
              <span
                lang="km"
                class="truncate whitespace-nowrap text-lg font-bold text-highlighted"
              >{{ site?.nameKm ?? site?.name }}</span>
            </ULink>
            <p
              v-if="siteDescription"
              class="max-w-md text-sm/6 text-muted"
            >
              {{ siteDescription }}
            </p>
            <p
              v-if="siteSlogan"
              class="text-xs text-dimmed"
            >
              {{ siteSlogan }}
            </p>
          </div>

          <UFooterColumns
            :columns="columns"
            class="lg:col-span-2"
            :ui="{
              label: 'text-sm font-semibold text-highlighted',
              link: 'text-sm text-muted hover:text-default transition-colors',
              linkLabelExternalIcon: 'hidden',
            }"
          />
        </div>
      </UContainer>
    </template>

    <!-- Bottom: copyright and region · currency with the social icons -->
    <template #bottom>
      <UContainer class="w-full">
        <div class="flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p class="text-xs text-muted">
            © {{ year }} {{ site?.name }}. {{ t('rights') }}
          </p>
          <div class="flex items-center gap-2">
            <p
              v-if="regionCurrency"
              class="text-xs text-muted"
            >
              {{ regionCurrency }}
            </p>
            <div class="flex items-center gap-0.5">
              <UButton
                v-for="link in socialsOrdered"
                :key="link.key"
                :to="link.url"
                target="_blank"
                rel="noopener noreferrer"
                :icon="link.icon"
                color="neutral"
                variant="ghost"
                size="xs"
                :aria-label="t('siteOn', { site: site?.name ?? '', network: link.label })"
              />
            </div>
          </div>
        </div>
      </UContainer>
    </template>
  </UFooter>
</template>
