<template>
  <v-data-iterator :items="props.items" :items-per-page="props.itemsPerPage">
    <template #default="{ items: pageItems }">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3">
        <v-card v-for="({ raw: item }, index) in pageItems" :key="item[props.itemValue] ?? index" variant="outlined"
          class="p-3 border-neutral-300! dark:border-neutral-700!">
          <div class="flex flex-row items-start gap-2">
            <v-checkbox-btn v-if="props.selectable" v-model="selected" :value="item[props.itemValue]" density="compact"
              class="flex-none" :aria-label="t('select')" />
            <div class="grow min-w-0">
              <div v-if="titleField" class="text-base font-semibold wrap-anywhere">
                <slot :name="getSlotName(titleField)" :item="item" :value="getListFieldValue(item, titleField)">
                  {{ getListFieldValue(item, titleField) }}
                </slot>
              </div>
              <div v-if="subtitleField" class="text-sm wrap-anywhere text-neutral-600 dark:text-neutral-400">
                <slot :name="getSlotName(subtitleField)" :item="item" :value="getListFieldValue(item, subtitleField)">
                  {{ getListFieldValue(item, subtitleField) }}
                </slot>
              </div>
            </div>
            <slot name="item-actions" :item="item"></slot>
          </div>
          <dl class="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <template v-for="field in getDetailFields(item)" :key="getListFieldKey(field)">
              <dt class="leading-6 font-semibold text-neutral-500 dark:text-neutral-400">{{ field.title }}</dt>
              <dd class="min-w-0 leading-6 wrap-anywhere text-neutral-600 dark:text-neutral-400">
                <slot :name="getSlotName(field)" :item="item" :value="getListFieldValue(item, field)">
                  {{ getListFieldValue(item, field) }}
                </slot>
              </dd>
            </template>
          </dl>
        </v-card>
      </div>
    </template>
    <template #footer="{ page, pageCount, setPage }">
      <v-pagination v-if="pageCount > 1" :model-value="page" :length="pageCount" :total-visible="5" density="compact"
        class="mt-3" @update:model-value="setPage" />
    </template>
  </v-data-iterator>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { isEmptyFilterValue } from "@/composables/useListFilters";
import { getListFieldKey, getListFieldValue, type ListField } from "@/composables/useListView";

type Props = {
  items: any[];
  fields: ListField[];
  itemsPerPage?: number;
  // the name of the property that identifies an item, which is what is selected
  itemValue?: string;
  selectable?: boolean;
  // the keys of the fields that are shown at the top of the card
  titleKey?: string;
  subtitleKey?: string;
};

const props = withDefaults(defineProps<Props>(), {
  itemsPerPage: 12,
  itemValue: "id",
  selectable: false,
  titleKey: undefined,
  subtitleKey: undefined,
});

const selected = defineModel<any[]>("selected", { default: () => [] });

defineSlots<Record<string, (props: any) => any>>();

const { t } = useI18n({ useScope: "global" });

const getSlotName = (field: ListField) => `item.${getListFieldKey(field)}`;

const findField = (key?: string) =>
  key ? props.fields.find((field) => getListFieldKey(field) === key) : undefined;

const titleField = computed(() => findField(props.titleKey));
const subtitleField = computed(() => findField(props.subtitleKey));

// fields without a value are left out, unless they are always shown, since a card does not have to line up with the others
const getDetailFields = (item: any) =>
  props.fields.filter(
    (field) =>
      field !== titleField.value &&
      field !== subtitleField.value &&
      (field.showEmpty || !isEmptyFilterValue(getListFieldValue(item, field))),
  );
</script>
