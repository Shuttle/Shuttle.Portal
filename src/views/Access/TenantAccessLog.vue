<template>
  <!-- the list is only hidden, so that its filters are still there once an entry is closed -->
  <s-list-view v-show="!isManaging" name="tenant-access-log" :title="t('tenant-access-log')" :list="list" :views="views"
    :filters="filters">
    <template #editor-tenant="{ specification: spec, set }">
      <v-autocomplete :model-value="spec.tenantId" :label="t('tenant')" :items="tenants" item-title="name" item-value="id"
        density="compact" variant="solo-filled" flat hide-details clearable autofocus
        @update:model-value="set('tenantId', $event)" />
    </template>
    <template #editor-application="{ specification: spec, set }">
      <v-text-field :model-value="spec.application" :label="t('application')" autocomplete="off" density="compact"
        variant="solo-filled" flat hide-details clearable autofocus @update:model-value="set('application', $event)" />
    </template>
    <template #editor-outcome="{ specification: spec, set }">
      <v-select :model-value="spec.outcome" :label="t('outcome')" :items="outcomes" density="compact"
        variant="solo-filled" flat hide-details clearable @update:model-value="set('outcome', $event)" />
    </template>
    <template #editor-accessedAt="{ specification: spec, set }">
      <s-date-range-filter :from="spec.accessedAtFromInclusive" :to="spec.accessedAtToExclusive"
        :precision="accessedAtPrecision" to-exclusive @update:from="set('accessedAtFromInclusive', $event)"
        @update:to="set('accessedAtToExclusive', $event)" />
    </template>
    <template #editor-grant="{ specification: spec }">
      <DetailList
        :items="[{ title: t('ticket'), value: grantTicket }, { title: t('id'), value: spec.tenantAccessGrantId }]" />
    </template>
    <template #item-actions="{ item }">
      <s-btn-view :permission="Permissions.TenantAccessGrants.View" @click="show(item)" />
    </template>
    <template #item.outcome="{ item, value }">
      <v-chip size="small" variant="tonal" :color="getOutcomeColor(item)">{{ value }}</v-chip>
    </template>
    <template #item.operation="{ item, value }">
      <div class="flex flex-col py-1">
        <div>{{ value }}</div>
        <div v-if="item.scope" class="text-sm font-normal text-neutral-600 dark:text-neutral-400">{{ item.scope }}</div>
      </div>
    </template>
  </s-list-view>
  <router-view v-if="isManaging" :find="find" />
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import {
  mdiApplicationOutline,
  mdiCalendarClock,
  mdiCardAccountDetailsOutline,
  mdiDomain,
  mdiKeyChainVariant,
  mdiListStatus,
  mdiTable,
} from "@mdi/js";
import { accessApi } from "@/api";
import DetailList from "@/components/DetailList.vue";
import ListCards from "@/components/List/ListCards.vue";
import ListTable from "@/components/List/ListTable.vue";
import { useDateFormatter } from "@/composables/useDateFormatter";
import { describeDateRange, type TimePrecision } from "@/composables/useDateRange";
import type { ListFilter } from "@/composables/useListFilters";
import type { ListViewDefinition } from "@/composables/useListView";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import { useSearchList } from "@/composables/useSearchList";
import { useTenantOptions } from "@/composables/useTenantOptions";
import Permissions from "@/permissions";
import type { TenantAccessLog, TenantAccessLogSpecification } from "@/portal";
import { useDrawerStore } from "@/stores/drawer";

const route = useRoute();
const router = useRouter();
const drawerStore = useDrawerStore();
const { t } = useI18n({ useScope: "global" });
const { getRecordRoute } = useRecordRoutes("tenant-access-log-entry");
const { available: canFilterByTenant, tenants, getName: getTenantName } = useTenantOptions();

// Used by both the date range editor and the chip text so that they cannot drift apart.
const accessedAtPrecision: TimePrecision = "Minute";

const specification = reactive<TenantAccessLogSpecification>({
  tenantAccessGrantId:
    typeof route.query.tenantAccessGrantId === "string" ? route.query.tenantAccessGrantId : undefined,
  pageSize: 100,
});

const outcomes = [1, 2, 3].map((value) => ({
  title: t(`enums.tenant-access-outcome.${value}`),
  value,
}));

const getOutcome = (item: TenantAccessLog) => t(`enums.tenant-access-outcome.${item.outcome}`);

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

const filters = computed<ListFilter[]>(() => [
  // can only be selected from the grants
  ...(specification.tenantAccessGrantId
    ? [
        {
          key: "grant",
          label: t("ticket"),
          icon: mdiKeyChainVariant,
          fields: ["tenantAccessGrantId"],
          describe: () => grantTicket.value,
        },
      ]
    : []),
  ...(canFilterByTenant
    ? [
        {
          key: "tenant",
          label: t("tenant"),
          icon: mdiDomain,
          fields: ["tenantId"],
          describe: (spec: Record<string, any>) => getTenantName(spec.tenantId),
        },
      ]
    : []),
  {
    key: "application",
    label: t("application"),
    icon: mdiApplicationOutline,
    fields: ["application"],
    describe: (spec) => spec.application,
  },
  {
    key: "outcome",
    label: t("outcome"),
    icon: mdiListStatus,
    fields: ["outcome"],
    describe: (spec) => outcomes.find((item) => item.value === spec.outcome)?.title,
  },
  {
    key: "accessedAt",
    label: t("accessed-at"),
    icon: mdiCalendarClock,
    fields: ["accessedAtFromInclusive", "accessedAtToExclusive"],
    wide: true,
    describe: (spec) =>
      describeDateRange(spec.accessedAtFromInclusive, spec.accessedAtToExclusive, {
        precision: accessedAtPrecision,
        toExclusive: true,
      }),
  },
]);

const views: ListViewDefinition[] = [
  {
    key: "table",
    label: t("table"),
    icon: mdiTable,
    component: ListTable,
    hideOnMobile: true,
    options: { itemsPerPage: 25 },
  },
  {
    key: "cards",
    label: t("cards"),
    icon: mdiCardAccountDetailsOutline,
    component: ListCards,
    options: { titleKey: "operation", subtitleKey: "accessedAt" },
  },
];

const list = useSearchList<TenantAccessLog>({
  api: accessApi,
  path: "v1/tenant-access-log/search",
  specification,
  // the page is only available in the system tenant
  fixed: { shouldIncludeInternal: true },
  maximumRowsKey: "pageSize",
  headers: [
    {
      title: t("accessed-at"),
      key: "accessedAt",
      value: (item: TenantAccessLog) => useDateFormatter(item.accessedAt).dateTime(),
    },
    { title: t("accessed-by"), value: "identityName" },
    { title: t("outcome"), key: "outcome", value: getOutcome },
    { title: t("application"), value: "application" },
    { title: t("tenant"), value: "tenantName" },
    { title: t("operation"), value: "operation", searchValues: ["scope"] },
    {
      title: t("access-type"),
      key: "isWrite",
      value: (item: TenantAccessLog) => t(item.isWrite ? "log-access-write" : "log-access-read"),
    },
    { title: t("ticket"), value: "ticketReference" },
    { title: t("records"), value: "recordCount" },
  ],
});

const { items, refresh } = list;

const grantTicket = computed(
  () =>
    items.value.find((item) => item.tenantAccessGrantId === specification.tenantAccessGrantId)?.ticketReference,
);

const isManaging = computed(() => !!route.params.id);

const show = (item: TenantAccessLog) => {
  const to = getRecordRoute(item.id, true);

  if (to) {
    router.push(to);
  }
};

// the first search, which an entry that is opened by its address has to wait for
const loaded = refresh();

// The API cannot return or search for a single entry, so only those that the list has loaded can be found.
const find = async (id: string) => {
  await loaded;

  return items.value.find((item) => item.id === id);
};

// otherwise the filter would return when the page is reloaded
watch(
  () => specification.tenantAccessGrantId,
  (value) => {
    if (!value && route.query.tenantAccessGrantId) {
      router.replace({ query: {} });
    }
  },
);

onMounted(() =>
  drawerStore.initialize({
    refresh,
    parentPath: "/tenant-access-log",
  }),
);
</script>
