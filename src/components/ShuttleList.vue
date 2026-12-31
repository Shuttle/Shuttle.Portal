<template>
  <div>
    <v-progress-linear :active="props.busy" indeterminate color="primary" height="2" />
    <component :is="props.view.component" v-if="props.items.length" :key="props.view.key" v-model:selected="selected"
      :items="props.items" :fields="props.fields" :item-value="props.itemValue" :selectable="props.selectable"
      v-bind="props.view.options">
      <template v-for="(_, name) in $slots" v-slot:[name]="slotData">
        <slot :name="name" v-bind="slotData"></slot>
      </template>
    </component>
    <div v-else-if="!props.busy" class="flex flex-row flex-wrap items-center justify-center gap-3 py-4">
      <span>{{ t("table-empty") }}</span>
      <v-btn v-if="props.filtered" size="small" variant="outlined" @click="emit('clear-filters')">
        {{ t("clear-filters") }}
      </v-btn>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import type { ListField, ListViewDefinition } from "@/composables/useListView";

// Shows the items using the component of the view.
const props = withDefaults(
  defineProps<{
    view: ListViewDefinition;
    items: any[];
    fields: ListField[];
    itemValue?: string;
    selectable?: boolean;
    busy?: boolean;
    filtered?: boolean;
  }>(),
  {
    itemValue: "id",
  },
);

const emit = defineEmits<{ "clear-filters": [] }>();

const selected = defineModel<any[]>("selected", { default: () => [] });

defineSlots<Record<string, (props: any) => any>>();

const { t } = useI18n({ useScope: "global" });
</script>
