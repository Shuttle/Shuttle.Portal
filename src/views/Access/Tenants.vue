<template>
  <!-- the list is only hidden, so that its filters are still there once a tenant is closed -->
  <s-list-view v-show="!isManaging" name="tenants" :title="t('tenants')" :list="list" :views="views" :filters="filters"
    :add-label="t('new-tenant')" :add-permission="getRegisterPermission(Permissions.Tenants)" @add="add">
    <template #editor-name="{ specification: spec, set }">
      <v-text-field :model-value="spec.nameMatch" :label="t('name')" autocomplete="off" density="compact"
        variant="solo-filled" flat hide-details clearable autofocus @update:model-value="set('nameMatch', $event)" />
    </template>
    <template #item-actions="{ item }">
      <s-strip>
        <s-btn-view :permission="Permissions.Tenants.View" @click="show(item)" />
        <v-btn v-if="sessionStore.hasPermission(Permissions.Tenants.Manage)" :icon="mdiDelete" size="x-small"
          v-tooltip="t('remove')" @click.stop="remove(item)" />
      </s-strip>
    </template>
    <template #item.name="{ item, value }">
      <div class="flex flex-col items-start py-1">
        <span class="cursor-pointer" v-tooltip="t('filter-by-value', { value })"
          @click.stop="specification.nameMatch = item.name">{{ value }}</span>
        <div class="text-sm font-normal text-neutral-600 dark:text-neutral-400">{{ item.id }}</div>
      </div>
    </template>
    <template #item.status="{ item }">
      <StatusSwitch :active="item.status === TenantStatus.Active" :permission="Permissions.Tenants.Manage"
        :save="(active) => setStatus(item, active ? TenantStatus.Active : TenantStatus.Inactive)" />
    </template>
  </s-list-view>
  <router-view v-if="isManaging" />
  <s-drawer v-else />
</template>

<script setup lang="ts">
import { computed, onMounted, reactive } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import { mdiCardAccountDetailsOutline, mdiDelete, mdiFormTextbox, mdiTable } from "@mdi/js";
import { accessApi } from "@/api";
import ListCards from "@/components/List/ListCards.vue";
import ListTable from "@/components/List/ListTable.vue";
import StatusSwitch from "@/components/StatusSwitch.vue";
import type { ListFilter } from "@/composables/useListFilters";
import type { ListViewDefinition } from "@/composables/useListView";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import { useRecordStatus } from "@/composables/useRecordStatus";
import { useSearchList } from "@/composables/useSearchList";
import { TenantStatus } from "@/enums";
import Permissions, { getRegisterPermission } from "@/permissions";
import type { Tenant, TenantSpecification } from "@/portal";
import { useConfirmationStore } from "@/stores/confirmation";
import { useDrawerStore } from "@/stores/drawer";
import { useSessionStore } from "@/stores/session";
import { useSnackbarStore } from "@/stores/snackbar";

const route = useRoute();
const router = useRouter();
const confirmationStore = useConfirmationStore();
const drawerStore = useDrawerStore();
const sessionStore = useSessionStore();
const snackbarStore = useSnackbarStore();
const { t } = useI18n({ useScope: "global" });
const { getRecordRoute } = useRecordRoutes("tenant");
const { setStatus } = useRecordStatus({ api: accessApi, path: "v1/tenants" });

const specification = reactive<TenantSpecification>({});

const filters: ListFilter[] = [
  {
    key: "name",
    label: t("name"),
    icon: mdiFormTextbox,
    fields: ["nameMatch"],
    describe: (spec) => spec.nameMatch,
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
    options: { titleKey: "name" },
  },
];

const list = useSearchList<Tenant>({
  api: accessApi,
  path: "v1/tenants/search",
  specification,
  headers: [
    {
      title: t("tenant"),
      value: "name",
      searchValues: ["id"],
    },
    {
      permission: Permissions.Tenants.Manage,
      title: t("active"),
      key: "status",
      headerProps: { class: "w-1" },
      filterable: false,
      showEmpty: true,
    },
  ],
});

const { busy, refresh } = list;

// a new tenant is registered in the drawer, whereas an existing one has a page of its own
const isManaging = computed(() => !!route.params.id);

const add = () => router.push({ name: "tenant" });

// a tenant can only be viewed, since the API cannot change its name
const show = (item: Tenant) => {
  const to = getRecordRoute(item.id, true);

  if (to) {
    router.push(to);
  }
};

const remove = async (item: Tenant) => {
  if (!(await confirmationStore.show({ messageKey: "_confirmation.remove" })).confirmed) {
    return;
  }

  busy.value = true;

  try {
    await accessApi.delete(`v1/tenants/${item.id}`);

    snackbarStore.requestSent();
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    await refresh();
  }
};

onMounted(() => {
  drawerStore.initialize({
    refresh,
    parentPath: "/tenants",
  });

  refresh();
});
</script>
