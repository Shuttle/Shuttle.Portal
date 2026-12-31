<template>
  <!-- the list is only hidden, so that its filters are still there once a grant is closed -->
  <s-list-view v-show="!isManaging" name="tenant-access-grants" :title="t('tenant-access-grants')" :list="list"
    :views="views" :filters="filters" :presets="presets">
    <template #editor-tenant="{ specification: spec, set }">
      <v-autocomplete :model-value="spec.tenantId" :label="t('tenant')" :items="tenants" item-title="name" item-value="id"
        density="compact" variant="solo-filled" flat hide-details clearable autofocus
        @update:model-value="set('tenantId', $event)" />
    </template>
    <template #editor-application="{ specification: spec, set }">
      <v-text-field :model-value="spec.application" :label="t('application')" autocomplete="off" density="compact"
        variant="solo-filled" flat hide-details clearable autofocus @update:model-value="set('application', $event)" />
    </template>
    <template #item-actions="{ item }">
      <s-strip>
        <s-btn-view :permission="Permissions.TenantAccessGrants.View" @click="show(item)" />
        <v-btn v-if="canRevoke(item)" :icon="mdiCancel" size="x-small" v-tooltip="t('revoke')"
          :aria-label="t('revoke')" @click.stop="revoke(item)" />
        <v-btn :icon="mdiClipboardTextClockOutline" size="x-small" v-tooltip="t('view-access-log')"
          :aria-label="t('view-access-log')" @click.stop="viewLog(item)" />
      </s-strip>
    </template>
    <template #item.status="{ item, value }">
      <v-chip size="small" variant="tonal" :color="getStatusColor(item)">{{ value }}</v-chip>
    </template>
    <template #item.type="{ value }">
      <v-chip v-if="value" size="small" variant="tonal" color="warning">{{ value }}</v-chip>
    </template>
    <template #item.scopes="{ item }">
      <div class="flex flex-col py-1">
        <div>{{ item.scopes.join(", ") }}</div>
        <div class="text-sm font-normal text-neutral-600 dark:text-neutral-400">{{ getAccessType(item) }}</div>
      </div>
    </template>
  </s-list-view>
  <router-view v-if="isManaging" />
</template>

<script setup lang="ts">
import { computed, onMounted, reactive } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import {
  mdiApplicationOutline,
  mdiCancel,
  mdiCardAccountDetailsOutline,
  mdiClipboardTextClockOutline,
  mdiDomain,
  mdiTable,
} from "@mdi/js";
import { accessApi } from "@/api";
import ListCards from "@/components/List/ListCards.vue";
import ListTable from "@/components/List/ListTable.vue";
import { useDateFormatter } from "@/composables/useDateFormatter";
import type { ListFilter, ListFilterPreset } from "@/composables/useListFilters";
import type { ListViewDefinition } from "@/composables/useListView";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import { useSearchList } from "@/composables/useSearchList";
import { useTenantAccessGrantText } from "@/composables/useTenantAccessGrantText";
import { useTenantOptions } from "@/composables/useTenantOptions";
import { TenantAccessGrantStatus } from "@/enums";
import Permissions from "@/permissions";
import type { TenantAccessGrant, TenantAccessGrantSpecification } from "@/portal";
import { useConfirmationStore } from "@/stores/confirmation";
import { useDrawerStore } from "@/stores/drawer";
import { useSessionStore } from "@/stores/session";

const route = useRoute();
const router = useRouter();
const confirmationStore = useConfirmationStore();
const drawerStore = useDrawerStore();
const sessionStore = useSessionStore();
const { t } = useI18n({ useScope: "global" });
const { getRecordRoute } = useRecordRoutes("tenant-access-grant");
const { getStatus, getStatusColor, getEmergency, getAccessType } = useTenantAccessGrantText();
const { available: canFilterByTenant, tenants, getName: getTenantName } = useTenantOptions();

const specification = reactive<TenantAccessGrantSpecification>({ maximumRows: 100 });

// a preset that is not selected has no value, since it would otherwise be seen as a filter
const applyPreset = (spec: Record<string, any>, isOutstanding: boolean, shouldIncludeInactive: boolean) => {
  spec.isOutstanding = isOutstanding || undefined;
  spec.shouldIncludeInactive = shouldIncludeInactive || undefined;
};

const presets: ListFilterPreset[] = [
  {
    key: "active",
    label: t("active"),
    active: (spec) => !spec.isOutstanding && !spec.shouldIncludeInactive,
    apply: (spec) => applyPreset(spec, false, false),
  },
  {
    key: "outstanding",
    label: t("awaiting-review"),
    active: (spec) => !!spec.isOutstanding,
    apply: (spec) => applyPreset(spec, true, false),
  },
  {
    key: "all",
    label: t("all"),
    active: (spec) => !spec.isOutstanding && !!spec.shouldIncludeInactive,
    apply: (spec) => applyPreset(spec, false, true),
  },
];

const filters: ListFilter[] = [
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
];

const views: ListViewDefinition[] = [
  {
    key: "table",
    label: t("table"),
    icon: mdiTable,
    component: ListTable,
    hideOnMobile: true,
  },
  {
    key: "cards",
    label: t("cards"),
    icon: mdiCardAccountDetailsOutline,
    component: ListCards,
    options: { titleKey: "ticketReference", subtitleKey: "application" },
  },
];

const list = useSearchList<TenantAccessGrant>({
  api: accessApi,
  path: "v1/tenant-access-grants/search",
  specification,
  // the page is only available in the system tenant
  fixed: { shouldIncludeInternal: true },
  maximumRowsKey: "maximumRows",
  headers: [
    { title: t("application"), value: "application" },
    { title: t("tenant"), value: "tenantName" },
    { title: t("ticket"), value: "ticketReference" },
    { title: t("status"), key: "status", value: getStatus },
    { title: t("emergency"), key: "type", value: getEmergency },
    {
      title: t("scopes"),
      key: "scopes",
      // the type of access is shown below the scopes, and can also be found
      value: (item: TenantAccessGrant) => `${item.scopes.join(", ")} ${getAccessType(item)}`,
    },
    {
      title: t("expires-at"),
      key: "expiresAt",
      value: (item: TenantAccessGrant) => useDateFormatter(item.expiresAt).dateTime(),
    },
  ],
});

const { busy, refresh } = list;

const isManaging = computed(() => !!route.params.id);

const show = (item: TenantAccessGrant) => {
  const to = getRecordRoute(item.id, true);

  if (to) {
    router.push(to);
  }
};

const canRevoke = (item: TenantAccessGrant) =>
  item.status === TenantAccessGrantStatus.Active &&
  sessionStore.hasPermission(Permissions.TenantAccessGrants.Manage);

const revoke = async (item: TenantAccessGrant) => {
  if (!(await confirmationStore.show({ messageKey: "_confirmation.revoke-tenant-access" })).confirmed) {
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

const viewLog = (item: TenantAccessGrant) =>
  router.push({
    name: "tenant-access-log",
    query: { tenantAccessGrantId: item.id },
  });

onMounted(() => {
  drawerStore.initialize({
    refresh,
    parentPath: "/tenant-access-grants",
  });

  refresh();
});
</script>
