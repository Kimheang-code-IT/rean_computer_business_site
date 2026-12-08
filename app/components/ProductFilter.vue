<script setup lang="ts">
import type { TabsItem } from '@nuxt/ui'
import { ALL_CATEGORY_ID, type CategoryOption } from '~/composables/useCatalog'

const props = withDefaults(defineProps<{
  options: CategoryOption[]
  selected: string
  /** `inline` is the plain text navigation in the header, `bottom` the fixed mobile bar. */
  placement?: 'inline' | 'bottom'
}>(), { placement: 'inline' })

const emit = defineEmits<{ select: [id: string] }>()

const { t } = useI18n()

/** Only the main filters are offered: All, Book, Course (video), System. */
const MAIN_CATEGORY_IDS = new Set<string>([ALL_CATEGORY_ID, 'book', 'course', 'system'])

const navItems = computed<TabsItem[]>(() => props.options
  .filter(option => MAIN_CATEGORY_IDS.has(option.id))
  .map(option => ({
    label: option.name,
    value: option.id,
    icon: option.icon ?? undefined,
  })))

function isActive(value: string) {
  return props.selected === value
}

function onUpdate(value: string | number) {
  emit('select', typeof value === 'string' ? value : String(value))
}
</script>

<template>
  <div
    role="group"
    :aria-label="t('filterLabel')"
    data-testid="category-filter"
  >
    <!-- Header: plain text navigation, like a normal website menu -->
    <nav
      v-if="placement === 'inline'"
      role="tablist"
      :aria-label="t('filterLabel')"
      class="flex items-center justify-center gap-1"
    >
      <button
        v-for="item in navItems"
        :key="item.value"
        type="button"
        role="tab"
        :aria-selected="isActive(String(item.value))"
        class="rounded-md px-2.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors"
        :class="isActive(String(item.value))
          ? 'text-highlighted'
          : 'text-muted hover:text-default'"
        @click="emit('select', String(item.value))"
      >
        {{ item.label }}
      </button>
    </nav>

    <!-- Mobile / tablet: fixed bottom navigation bar -->
    <UTabs
      v-else
      :model-value="selected"
      :items="navItems"
      :content="false"
      :ui="{
        root: 'fixed inset-x-0 bottom-0 z-30 border-t border-default bg-default/95 backdrop-blur pb-[env(safe-area-inset-bottom)]',
        list: 'w-full justify-around',
        trigger: 'grow flex-col gap-1 px-1 py-1.5',
        label: 'text-[10px] leading-3',
        leadingIcon: 'size-5',
      }"
      class="w-full"
      @update:model-value="onUpdate"
    />
  </div>
</template>
