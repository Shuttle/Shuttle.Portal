<template>
  <s-page :title="props.title" :description="props.description">
    <template #actions>
      <v-btn-toggle v-if="availableViews.length > 1" :model-value="view.key" mandatory density="compact"
        variant="outlined" divided :aria-label="t('view')" @update:model-value="selectView">
        <v-btn v-for="item in availableViews" :key="item.key" :value="item.key" :prepend-icon="item.icon" size="small"
          :aria-label="item.label" :title="item.label">
          <span class="hidden sm:inline">{{ item.label }}</span>
        </v-btn>
      </v-btn-toggle>
      <slot name="actions"></slot>
      <s-btn-add v-if="props.addLabel" :label="props.addLabel" :permission="props.addPermission"
        @click="emit('add')" />
    </template>

    <s-list-filter-bar v-model:search="state.search" :busy="state.busy" :specification="state.specification"
      :filters="props.filters" :presets="props.presets" :maximum-rows-key="state.maximumRowsKey"
      :loaded-count="state.items.length" :displayed-count="state.displayedItems.length" @refresh="state.refresh">
      <template v-for="name in getSlotNames(['editor-', 'options'])" :key="name" v-slot:[name]="slotData">
        <slot :name="name" v-bind="slotData"></slot>
      </template>
    </s-list-filter-bar>

    <s-list v-model:selected="selected" :view="view" :items="state.displayedItems" :fields="state.headers"
      :item-value="props.itemValue" :selectable="props.selectable" :busy="state.busy" :filtered="state.hasFilters"
      @clear-filters="state.clearFilters">
      <template v-for="name in getSlotNames(['item'])" :key="name" v-slot:[name]="slotData">
        <slot :name="name" v-bind="slotData"></slot>
      </template>
    </s-list>
  </s-page>
</template>

<script setup lang="ts">
import { computed, reactive, ref, useSlots } from "vue";
import { useI18n } from "vue-i18n";
import { useDisplay } from "vuetify";
import type { ListFilter, ListFilterPreset } from "@/composables/useListFilters";
import type { ListViewDefinition } from "@/composables/useListView";
import type { SearchList } from "@/composables/useSearchList";
import type { RequiredPermissions } from "@/portal";

type Props = {
  // identifies the list when remembering the view that has been selected
  name: string;
  title: string;
  description?: string;
  list: SearchList;
  views: ListViewDefinition[];
  filters: ListFilter[];
  presets?: ListFilterPreset[];
  // the name of the property that identifies an item, which is what is selected
  itemValue?: string;
  // whether items may be selected (`v-model:selected`), for the bulk actions in the `actions` slot
  selectable?: boolean;
  // there is no add button without a label
  addLabel?: string;
  addPermission?: RequiredPermissions;
};

const props = withDefaults(defineProps<Props>(), {
  description: undefined,
  presets: () => [],
  itemValue: "id",
  selectable: false,
  addLabel: undefined,
  addPermission: undefined,
});

const emit = defineEmits<{ add: [] }>();

const selected = defineModel<any[]>("selected", { default: () => [] });

defineSlots<Record<string, (props: any) => any>>();

const slots = useSlots();
const { t } = useI18n({ useScope: "global" });
const { xs } = useDisplay();

// unwraps the refs of the list
const state = computed(() => reactive(props.list));

const getSlotNames = (prefixes: string[]) =>
  Object.keys(slots).filter((name) => prefixes.some((prefix) => name.startsWith(prefix)));

const storageKey = `list-view:${props.name}`;
const selectedKey = ref(localStorage.getItem(storageKey));

const availableViews = computed(() => {
  const views = props.views.filter((item) => !xs.value || !item.hideOnMobile);

  return views.length ? views : props.views;
});

// a view that has been remembered may no longer exist, or may not be available on a phone
const view = computed(
  () => availableViews.value.find((item) => item.key === selectedKey.value) ?? availableViews.value[0]!,
);

const selectView = (key: string) => {
  selectedKey.value = key;
  localStorage.setItem(storageKey, key);
};
</script>
