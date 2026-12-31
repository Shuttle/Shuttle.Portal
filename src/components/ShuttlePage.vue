<template>
  <v-card flat>
    <v-card-title>
      <div class="flex flex-row flex-wrap items-center gap-x-3 gap-y-2 py-2">
        <s-title :title="props.title" :description="props.description" :close-path="props.closePath" type="page"
          class="whitespace-normal" :class="$slots.actions ? 'basis-full sm:basis-0 sm:flex-1' : ''" />
        <div v-if="$slots.actions"
          class="flex flex-row flex-wrap items-center justify-between gap-2 sm:gap-3 w-full sm:w-auto">
          <slot name="actions"></slot>
        </div>
      </div>
    </v-card-title>
    <v-divider></v-divider>
    <v-card-text>
      <slot></slot>
    </v-card-text>
  </v-card>
</template>

<script lang="ts" setup>
// The standard layout of a page: a flat card with the title and actions above a divider.
const props = defineProps<{
  title: string;
  description?: string;
  // shows a button that navigates to the path
  closePath?: string;
}>();
</script>
