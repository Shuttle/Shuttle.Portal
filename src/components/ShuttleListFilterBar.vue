<template>
  <div>
    <div class="flex flex-row flex-wrap items-center gap-3 mb-3">
      <v-chip-group v-if="props.presets.length" :model-value="activePreset" mandatory filter
        selected-class="text-primary" @update:model-value="applyPreset">
        <v-chip v-for="preset in props.presets" :key="preset.key" :value="preset.key" :prepend-icon="preset.icon"
          size="small">{{ preset.label }}</v-chip>
      </v-chip-group>

      <v-menu v-if="hiddenFilters.length" location="bottom start">
        <template #activator="{ props: menuProps }">
          <v-btn-primary v-bind="menuProps" :prepend-icon="mdiFilterPlusOutline" size="small" variant="outlined"
            rounded>
            {{ t("add-filter") }}
          </v-btn-primary>
        </template>
        <v-list density="compact">
          <v-list-item v-for="filter in hiddenFilters" :key="filter.key" :prepend-icon="filter.icon"
            :title="filter.label" @click="addFilter(filter)" />
        </v-list>
      </v-menu>

      <v-btn v-if="hasAnyFilter" :prepend-icon="mdiFilterRemoveOutline" size="small" variant="outlined" rounded
        color="secondary" @click="clearFilters">
        {{ t("clear-filters") }}
      </v-btn>

      <v-menu v-for="filter in visibleFilters" :key="filter.key" v-model="openMenus[filter.key]"
        :close-on-content-click="false" location="bottom start">
        <template #activator="{ props: menuProps }">
          <!-- a chip hides itself when it is closed, unless it is controlled -->
          <v-chip v-bind="menuProps" size="small" class="h-7 px-3 font-medium" :model-value="true"
            :prepend-icon="filter.icon" :closable="!filter.standard || hasValue(filter)"
            :color="!filter.standard || hasValue(filter) ? 'primary' : undefined"
            :variant="!filter.standard || hasValue(filter) ? 'tonal' : 'outlined'"
            :append-icon="filter.standard && !hasValue(filter) ? mdiMenuDown : undefined"
            @update:model-value="() => {}" @click:close="clearFilter(filter)">
            {{ describe(filter) }}
          </v-chip>
        </template>
        <v-card :class="filter.wide ? 'p-1' : 'p-3'" min-width="min(300px, calc(100vw - 32px))"
          :max-width="filter.wide ? 420 : 360">
          <slot :name="`editor-${filter.key}`" :specification="props.specification" :set="setField"></slot>
        </v-card>
      </v-menu>

      <div class="flex flex-row flex-wrap items-center gap-x-3 gap-y-1 w-full sm:w-auto sm:flex-nowrap sm:ml-auto">
        <v-text-field v-model="search" :label="t('find-in-results')" :prepend-inner-icon="mdiTextSearch"
          autocomplete="off" density="compact" variant="solo-filled" flat hide-details single-line clearable
          class="compact-search w-full flex-none sm:w-60" />
        <div class="mr-auto sm:mr-0 sm:order-first text-sm whitespace-nowrap text-neutral-500 dark:text-neutral-400">
          {{ countText }}
        </div>
        <v-menu v-if="props.maximumRowsKey || $slots.options" :close-on-content-click="false" location="bottom end">
          <template #activator="{ props: menuProps }">
            <v-btn v-bind="menuProps" :icon="mdiTuneVariant" size="x-small" v-tooltip="t('options')" />
          </template>
          <v-card class="flex flex-col gap-3 p-3" min-width="240">
            <s-maximum-rows v-if="props.maximumRowsKey" v-model="maximumRows" />
            <slot name="options" :specification="props.specification" :set="setField"></slot>
          </v-card>
        </v-menu>
        <v-btn :icon="mdiRefresh" size="x-small" :disabled="props.busy" :loading="props.busy" v-tooltip="t('refresh')"
          @click="emit('refresh')" />
      </div>
    </div>

    <v-alert v-if="limitReached" type="info" density="compact" variant="tonal" class="mb-3">
      {{ t("maximum-rows-reached", { count: maximumRows }) }}
    </v-alert>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import {
  mdiFilterPlusOutline,
  mdiFilterRemoveOutline,
  mdiMenuDown,
  mdiRefresh,
  mdiTextSearch,
  mdiTuneVariant,
} from "@mdi/js";
import { useDebounceFn } from "@vueuse/core";
import { isEmptyFilterValue, type ListFilter, type ListFilterPreset } from "@/composables/useListFilters";

// The filters of a list view.  Changes are applied as they are made, by changing the specification and then refreshing.
type Props = {
  specification: Record<string, any>;
  filters: ListFilter[];
  presets?: ListFilterPreset[];
  // the name of the property of the specification that limits the rows, when the endpoint has one
  maximumRowsKey?: string;
  loadedCount?: number;
  displayedCount?: number;
  busy?: boolean;
};

const props = withDefaults(defineProps<Props>(), {
  presets: () => [],
  maximumRowsKey: undefined,
  loadedCount: 0,
  displayedCount: 0,
  busy: false,
});

const emit = defineEmits<{ refresh: [] }>();
const search = defineModel<string | null>("search", { default: "" });

const { t } = useI18n({ useScope: "global" });

// the filters that have been added, but may not have a value yet
const added = ref<string[]>([]);
const openMenus = reactive<Record<string, boolean>>({});

const specification = computed(() => props.specification);

const hasValue = (filter: ListFilter) =>
  filter.fields.some((field) => !isEmptyFilterValue(specification.value[field]));

const visibleFilters = computed(() =>
  props.filters.filter((filter) => filter.standard || hasValue(filter) || added.value.includes(filter.key)),
);
const hiddenFilters = computed(() => props.filters.filter((filter) => !visibleFilters.value.includes(filter)));

const describe = (filter: ListFilter) => {
  const summary = hasValue(filter) ? filter.describe?.(specification.value) : undefined;

  return summary ? `${filter.label}: ${summary}` : filter.label;
};

const setField = (field: string, value: unknown) => {
  specification.value[field] = isEmptyFilterValue(value) ? undefined : value;
};

const addFilter = async (filter: ListFilter) => {
  added.value.push(filter.key);

  // the chip (and its menu) needs to be rendered before the menu can be opened
  await nextTick();

  openMenus[filter.key] = true;
};

const clearFilter = (filter: ListFilter) => {
  filter.fields.forEach((field) => {
    specification.value[field] = undefined;
  });
  added.value = added.value.filter((key) => key !== filter.key);
  openMenus[filter.key] = false;
};

const activePreset = computed(() => props.presets.find((preset) => preset.active(specification.value))?.key);

const applyPreset = (key: string | undefined) => {
  props.presets.find((preset) => preset.key === key)?.apply(specification.value);
};

const maximumRows = computed({
  get: () => (props.maximumRowsKey ? (specification.value[props.maximumRowsKey] ?? 100) : 0),
  set: (value: number) => {
    specification.value[props.maximumRowsKey!] = value;
  },
});

const limitReached = computed(() => maximumRows.value > 0 && props.loadedCount >= maximumRows.value);

const countText = computed(() =>
  props.displayedCount === props.loadedCount
    ? t("result-count", props.loadedCount)
    : t("result-count-of", { count: props.displayedCount, total: props.loadedCount }),
);

const hasAnyFilter = computed(() => props.filters.some(hasValue));

const clearFilters = () => props.filters.forEach(clearFilter);

watch(hasAnyFilter, (value) => {
  if (!value) {
    added.value = [];
  }
});

const refreshDebounced = useDebounceFn(() => emit("refresh"), 400);

watch(() => JSON.stringify(props.specification), refreshDebounced);
</script>

<style scoped>
/* as high as the chips and buttons of the filter bar, which is lower than the `compact` density of a field */
.compact-search :deep(.v-field) {
  --v-input-control-height: 28px;
  --v-field-input-padding-top: 0px;
  --v-field-input-padding-bottom: 0px;
  --v-field-padding-start: 8px;
  --v-field-padding-end: 8px;
  font-size: 0.875rem;
}

.compact-search :deep(.v-field__input) {
  min-height: 28px;
  font-size: inherit;
}

.compact-search :deep(.v-field-label) {
  font-size: inherit;
}

.compact-search :deep(.v-icon) {
  font-size: 18px;
}
</style>
