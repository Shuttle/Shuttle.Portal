<template>
  <v-card flat>
    <v-card-title class="sv-card-title">
      <s-title :title="$t('schedules')" />
    </v-card-title>
    <v-divider></v-divider>
    <s-filter-bar :bar="filterBar" :describe="describeFilter" @refresh="refresh">
      <template v-slot:editor="{ filter }">
        <div v-if="filter.key === 'name'" class="p-3">
          <s-text-field v-model="specification.nameMatch" :label="t('name')" density="compact" variant="solo-filled"
            flat hide-details clearable autofocus></s-text-field>
        </div>
        <s-date-range-filter v-else-if="filter.key === 'nextNotificationAt'"
          v-model:from="specification.nextNotificationAtFromInclusive"
          v-model:to="specification.nextNotificationAtToExclusive" to-exclusive
          :precision="nextNotificationAtPrecision" :max="null" :presets="['today']" />
      </template>
    </s-filter-bar>
    <v-divider></v-divider>
    <s-find-in-results v-model="search" :count="displayedItems.length" :total="items.length" />
    <s-data-table :items="displayedItems" :headers="headers" :sort-by="sortBy" :mobile="null" mobile-breakpoint="md"
      :loading="busy">
      <template v-slot:no-data>
        <div class="p-4 text-center">
          <div>{{ t("table-empty") }}</div>
          <s-clear-filters v-if="filterBar.hasNonDefaultFilters" class="mt-2" :bar="filterBar" />
        </div>
      </template>
      <template v-slot:header.action="">
        <s-strip>
          <s-btn-add :permission="Permissions.Schedules.Manage" @click="show()"></s-btn-add>
        </s-strip>
      </template>
      <template v-slot:item.action="{ item }">
        <s-strip>
          <s-btn-edit @click="show(item)" />
          <v-btn :icon="mdiDelete" size="x-small" v-tooltip="t('remove')" @click.stop="remove(item)" />
        </s-strip>
      </template>
      <template v-slot:item.name="{ item }">
        <span class="cursor-pointer" v-tooltip="t('filter-by-value', { value: item.name })"
          @click.stop="specification.nameMatch = item.name">{{ item.name }}</span>
      </template>
    </s-data-table>
  </v-card>
  <s-drawer></s-drawer>
</template>

<script setup lang="ts">
import { schedulingApi } from "@/api";
import { useI18n } from "vue-i18n";
import { mdiCalendarRange, mdiDelete, mdiFormTextbox } from "@mdi/js";
import { useDebounceFn } from "@vueuse/core";
import { useRouter } from "vue-router";
import { useDateFormatter } from "@/composables/useDateFormatter";
import { describeDateRange, type TimePrecision } from "@/composables/useDateRange";
import { useFilterBar, type FilterDefinition } from "@/composables/useFilterBar";
import { useFindInResults } from "@/composables/useFindInResults";
import { useSecureTableHeaders } from "@/composables/useSecureTableHeaders";
import Permissions from "@/permissions";
import type { Schedule, ScheduleSpecification } from "@/portal";
import { useConfirmationStore } from "@/stores/confirmation";
import { useDrawerStore } from "@/stores/drawer";

const confirmationStore = useConfirmationStore();
const drawerStore = useDrawerStore();
const { t } = useI18n({ useScope: "global" });
const router = useRouter();

const busy: Ref<boolean> = ref(false);
const items: Ref<Schedule[]> = ref([]);
const specification = reactive<ScheduleSpecification>({ nameMatch: "" });

// Used by both the date range editor and the chip text so that they cannot drift apart.
const nextNotificationAtPrecision: TimePrecision = "Minute";

type FilterKey = "name" | "nextNotificationAt";

const filterBar = useFilterBar<FilterKey>({
  definitions: [
    { key: "name", title: t("name"), icon: mdiFormTextbox },
    {
      key: "nextNotificationAt",
      title: t("next-notification-at"),
      icon: mdiCalendarRange,
      wide: true,
    },
  ],
  hasValue: (key) => {
    switch (key) {
      case "name": {
        return !!specification.nameMatch;
      }
      case "nextNotificationAt": {
        return (
          !!specification.nextNotificationAtFromInclusive ||
          !!specification.nextNotificationAtToExclusive
        );
      }
    }
  },
  clear: (key) => {
    switch (key) {
      case "name": {
        specification.nameMatch = "";
        break;
      }
      case "nextNotificationAt": {
        specification.nextNotificationAtFromInclusive = undefined;
        specification.nextNotificationAtToExclusive = undefined;
        break;
      }
    }
  },
});

const describeFilter = (filter: FilterDefinition<FilterKey>) => {
  let value = "";

  switch (filter.key) {
    case "name": {
      value = specification.nameMatch ?? "";
      break;
    }
    case "nextNotificationAt": {
      value = describeDateRange(
        specification.nextNotificationAtFromInclusive,
        specification.nextNotificationAtToExclusive,
        { precision: nextNotificationAtPrecision, toExclusive: true },
      );
      break;
    }
  }

  return value ? `${filter.title}: ${value}` : filter.title;
};

const sortBy = [{ key: "name", order: "asc" as const }];

const headers = useSecureTableHeaders([
  {
    value: "action",
    headerProps: {
      class: "w-1",
    },
    permission: Permissions.Schedules.Manage,
    filterable: false,
  },
  {
    title: t("name"),
    value: "name",
  },
  {
    title: t("cron-expression"),
    value: "cronExpression",
  },
  {
    title: t("next-notification-at"),
    key: "nextNotificationAt",
    value: (item: Schedule) => useDateFormatter(item.nextNotificationAt).dateTime(),
  },
  {
    title: t("inbox-work-queue-uri"),
    key: "inboxWorkQueueUri",
    value: (item: Schedule) => item.inboxWorkQueueUri || t("published-to-subscribers"),
  },
  {
    title: t("id"),
    value: "id",
  },
]);

const { search, displayedItems } = useFindInResults(items, headers);

let latestRequest = 0;

const refresh = async () => {
  const request = ++latestRequest;

  busy.value = true;

  try {
    // Clearing the text field sets its model to null, which the API does not accept.
    const response = await schedulingApi.post<Schedule[]>("v1/schedules/search", {
      ...specification,
      nameMatch: specification.nameMatch ?? "",
    });

    // Filters are applied as they change, so a slower, earlier response should not replace a later one.
    if (request !== latestRequest || !response?.data) {
      return;
    }

    items.value = response.data;
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    if (request === latestRequest) {
      busy.value = false;
    }
  }
};

const refreshDebounced = useDebounceFn(refresh, 400);

watch(specification, refreshDebounced, { deep: true });

const show = (item?: Schedule) => {
  router.push({ name: "schedule", params: { id: item?.id } });
};

const remove = async (item: Schedule) => {
  if (!(await confirmationStore.show({ messageKey: "_confirmation.remove" })).confirmed) {
    return;
  }

  busy.value = true;

  try {
    await schedulingApi.delete(`v1/schedules/${item.id}`);
    await refresh();
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    busy.value = false;
  }
};

onMounted(() => {
  drawerStore.initialize({
    refresh: refresh,
    parentPath: "/scheduling/schedules",
  });

  refresh();
});
</script>
