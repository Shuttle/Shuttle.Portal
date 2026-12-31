<template>
  <!-- every row is shown as a stack of labels and values on a phone, where a long value has to wrap to remain visible -->
  <s-data-table v-model="selected" :headers="headers" :items="props.items" :item-value="props.itemValue"
    :show-select="props.selectable" density="compact" :mobile="xs"
    class="border border-neutral-300 dark:border-neutral-700 rounded" :class="{ 'wrap-anywhere': xs }">
    <template v-if="$slots['item-actions']" v-slot:item.action="{ item }">
      <s-strip>
        <slot name="item-actions" :item="item"></slot>
      </s-strip>
    </template>
    <template v-for="name in getFieldSlotNames()" :key="name" v-slot:[name]="{ item, value }">
      <slot :name="name" :item="item" :value="value"></slot>
    </template>
  </s-data-table>
</template>

<script setup lang="ts">
import { computed, useSlots } from "vue";
import { useDisplay } from "vuetify";
import type { ListField } from "@/composables/useListView";

const props = withDefaults(
  defineProps<{
    items: any[];
    fields: ListField[];
    // the name of the property that identifies an item, which is what is selected
    itemValue?: string;
    selectable?: boolean;
  }>(),
  {
    itemValue: "id",
    selectable: false,
  },
);

const selected = defineModel<any[]>("selected", { default: () => [] });

defineSlots<Record<string, (props: any) => any>>();

const slots = useSlots();
const { xs } = useDisplay();

const getFieldSlotNames = () =>
  Object.keys(slots).filter((name) => name.startsWith("item."));

const headers = computed(() => [
  ...(slots["item-actions"]
    ? [{ key: "action", sortable: false, headerProps: { class: "w-1" } }]
    : []),
  ...props.fields,
]);
</script>
