<script setup lang="ts">
const { site } = useSite()
const { locale, localeOptions, setLocale, t } = useI18n()

// The catalog filter lives in the header on large screens; only render it on the catalog page.
const route = useRoute()
const isCatalogPage = computed(() => route.path === '/')

// Header shows the Khmer name only.
const title = computed(() => site.value?.nameKm ?? site.value?.name ?? '')

// Auto-hide: slides away while scrolling down, comes back as soon as the user scrolls up.
const hidden = ref(false)
let lastScrollY = 0

function onScroll() {
  const y = window.scrollY
  // Stay visible near the top and whenever the user scrolls back up.
  hidden.value = y > 96 && y > lastScrollY
  lastScrollY = y
}

onMounted(() => {
  lastScrollY = window.scrollY
  window.addEventListener('scroll', onScroll, { passive: true })
})

onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))

const headerUi = computed(() => ({
  root: `bg-default transition-transform duration-300 ease-out motion-reduce:transition-none ${
    hidden.value ? '-translate-y-full' : 'translate-y-0'
  }`,
  left: 'min-w-0 flex-1',
  right: 'flex-none',
}))
</script>

<template>
  <UHeader
    :toggle="false"
    :ui="headerUi"
    @focusin="hidden = false"
  >
    <template #title>
      <span class="flex min-w-0 items-center gap-2.5">
        <img
          v-if="site?.logo"
          :src="site.logo"
          alt=""
          width="36"
          height="36"
          class="size-9 shrink-0 rounded-md object-contain"
          fetchpriority="high"
        >
        <span
          lang="km"
          class="truncate whitespace-nowrap text-lg font-bold text-highlighted"
        >{{ title }}</span>
      </span>
    </template>

    <!-- Large screens: the category filter sits in the header instead of the page. -->
    <div
      v-if="isCatalogPage"
      class="hidden min-w-0 flex-1 lg:flex"
    >
      <CategoryNav />
    </div>

    <template #right>
      <div class="flex items-center gap-1.5">
        <div
          role="group"
          :aria-label="t('language')"
          class="flex items-center gap-0.5 border border-default p-0.5"
        >
          <UButton
            v-for="option in localeOptions"
            :key="option.code"
            size="xs"
            color="neutral"
            :variant="locale === option.code ? 'solid' : 'ghost'"
            :aria-pressed="locale === option.code"
            :lang="option.code"
            class="min-w-8 justify-center px-1.5 text-[0.7rem] font-semibold"
            @click="setLocale(option.code)"
          >
            {{ option.short }}
          </UButton>
        </div>
        <UColorModeButton />
      </div>
    </template>
  </UHeader>
</template>
