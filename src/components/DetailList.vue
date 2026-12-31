<template>
  <dl class="grid grid-cols-1 gap-x-6 gap-y-2 md:grid-cols-[max-content_minmax(0,1fr)]">
    <template v-for="item in visibleItems" :key="item.title">
      <dt class="text-neutral-500 dark:text-neutral-400">{{ item.title }}</dt>
      <dd class="wrap-anywhere">
        <template v-if="Array.isArray(item.value)">
          <div v-for="value in item.value" :key="value">{{ value }}</div>
        </template>
        <template v-else>{{ item.value }}</template>
      </dd>
    </template>
  </dl>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { isEmptyFilterValue } from "@/composables/useListFilters";

export type DetailItem = {
  title: string;
  value?: string | number | string[] | null;
};

// The details of a record that can only be viewed; those without a value are left out.
const props = defineProps<{
  items: DetailItem[];
}>();

const visibleItems = computed(() => props.items.filter((item) => !isEmptyFilterValue(item.value)));
</script>
