<script setup lang="ts">
const { locale } = useI18n()

// Keep <html lang> in sync so Khmer gets its extra line height and screen readers switch voice.
useHead({
  htmlAttrs: { lang: locale },
})
</script>

<template>
  <UApp :tooltip="{ delayDuration: 300 }">
    <NuxtPage />
  </UApp>
</template>
