<template>
  <v-card flat>
    <v-card-title class="sv-card-title">
      <s-title :title="$t('tenant-access-log')" />
    </v-card-title>
    <v-divider></v-divider>
    <s-filter-bar :bar="filterBar" :describe="describeFilter" @refresh="refresh">
      <template v-slot:options>
        <s-maximum-rows v-model="specification.pageSize" />
      </template>
      <template v-slot:chips>
        <!-- can only be selected from the grants -->
        <v-chip v-if="specification.tenantAccessGrantId" closable :prepend-icon="mdiKeyChainVariant" variant="tonal"
          color="primary" @click:close="clearGrant">
          {{ t("ticket") }}{{ grantTicket ? `: ${grantTicket}` : "" }}
        </v-chip>
      </template>
      <template v-slot:editor="{ filter }">
        <div v-if="filter.key === 'tenant'" class="p-3">
          <v-autocomplete v-model="specification.tenantId" :label="t('tenant')" :items="tenants" item-title="name"
            item-value="id" density="compact" variant="solo-filled" flat hide-details clearable
            autofocus></v-autocomplete>
        </div>
        <div v-else-if="filter.key === 'application'" class="p-3">
          <s-text-field v-model="specification.application" :label="t('application')" density="compact"
            variant="solo-filled" flat hide-details clearable autofocus></s-text-field>
        </div>
        <div v-else-if="filter.key === 'outcome'" class="p-3">
          <v-select v-model="specification.outcome" :label="t('outcome')" :items="outcomes" density="compact"
            variant="solo-filled" flat hide-details clearable></v-select>
        </div>
        <s-date-range-filter v-else-if="filter.key === 'accessedAt'"
          v-model:from="specification.accessedAtFromInclusive" v-model:to="specification.accessedAtToExclusive"
          :precision="accessedAtPrecision" to-exclusive />
      </template>
    </s-filter-bar>
    <v-divider></v-divider>
    <s-find-in-results v-model="search" :count="displayedItems.length" :total="items.length"
      :maximum-rows="specification.pageSize" />
    <s-data-table
      :items="displayedItems"
      :headers="headers"
      :mobile="null"
      mobile-breakpoint="md"
      :loading="busy"
      :items-per-page="25"
      show-expand
      v-model:expanded="expanded"
      item-value="id"
      expand-on-click
    >
      <template v-slot:no-data>
        <div class="p-4 text-center">
          <div>{{ t("table-empty") }}</div>
          <s-clear-filters v-if="filterBar.hasNonDefaultFilters" class="mt-2" :bar="filterBar" />
        </div>
      </template>
      <template v-slot:item.outcome="{ item }">
        <v-chip size="small" variant="tonal" :color="getOutcomeColor(item)">{{ getOutcome(item) }}</v-chip>
      </template>
      <template #expanded-row="{ columns, item }">
        <tr>
          <td :colspan="columns.length">
            <s-container show-border>
              <dl class="grid grid-cols-1 gap-x-6 gap-y-2 md:grid-cols-[max-content_minmax(0,1fr)]">
                <dt class="text-medium-emphasis">{{ t("filters-used") }}</dt>
                <dd class="break-words">{{ item.filterNames.join(", ") || t("none") }}</dd>
                <dt class="text-medium-emphasis">{{ t("record-ids") }}</dt>
                <dd class="break-words">
                  <div v-for="id in item.recordIds" :key="id">{{ id }}</div>
                  <span v-if="item.recordIds.length === 0">{{ t("none") }}</span>
                </dd>
              </dl>
            </s-container>
          </td>
        </tr>
      </template>
    </s-data-table>
  </v-card>
</template>

<script setup lang="ts">
import { accessApi } from "@/api";
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import {
  mdiApplicationOutline,
  mdiCalendarClock,
  mdiDomain,
  mdiKeyChainVariant,
  mdiListStatus,
} from "@mdi/js";
import { useDebounceFn } from "@vueuse/core";
import { useDateFormatter } from "@/composables/useDateFormatter";
import { describeDateRange, type TimePrecision } from "@/composables/useDateRange";
import { useFilterBar, type FilterDefinition } from "@/composables/useFilterBar";
import { useFindInResults } from "@/composables/useFindInResults";
import { useSecureTableHeaders } from "@/composables/useSecureTableHeaders";
import { useTenantOptions } from "@/composables/useTenantOptions";
import type { TenantAccessLog, TenantAccessLogSpecification } from "@/portal";

const { t } = useI18n({ useScope: "global" });
const route = useRoute();
const router = useRouter();
const { available: canFilterByTenant, tenants, getName: getTenantName } = useTenantOptions();

const busy: Ref<boolean> = ref(false);
const expanded: Ref<string[]> = ref([]);
const items: Ref<TenantAccessLog[]> = ref([]);

// Used by both the date range editor and the chip text so that they cannot drift apart.
const accessedAtPrecision: TimePrecision = "Minute";

const specification = reactive<TenantAccessLogSpecification>({
  tenantId: undefined,
  application: "",
  tenantAccessGrantId:
    typeof route.query.tenantAccessGrantId === "string"
      ? route.query.tenantAccessGrantId
      : undefined,
  outcome: undefined,
  accessedAtFromInclusive: undefined,
  accessedAtToExclusive: undefined,
  // the page is only available in the system tenant
  shouldIncludeInternal: true,
  pageSize: 100,
});

const outcomes = [1, 2, 3].map((value) => ({
  title: t(`enums.tenant-access-outcome.${value}`),
  value,
}));

const getOutcome = (item: TenantAccessLog) =>
  t(`enums.tenant-access-outcome.${item.outcome}`);

const getOutcomeColor = (item: TenantAccessLog) => {
  switch (item.outcome) {
    case 1: {
      return "success";
    }
    case 2: {
      return "error";
    }
    default: {
      return "warning";
    }
  }
};

const grantTicket = computed(
  () =>
    items.value.find(
      (item) => item.tenantAccessGrantId === specification.tenantAccessGrantId,
    )?.ticketReference,
);

const clearGrant = () => {
  specification.tenantAccessGrantId = undefined;

  // otherwise the filter would return when the page is reloaded
  if (route.query.tenantAccessGrantId) {
    router.replace({ query: {} });
  }
};

type FilterKey = "tenant" | "application" | "outcome" | "accessedAt";

const filterBar = useFilterBar<FilterKey>({
  definitions: [
    ...(canFilterByTenant
      ? [{ key: "tenant" as const, title: t("tenant"), icon: mdiDomain }]
      : []),
    { key: "application", title: t("application"), icon: mdiApplicationOutline },
    { key: "outcome", title: t("outcome"), icon: mdiListStatus },
    {
      key: "accessedAt",
      title: t("accessed-at"),
      icon: mdiCalendarClock,
      wide: true,
    },
  ],
  hasValue: (key) => {
    switch (key) {
      case "tenant": {
        return !!specification.tenantId;
      }
      case "application": {
        return !!specification.application;
      }
      case "outcome": {
        return !!specification.outcome;
      }
      case "accessedAt": {
        return (
          !!specification.accessedAtFromInclusive ||
          !!specification.accessedAtToExclusive
        );
      }
    }
  },
  clear: (key) => {
    switch (key) {
      case "tenant": {
        specification.tenantId = undefined;
        break;
      }
      case "application": {
        specification.application = "";
        break;
      }
      case "outcome": {
        specification.outcome = undefined;
        break;
      }
      case "accessedAt": {
        specification.accessedAtFromInclusive = undefined;
        specification.accessedAtToExclusive = undefined;
        break;
      }
    }
  },
  reset: clearGrant,
  isDefault: () => !specification.tenantAccessGrantId,
});

const describeFilter = (filter: FilterDefinition<FilterKey>) => {
  let value = "";

  switch (filter.key) {
    case "tenant": {
      value = getTenantName(specification.tenantId);
      break;
    }
    case "application": {
      value = specification.application;
      break;
    }
    case "outcome": {
      value =
        outcomes.find((item) => item.value === specification.outcome)?.title ??
        "";
      break;
    }
    case "accessedAt": {
      value = describeDateRange(
        specification.accessedAtFromInclusive,
        specification.accessedAtToExclusive,
        { precision: accessedAtPrecision, toExclusive: true },
      );
      break;
    }
  }

  return value ? `${filter.title}: ${value}` : filter.title;
};

const headers = useSecureTableHeaders([
  {
    title: t("accessed-at"),
    key: "accessedAt",
    value: (item: TenantAccessLog) =>
      useDateFormatter(item.accessedAt).dateTime(),
  },
  { title: t("accessed-by"), value: "identityName" },
  { title: t("outcome"), key: "outcome", value: getOutcome },
  { title: t("application"), value: "application" },
  { title: t("tenant"), value: "tenantName" },
  { title: t("scope"), value: "scope" },
  { title: t("operation"), value: "operation" },
  {
    title: t("access-type"),
    key: "isWrite",
    value: (item: TenantAccessLog) =>
      t(item.isWrite ? "log-access-write" : "log-access-read"),
  },
  { title: t("ticket"), value: "ticketReference" },
  { title: t("records"), value: "recordCount" },
]);

const { search, displayedItems } = useFindInResults(items, headers);

let latestRequest = 0;

const refresh = async () => {
  const request = ++latestRequest;

  busy.value = true;

  try {
    const { data } = await accessApi.post<TenantAccessLog[]>(
      "v1/tenant-access-log/search",
      { ...specification, application: specification.application ?? "" },
    );

    // Filters are applied as they change, so a slower, earlier response should not replace a later one.
    if (data && request === latestRequest) {
      items.value = data;
    }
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

onMounted(refresh);
</script>
