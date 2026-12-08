<script setup lang="ts">
// Category filters wired to the shared catalog state, used inside the header on large screens.
const { categoryOptions, selectedCategoryId, selectCategory } = useCatalog()
</script>

<template>
  <ProductFilter
    v-if="categoryOptions.length > 1"
    :options="categoryOptions"
    :selected="selectedCategoryId"
    @select="selectCategory"
  />
</template>
