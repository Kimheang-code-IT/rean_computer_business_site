<script setup lang="ts">
const props = withDefaults(defineProps<{
  price: number | null
  originalPrice: number | null
  currency: string
  size?: 'sm' | 'lg'
}>(), { size: 'sm' })

const { t } = useI18n()

const display = computed(() => getPriceDisplay(props.price, props.originalPrice, props.currency))

// "Free" / "Contact for pricing" are translated; real prices are formatted as-is.
const labelText = computed(() => {
  switch (display.value.kind) {
    case 'free': return t('priceFree')
    case 'contact': return t('priceContact')
    default: return display.value.label
  }
})

const labelClass = computed(() => {
  const large = props.size === 'lg'
  switch (display.value.kind) {
    case 'contact': return large ? 'text-3xl font-bold text-error' : 'text-2xl font-bold text-error'
    case 'free': return large ? 'text-3xl font-bold text-success' : 'text-2xl font-bold text-success'
    default: return large ? 'text-3xl font-bold text-error' : 'text-2xl font-bold text-error'
  }
})
</script>

<template>
  <div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
    <span
      class="font-semibold"
      :class="labelClass"
    >{{ labelText }}</span>
    <span
      v-if="display.originalLabel"
      class="text-muted line-through"
      :class="size === 'lg' ? 'text-base' : 'text-xs'"
    >
      <span class="sr-only">{{ t('originalPrice') }}</span>
      {{ display.originalLabel }}
    </span>
    <UBadge
      v-if="display.discountPercent && size === 'lg'"
      color="error"
      variant="soft"
      size="sm"
    >
      -{{ display.discountPercent }}%
    </UBadge>
  </div>
</template>
