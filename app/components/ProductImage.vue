<script setup lang="ts">
/**
 * Local product image with a fixed aspect ratio (no layout shift) and a
 * one-time fallback to the placeholder if the file is missing.
 */
const PLACEHOLDER = '/images/placeholder.webp'

const props = withDefaults(defineProps<{
  src: string | null
  alt: string
  eager?: boolean
  /** Show the whole image inside a padded panel (catalogue card style) instead of cropping it. */
  contain?: boolean
  aspect?: 'square' | '4/3'
}>(), { eager: false, contain: false, aspect: '4/3' })

const failed = ref(false)
watch(() => props.src, () => {
  failed.value = false
})

const currentSrc = computed(() => (!props.src || failed.value ? PLACEHOLDER : props.src))

function onError() {
  // Switch to the placeholder only once, so a missing placeholder cannot loop.
  if (currentSrc.value !== PLACEHOLDER) failed.value = true
}

// An image that failed before hydration never fires the listener; check it once mounted.
const img = useTemplateRef<HTMLImageElement>('img')
onMounted(() => {
  if (img.value?.complete && img.value.naturalWidth === 0) onError()
})
</script>

<template>
  <div
    class="relative w-full overflow-hidden bg-elevated"
    :class="aspect === 'square' ? 'aspect-square' : 'aspect-[4/3]'"
  >
    <img
      ref="img"
      :src="currentSrc"
      :alt="alt"
      width="800"
      height="600"
      :loading="eager ? 'eager' : 'lazy'"
      decoding="async"
      class="absolute inset-0 size-full"
      :class="contain ? 'object-contain p-4 sm:p-6' : 'object-cover'"
      @error="onError"
    >
  </div>
</template>
