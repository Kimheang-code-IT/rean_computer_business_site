<script setup lang="ts">
const { telegramUrl } = useSite()
const { t } = useI18n()
</script>

<template>
  <div
    v-if="telegramUrl"
    class="fixed end-[max(1rem,env(safe-area-inset-right))] bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 sm:end-[max(1.5rem,env(safe-area-inset-right))] lg:bottom-[max(1.5rem,env(safe-area-inset-bottom))]"
  >
    <UTooltip
      :text="t('chatTelegram')"
      :content="{ side: 'left' }"
    >
      <UButton
        :to="telegramUrl"
        target="_blank"
        rel="noopener noreferrer"
        icon="i-simple-icons-telegram"
        :aria-label="t('chatTelegram')"
        data-testid="telegram-fab"
        class="size-12 justify-center bg-telegram p-0 text-white shadow-md transition-transform hover:scale-105 hover:bg-telegram-hover focus-visible:outline-telegram motion-reduce:hover:scale-100 sm:size-14"
        :ui="{ leadingIcon: 'size-6 sm:size-7' }"
      />
    </UTooltip>
  </div>
</template>
