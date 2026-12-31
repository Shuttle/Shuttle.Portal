<template>
  <div>
    <div class="flex flex-row flex-wrap items-center gap-3 mb-3">
      <!-- finding an item is also possible when the record is only being viewed -->
      <v-text-field v-model="search" :label="t('find-in-results')" :prepend-inner-icon="mdiTextSearch"
        autocomplete="off" density="compact" variant="solo-filled" flat hide-details single-line clearable
        :readonly="false" class="w-full flex-none sm:w-60" />
      <slot name="filters"></slot>
    </div>
    <s-data-table :items="props.items" :headers="tableHeaders" :search="search ?? ''" :loading="props.busy"
      density="compact" class="border border-neutral-300 dark:border-neutral-700 rounded">
      <template #no-data>{{ t("table-empty") }}</template>
      <template v-slot:item.active="{ item }">
        <v-progress-circular v-if="item.working" indeterminate color="primary" size="20" width="2" class="m-2" />
        <v-checkbox-btn v-else :model-value="item.active" :aria-label="item.name"
          @update:model-value="emit('assign', item, !!$event)" />
      </template>
      <template v-for="name in getFieldSlotNames()" :key="name" v-slot:[name]="{ item, value }">
        <slot :name="name" :item="item" :value="value"></slot>
      </template>
    </s-data-table>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useSlots } from "vue";
import { useI18n } from "vue-i18n";
import { mdiTextSearch } from "@mdi/js";
import type { Assignment } from "@/composables/useAssignments";
import { useReadOnly } from "@/composables/useReadOnly";

// The items that may be assigned to a record; there is nothing to select when the record is only being viewed.
const props = defineProps<{
  items: Assignment[];
  headers: any[];
  busy?: boolean;
}>();

const emit = defineEmits<{
  assign: [item: Assignment, active: boolean];
}>();

defineSlots<Record<string, (props: any) => any>>();

const slots = useSlots();
const { t } = useI18n({ useScope: "global" });
const isReadOnly = useReadOnly();

const search = ref<string | null>("");

// the values of the items may be shown by a slot, e.g. `item.status`
const getFieldSlotNames = () => Object.keys(slots).filter((name) => name.startsWith("item."));

const tableHeaders = computed(() => [
  ...(isReadOnly.value
    ? []
    : [{ value: "active", align: "center", headerProps: { class: "w-1" }, filterable: false }]),
  ...props.headers,
]);
</script>
