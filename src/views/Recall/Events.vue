<template>
  <v-card flat>
    <v-card-title class="sv-card-title">
      <s-title :title="$t('events')"></s-title>
    </v-card-title>
    <v-divider></v-divider>
    <s-filter-bar :bar="filterBar" :describe="describeFilter" @refresh="refreshEvents">
      <template v-slot:presets>
        <div class="w-64">
          <v-select v-model="eventStoreName" :label="t('event-store')" :items="recallStore.eventStores"
            item-title="name" item-value="name" :item-props="(item: EventStore) => ({ disabled: !item.hasAccess })"
            density="compact" variant="solo-filled" flat hide-details></v-select>
        </div>
      </template>
      <template v-slot:options>
        <s-maximum-rows v-model="specification.maximumRows" />
      </template>
      <template v-slot:editor="{ filter }">
        <div v-if="filter.key === 'id'" class="p-3">
          <s-text-field v-model="specification.id" :label="t('id')" density="compact" variant="solo-filled" flat
            hide-details clearable autofocus></s-text-field>
        </div>
        <div v-else-if="filter.key === 'sequenceNumber'" class="p-3">
          <s-number-input v-model="specification.sequenceNumberStart" :label="t('sequence-number-start')" :min="0"
            clearable autofocus filter></s-number-input>
        </div>
        <div v-else-if="filter.key === 'eventTypes'" class="p-3">
          <v-autocomplete v-model="specification.eventTypes" :label="t('event-type')" :items="eventTypes"
            item-title="typeName" item-value="typeName" density="compact" variant="solo-filled" multiple chips
            closable-chips flat hide-details clearable autofocus></v-autocomplete>
        </div>
      </template>
    </s-filter-bar>
    <v-divider></v-divider>
    <s-find-in-results v-model="search" :count="displayedItems.length" :total="events.length"
      :maximum-rows="specification.maximumRows" />
    <div class="flex flex-col lg:flex-row">
    <v-data-table
      class="min-w-0 lg:flex-[3]"
      :items="displayedItems"
      :headers="headers"
      :mobile="null"
      mobile-breakpoint="md"
      density="compact"
      :loading="busy"
      :row-props="rowProps"
      item-selectable
      v-model="selected"
      return-object
      show-select
      @click:row="(_: unknown, { item }: { item: Event }) => (active = item)"
    >
      <template v-slot:no-data>
        <div class="p-4 text-center">
          <div>{{ t("table-empty") }}</div>
          <s-clear-filters
            v-if="filterBar.hasNonDefaultFilters"
            class="mt-2"
            :bar="filterBar"
          />
        </div>
      </template>
      <template v-slot:header.sequenceNumber>
        #{{ sequenceNumberStartDisplay }}-{{ sequenceNumberEndDisplay }}
      </template>
      <template v-slot:header.action="">
        <s-strip class="my-2">
          <v-btn
            :icon="mdiDatabaseRefreshOutline"
            size="x-small"
            v-tooltip="t('rebuild')"
            @click.stop="openRebuild()"
          ></v-btn>
          <v-btn
            v-if="selected.length"
            :icon="mdiTrashCanOutline"
            size="x-small"
            @click.stop="remove()"
          ></v-btn>
        </s-strip>
      </template>
      <template v-slot:item.action="{ item }">
        <v-btn
          v-if="item.primitiveEvent.sequenceNumber"
          :icon="mdiDeleteSweepOutline"
          size="x-small"
          variant="text"
          :disabled="busy"
          v-tooltip="t('remove-from-event')"
          @click.stop="removeFrom(item.primitiveEvent.sequenceNumber)"
        ></v-btn>
      </template>
      <template v-slot:item.eventType="{ item }">
        <div class="flex items-center gap-1 whitespace-nowrap">
          <v-chip size="small">{{ item.primitiveEvent.eventType }}</v-chip>
          <v-btn
            :icon="mdiFilterOutline"
            size="x-small"
            variant="text"
            class="flex-none"
            v-tooltip="
              t('filter-by-value', { value: item.primitiveEvent.eventType })
            "
            @click.stop="filterByEventType(item.primitiveEvent.eventType)"
          ></v-btn>
        </div>
      </template>
      <template v-slot:item.primitiveEvent.id="{ item }">
        <div class="flex items-center gap-1 whitespace-nowrap">
          <span class="font-mono">{{ item.primitiveEvent.id }}</span>
          <v-btn
            :icon="mdiFilterOutline"
            size="x-small"
            variant="text"
            class="flex-none"
            v-tooltip="t('filter-by-value', { value: item.primitiveEvent.id })"
            @click.stop="specification.id = item.primitiveEvent.id"
          ></v-btn>
          <v-btn
            :icon="mdiContentCopy"
            size="x-small"
            variant="text"
            class="flex-none"
            v-tooltip="t('copy-id-to-clipboard')"
            @click.stop="copyIdToClipboard(item.primitiveEvent.id)"
          ></v-btn>
        </div>
      </template>
    </v-data-table>
    <v-divider vertical class="hidden lg:block"></v-divider>
    <v-divider class="lg:hidden"></v-divider>
    <div class="min-w-0 p-4 lg:flex-[2]">
      <div v-if="active" class="flex flex-col gap-3 lg:sticky lg:top-4">
        <div class="flex items-center gap-2">
          <v-chip size="small">{{ active.primitiveEvent.eventType }}</v-chip>
          <v-btn
            :icon="mdiFilterOutline"
            size="x-small"
            variant="text"
            class="flex-none"
            v-tooltip="
              t('filter-by-value', { value: active.primitiveEvent.eventType })
            "
            @click="filterByEventType(active.primitiveEvent.eventType)"
          ></v-btn>
          <div class="grow"></div>
          <v-btn
            v-if="active.primitiveEvent.sequenceNumber"
            :icon="mdiDeleteSweepOutline"
            size="x-small"
            variant="text"
            :disabled="busy"
            v-tooltip="t('remove-from-event')"
            @click="removeFrom(active.primitiveEvent.sequenceNumber)"
          ></v-btn>
        </div>
        <div class="flex items-center gap-1">
          <span class="font-mono break-all">{{ active.primitiveEvent.id }}</span>
          <v-btn
            :icon="mdiFilterOutline"
            size="x-small"
            variant="text"
            class="flex-none"
            v-tooltip="t('filter-by-value', { value: active.primitiveEvent.id })"
            @click="specification.id = active.primitiveEvent.id"
          ></v-btn>
          <v-btn
            :icon="mdiContentCopy"
            size="x-small"
            variant="text"
            class="flex-none"
            v-tooltip="t('copy-id-to-clipboard')"
            @click="copyIdToClipboard(active.primitiveEvent.id)"
          ></v-btn>
        </div>
        <div class="text-medium-emphasis">
          #{{ active.primitiveEvent.sequenceNumber }} · v{{
            active.primitiveEvent.version
          }}
          · {{ active.primitiveEvent.recordedAt }}
        </div>
        <pre class="overflow-auto rounded bg-black/5 p-3 font-mono text-sm dark:bg-white/5">{{
          formatDomainEvent(active.domainEvent)
        }}</pre>
      </div>
      <div v-else class="text-medium-emphasis">
        {{ t("_messages.select-event") }}
      </div>
    </div>
    </div>
  </v-card>
  <v-dialog v-model="rebuildVisible" max-width="640">
    <v-card>
      <s-form :submit="rebuild" class="p-4">
        <s-title
          :title="$t('rebuild')"
          type="borderless"
          :close-click="() => (rebuildVisible = false)"
        ></s-title>
        <v-alert class="mb-4" variant="tonal" type="warning" density="compact">
          {{ t("_messages.rebuild-warning") }}
        </v-alert>
        <v-autocomplete
          v-model="rebuildState.projectionNames"
          :label="t('reset-projections')"
          :items="projectionNames"
          multiple
          chips
          closable-chips
          clearable
          class="mb-2"
        ></v-autocomplete>
        <v-autocomplete
          v-if="projectionTables.length"
          v-model="rebuildState.projectionTables"
          :label="t('projection-tables')"
          :items="projectionTables"
          multiple
          chips
          closable-chips
          clearable
          class="mb-2"
        ></v-autocomplete>
        <div v-else class="mb-4 text-medium-emphasis">
          {{ t("_messages.no-projection-tables") }}
        </div>
        <s-strip reverse>
          <v-btn
            type="submit"
            color="error"
            variant="flat"
            :disabled="busy || !canRebuild"
            >{{ $t("rebuild") }}</v-btn
          >
          <v-btn variant="flat" @click="rebuildVisible = false">{{
            $t("cancel")
          }}</v-btn>
        </s-strip>
      </s-form>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import {
  mdiContentCopy,
  mdiCounter,
  mdiDatabaseRefreshOutline,
  mdiDeleteSweepOutline,
  mdiFilterOutline,
  mdiIdentifier,
  mdiShapeOutline,
  mdiTrashCanOutline,
} from "@mdi/js";
import { useDebounceFn } from "@vueuse/core";
import { useI18n } from "vue-i18n";
import { recallApi } from "@/api";
import type {
  Event,
  EventStore,
  EventStoreResponse,
  EventType,
  EventSpecification,
  Projection,
  Rebuild,
  RebuildResult,
} from "@/portal";
import { useFilterBar, type FilterDefinition } from "@/composables/useFilterBar";
import { useFindInResults } from "@/composables/useFindInResults";
import { useConfirmationStore } from "@/stores/confirmation";
import { useRecallStore } from "@/stores/recall";
import { useSnackbarStore } from "@/stores/snackbar";

const confirmationStore = useConfirmationStore();
const recallStore = useRecallStore();

const eventStoreName = computed({
  get: () => recallStore.name ?? undefined,
  set: (value?: string) => {
    if (value) {
      recallStore.select(value);
    }
  },
});

const { t } = useI18n({ useScope: "global" });
const busy = ref(false);
const sequenceNumberStartDisplay = ref(0);
const sequenceNumberEndDisplay = ref(0);
const sequenceNumberStart = ref(0);
const specification = reactive<EventSpecification>({ maximumRows: 100 });
const selected: Ref<Event[]> = ref([]);

type FilterKey = "id" | "sequenceNumber" | "eventTypes";

const filterBar = useFilterBar<FilterKey>({
  definitions: [
    { key: "id", title: t("id"), icon: mdiIdentifier },
    {
      key: "sequenceNumber",
      title: t("sequence-number-start"),
      icon: mdiCounter,
    },
    { key: "eventTypes", title: t("event-type"), icon: mdiShapeOutline },
  ],
  hasValue: (key) => {
    switch (key) {
      case "id": {
        return !!specification.id;
      }
      case "sequenceNumber": {
        // A clearable number input sets its model to null.
        return (
          specification.sequenceNumberStart !== null &&
          specification.sequenceNumberStart !== undefined
        );
      }
      case "eventTypes": {
        return (specification.eventTypes?.length ?? 0) > 0;
      }
    }
  },
  clear: (key) => {
    switch (key) {
      case "id": {
        specification.id = undefined;
        break;
      }
      case "sequenceNumber": {
        specification.sequenceNumberStart = undefined;
        break;
      }
      case "eventTypes": {
        specification.eventTypes = undefined;
        break;
      }
    }
  },
});

const describeFilter = (filter: FilterDefinition<FilterKey>) => {
  let value = "";

  switch (filter.key) {
    case "id": {
      value = specification.id ?? "";
      break;
    }
    case "sequenceNumber": {
      value = `${specification.sequenceNumberStart ?? ""}`;
      break;
    }
    case "eventTypes": {
      const types = specification.eventTypes ?? [];

      value =
        types.length > 2
          ? `${types.slice(0, 2).join(", ")} (+${types.length - 2})`
          : types.join(", ");
      break;
    }
  }

  return value ? `${filter.title}: ${value}` : filter.title;
};

const filterByEventType = (eventType: string) => {
  const types = specification.eventTypes ?? [];

  if (!types.includes(eventType)) {
    specification.eventTypes = [...types, eventType];
  }
};

const headers: any = [
  {
    value: "action",
    headerProps: {
      class: "w-1",
    },
  },
  {
    title: "#",
    key: "sequenceNumber",
    value: "primitiveEvent.sequenceNumber",
    headerProps: {
      class: "w-2 whitespace-nowrap",
    },
    cellProps: {
      class: "py-2",
    },
  },
  {
    title: t("event-type"),
    key: "eventType",
    value: "primitiveEvent.eventType",
  },
  {
    title: t("id"),
    value: "primitiveEvent.id",
    headerProps: {
      class: "w-80",
    },
  },
  {
    title: t("version"),
    value: "primitiveEvent.version",
    headerProps: {
      class: "w-2",
    },
  },
];

const active = ref<Event>();

const formatDomainEvent = (domainEvent: string) => {
  try {
    return JSON.stringify(JSON.parse(domainEvent), null, 2);
  } catch {
    return domainEvent;
  }
};

const copyIdToClipboard = async (id: string) => {
  await navigator.clipboard.writeText(id);

  useSnackbarStore().open(t("copied"));
};

const rowProps = ({ item }: { item: Event }) => {
  const isActive =
    item.primitiveEvent.sequenceNumber ===
    active.value?.primitiveEvent.sequenceNumber;

  return {
    class: "cursor-pointer",
    style: isActive
      ? "background-color: rgba(var(--v-theme-primary), 0.12)"
      : undefined,
  };
};

const events: Ref<Event[]> = ref([]);
const eventTypes: Ref<EventType[]> = ref([]);

// The recorded date and domain event are only shown in the detail panel, but should still be found.
const { search, displayedItems } = useFindInResults(events, [
  ...headers,
  { value: "primitiveEvent.recordedAt" },
  { value: "domainEvent" },
]);

let latestRequest = 0;

const refreshEvents = async () => {
  const request = ++latestRequest;

  busy.value = true;

  try {
    const { data } = await recallApi.post<EventStoreResponse<Event>>(
      "/events/search",
      { ...specification, id: specification.id || undefined },
    );

    // Filters are applied as they change, so a slower, earlier response should not replace a later one.
    if (request !== latestRequest) {
      return;
    }

    if (data.exception) {
      useSnackbarStore().add({ message: data.exception, type: "error" });
    }

    events.value = data.items;

    // Keep the same event open across refreshes, otherwise show the first one.
    active.value =
      data.items.find(
        (item) =>
          item.primitiveEvent.sequenceNumber ===
          active.value?.primitiveEvent.sequenceNumber,
      ) ?? data.items[0];

    if (events.value.length > 0) {
      sequenceNumberStartDisplay.value =
        events.value[0].primitiveEvent.sequenceNumber;
      sequenceNumberEndDisplay.value =
        events.value[events.value.length - 1].primitiveEvent.sequenceNumber;
      sequenceNumberStart.value = sequenceNumberEndDisplay.value + 1;
    }
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    if (request === latestRequest) {
      busy.value = false;
    }
  }
};

const refreshDebounced = useDebounceFn(refreshEvents, 400);

watch(specification, refreshDebounced, { deep: true });

const refreshEventTypes = async () => {
  busy.value = true;

  eventTypes.value = [];

  try {
    const { data } = await recallApi.post<EventStoreResponse<EventType>>(
      "/event-types/search",
      {},
    );

    eventTypes.value = data.items;
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    busy.value = false;
  }
};

const remove = async () => {
  if (
    !selected.value.length ||
    !(
      await confirmationStore.show({
        messageText: t("_confirmation.remove-events", {
          count: selected.value.length,
          eventStore: recallStore.name,
        }),
      })
    ).confirmed
  ) {
    return;
  }

  busy.value = true;

  try {
    await recallApi.post("/events/delete", {
      sequenceNumbers:
        selected.value?.map(
          (item: Event) => item.primitiveEvent?.sequenceNumber,
        ) ?? [],
    });

    selected.value = [];
  } catch {
    // the failure has already been reported by the api interceptor

    return;
  } finally {
    busy.value = false;
  }

  await refreshEvents();
  await refreshEventTypes();
};

const removeFrom = async (sequenceNumber: number) => {
  if (
    !(
      await confirmationStore.show({
        messageText: t("_confirmation.remove-events-from", {
          sequenceNumber,
          eventStore: recallStore.name,
        }),
      })
    ).confirmed
  ) {
    return;
  }

  busy.value = true;

  try {
    const { data } = await recallApi.post<EventStoreResponse<number>>(
      "/events/remove-from",
      { sequenceNumberFromInclusive: sequenceNumber },
    );

    if (data.exception) {
      useSnackbarStore().add({ message: data.exception, type: "error" });
      return;
    }

    useSnackbarStore().open(
      t("_messages.events-removed", { count: data.items[0] ?? 0 }),
      10000,
    );

    selected.value = [];
  } catch {
    // the failure has already been reported by the api interceptor

    return;
  } finally {
    busy.value = false;
  }

  await refreshEvents();
  await refreshEventTypes();
};

const rebuildVisible = ref(false);
const projectionNames: Ref<string[]> = ref([]);

const projectionTables = computed(
  () => recallStore.selected?.projectionTables ?? [],
);

const rebuildState = reactive<Rebuild>({
  projectionNames: [],
  projectionTables: [],
});

const canRebuild = computed(
  () =>
    rebuildState.projectionNames.length > 0 ||
    rebuildState.projectionTables.length > 0,
);

const openRebuild = async () => {
  busy.value = true;

  try {
    const { data } = await recallApi.post<EventStoreResponse<Projection>>(
      "/projections/search",
      { nameMatch: "" },
    );

    if (data.exception) {
      useSnackbarStore().add({ message: data.exception, type: "error" });
      return;
    }

    projectionNames.value = data.items.map((item) => item.name);
  } catch {
    // the failure has already been reported by the api interceptor

    return;
  } finally {
    busy.value = false;
  }

  // A full rebuild is the default: every projection is reset and every projection table is cleared.
  rebuildState.projectionNames = [...projectionNames.value];
  rebuildState.projectionTables = [...projectionTables.value];

  rebuildVisible.value = true;
};

const rebuild = async () => {
  if (
    !canRebuild.value ||
    !(await confirmationStore.show({ messageKey: "_confirmation.rebuild" }))
      .confirmed
  ) {
    return;
  }

  busy.value = true;

  try {
    const { data } = await recallApi.post<EventStoreResponse<RebuildResult>>(
      "/events/rebuild",
      rebuildState,
    );

    if (data.exception) {
      useSnackbarStore().add({ message: data.exception, type: "error" });
      return;
    }

    const result = data.items[0];

    if (result) {
      useSnackbarStore().open(
        t("_messages.rebuild-completed", {
          rowsRemoved: Object.values(result.projectionTableRowsRemoved).reduce(
            (total, count) => total + count,
            0,
          ),
          projectionsReset: result.projectionsReset,
        }),
        10000,
      );
    }

    rebuildVisible.value = false;
    selected.value = [];
  } catch {
    // the failure has already been reported by the api interceptor

    return;
  } finally {
    busy.value = false;
  }

  await refreshEvents();
  await refreshEventTypes();
};

watch(
  () => recallStore.name,
  () => {
    refreshEvents();
    refreshEventTypes();
  },
);

onMounted(() => {
  refreshEvents();
  refreshEventTypes();
});
</script>
