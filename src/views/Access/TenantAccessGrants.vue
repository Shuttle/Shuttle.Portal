<template>
  <v-card flat>
    <v-card-title class="sv-card-title">
      <s-title :title="$t('tenant-access-grants')" />
    </v-card-title>
    <v-divider></v-divider>
    <s-filter-bar :bar="filterBar" :describe="describeFilter" @refresh="refresh">
      <template v-slot:presets>
        <v-chip-group :model-value="preset" mandatory filter color="primary" @update:model-value="applyPreset">
          <v-chip v-for="item in presets" :key="item.value" :value="item.value" variant="outlined" density="compact">
            {{ item.title }}
          </v-chip>
        </v-chip-group>
      </template>
      <template v-slot:options>
        <s-maximum-rows v-model="specification.maximumRows" />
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
      </template>
    </s-filter-bar>
    <v-divider></v-divider>
    <s-find-in-results v-model="search" :count="displayedItems.length" :total="items.length"
      :maximum-rows="specification.maximumRows" />
    <s-data-table
      :items="displayedItems"
      :headers="headers"
      :mobile="null"
      mobile-breakpoint="md"
      :loading="busy"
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
      <template v-slot:item.action="{ item }">
        <s-strip>
          <v-btn
            v-if="item.status === activeStatus && sessionStore.hasPermission(Permissions.TenantAccessGrants.Manage)"
            :icon="mdiCancel"
            size="x-small"
            v-tooltip="t('revoke')"
            :aria-label="t('revoke')"
            @click.stop="revoke(item)"
          />
          <v-btn
            :icon="mdiClipboardTextClockOutline"
            size="x-small"
            v-tooltip="t('view-access-log')"
            :aria-label="t('view-access-log')"
            @click.stop="viewLog(item)"
          />
        </s-strip>
      </template>
      <template v-slot:item.status="{ item }">
        <v-chip size="small" variant="tonal" :color="getStatusColor(item)">{{ getStatus(item) }}</v-chip>
      </template>
      <template v-slot:item.type="{ item }">
        <v-chip v-if="item.type === emergencyType" size="small" variant="tonal" color="warning">{{ getEmergency(item) }}</v-chip>
      </template>
      <template #expanded-row="{ columns, item }">
        <tr>
          <td :colspan="columns.length">
            <s-container show-border>
              <v-alert v-if="item.internal?.isNotificationWithheld" type="warning" variant="tonal" density="compact"
                class="mb-3">{{ t("notification-withheld") }}</v-alert>
              <dl class="grid grid-cols-1 gap-x-6 gap-y-2 md:grid-cols-[max-content_minmax(0,1fr)]">
                <template v-for="detail in getDetails(item)" :key="detail.title">
                  <dt class="text-medium-emphasis">{{ detail.title }}</dt>
                  <dd class="break-words">{{ detail.value }}</dd>
                </template>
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
import { useRouter } from "vue-router";
import {
  mdiApplicationOutline,
  mdiCancel,
  mdiClipboardTextClockOutline,
  mdiDomain,
} from "@mdi/js";
import { useDebounceFn } from "@vueuse/core";
import { useConfirmationStore } from "@/stores/confirmation";
import { useDateFormatter } from "@/composables/useDateFormatter";
import { useFilterBar, type FilterDefinition } from "@/composables/useFilterBar";
import { useFindInResults } from "@/composables/useFindInResults";
import { useSecureTableHeaders } from "@/composables/useSecureTableHeaders";
import { useTenantOptions } from "@/composables/useTenantOptions";
import Permissions from "@/permissions";
import type { TenantAccessGrant, TenantAccessGrantSpecification } from "@/portal";
import { useSessionStore } from "@/stores/session";

const activeStatus = 4;
const emergencyType = 2;

const confirmationStore = useConfirmationStore();
const sessionStore = useSessionStore();
const router = useRouter();
const { t } = useI18n({ useScope: "global" });
const { available: canFilterByTenant, tenants, getName: getTenantName } = useTenantOptions();

const busy: Ref<boolean> = ref(false);
const expanded: Ref<string[]> = ref([]);
const items: Ref<TenantAccessGrant[]> = ref([]);

const specification = reactive<TenantAccessGrantSpecification>({
  tenantId: undefined,
  application: "",
  shouldIncludeInactive: false,
  // the page is only available in the system tenant
  shouldIncludeInternal: true,
  isOutstanding: false,
  maximumRows: 100,
});

type PresetValue = "active" | "outstanding" | "all";

const presets: { value: PresetValue; title: string }[] = [
  { value: "active", title: t("active") },
  { value: "outstanding", title: t("awaiting-review") },
  { value: "all", title: t("all") },
];

const preset = computed<PresetValue>(() => {
  if (specification.isOutstanding) {
    return "outstanding";
  }

  return specification.shouldIncludeInactive ? "all" : "active";
});

const applyPreset = (value: PresetValue | undefined) => {
  if (!value) {
    return;
  }

  specification.isOutstanding = value === "outstanding";
  specification.shouldIncludeInactive = value === "all";
};

type FilterKey = "tenant" | "application";

const filterBar = useFilterBar<FilterKey>({
  definitions: [
    ...(canFilterByTenant
      ? [{ key: "tenant" as const, title: t("tenant"), icon: mdiDomain }]
      : []),
    { key: "application", title: t("application"), icon: mdiApplicationOutline },
  ],
  hasValue: (key) =>
    key === "tenant" ? !!specification.tenantId : !!specification.application,
  clear: (key) => {
    if (key === "tenant") {
      specification.tenantId = undefined;
    } else {
      specification.application = "";
    }
  },
  reset: () => applyPreset("active"),
  isDefault: () => preset.value === "active",
});

const describeFilter = (filter: FilterDefinition<FilterKey>) => {
  const value =
    filter.key === "tenant"
      ? getTenantName(specification.tenantId)
      : specification.application;

  return value ? `${filter.title}: ${value}` : filter.title;
};

const formatDate = (value?: string) => useDateFormatter(value).dateTime();

const getStatus = (item: TenantAccessGrant) =>
  t(`enums.tenant-access-grant-status.${item.status}`);

const getStatusColor = (item: TenantAccessGrant) => {
  switch (item.status) {
    case 1: {
      return "info";
    }
    case activeStatus: {
      return "success";
    }
    default: {
      return undefined;
    }
  }
};

const getEmergency = (item: TenantAccessGrant) =>
  item.type === emergencyType
    ? t(item.isUnapproved ? "emergency-unapproved" : "emergency")
    : "";

const getAccessType = (item: TenantAccessGrant) =>
  t(item.isWriteAllowed ? "access-type-write" : "access-type-read");

const headers = useSecureTableHeaders([
  {
    value: "action",
    headerProps: { class: "w-1" },
    filterable: false,
  },
  { title: t("application"), value: "application" },
  { title: t("tenant"), value: "tenantName" },
  { title: t("ticket"), value: "ticketReference" },
  { title: t("status"), key: "status", value: getStatus },
  { title: t("emergency"), key: "type", value: getEmergency },
  {
    title: t("scopes"),
    key: "scopes",
    value: (item: TenantAccessGrant) => item.scopes.join(", "),
  },
  { title: t("access-type"), key: "isWriteAllowed", value: getAccessType },
  {
    title: t("expires-at"),
    key: "expiresAt",
    value: (item: TenantAccessGrant) => formatDate(item.expiresAt),
  },
]);

const { search, displayedItems } = useFindInResults(items, headers);

const getDetails = (item: TenantAccessGrant) => {
  const internal = item.internal;

  const at = (date?: string, name?: string) => {
    const value = formatDate(date);

    return value && name ? t("value-by", { value, name }) : value;
  };

  return [
    { title: t("reason"), value: item.reason },
    { title: t("duration-hours"), value: item.durationHours },
    {
      title: t("category"),
      value: item.category
        ? t(`enums.emergency-access-category.${item.category}`)
        : null,
    },
    { title: t("requested"), value: at(item.requestedAt, item.requestedBy) },
    // no longer of interest once there has been a decision
    {
      title: t("lapses-at"),
      value: item.grantedAt || item.declinedAt ? null : at(item.lapsesAt),
    },
    { title: t("given"), value: at(item.grantedAt, item.grantedBy) },
    { title: t("declined"), value: at(item.declinedAt, item.declinedBy) },
    { title: t("revoked"), value: at(item.revokedAt, item.revokedBy) },
    { title: t("legal-basis"), value: internal?.legalBasis },
    {
      title: t("legal-basis-confirmed-by"),
      value: internal?.legalBasisConfirmedBy,
    },
    {
      title: t("notification-released"),
      value: at(
        internal?.notificationReleasedAt,
        internal?.notificationReleasedBy,
      ),
    },
    {
      title: t("review-due-at"),
      value: internal?.reviewedAt ? null : at(internal?.reviewDueAt),
    },
    { title: t("reviewed"), value: at(internal?.reviewedAt, internal?.reviewedBy) },
    {
      title: t("outcome"),
      value: internal?.reviewOutcome
        ? t(`enums.emergency-access-review-outcome.${internal.reviewOutcome}`)
        : null,
    },
    { title: t("review-notes"), value: internal?.reviewNotes },
  ].filter((detail) => !!detail.value);
};

let latestRequest = 0;

const refresh = async () => {
  const request = ++latestRequest;

  busy.value = true;

  try {
    const { data } = await accessApi.post<TenantAccessGrant[]>(
      "v1/tenant-access-grants/search",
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

const revoke = async (item: TenantAccessGrant) => {
  if (
    !(
      await confirmationStore.show({
        messageKey: "_confirmation.revoke-tenant-access",
      })
    ).confirmed
  ) {
    return;
  }

  busy.value = true;

  try {
    // without an identity it is revoked by the identity of the session, rather than by an application on behalf of someone
    await accessApi.post(`v1/tenant-access-grants/${item.id}/revoke`, {});
  } catch {
    // the failure has already been reported by the api interceptor
  }

  // also after a failure, since the access may have ended in the meantime
  await refresh();
};

const viewLog = (item: TenantAccessGrant) => {
  router.push({
    name: "tenant-access-log",
    query: { tenantAccessGrantId: item.id },
  });
};

onMounted(refresh);
</script>
