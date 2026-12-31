<template>
  <!-- the list is only hidden, so that its filters are still there once a client is closed -->
  <s-list-view v-show="!isManaging" name="clients" :title="t('clients')" :list="list" :views="views" :filters="filters"
    :add-label="t('new-client')" :add-permission="getRegisterPermission(Permissions.Clients)" @add="add">
    <template #editor-match="{ specification: spec, set }">
      <v-text-field :model-value="spec.match" :label="t('client-id')" autocomplete="off" density="compact"
        variant="solo-filled" flat hide-details clearable autofocus @update:model-value="set('match', $event)" />
    </template>
    <template #item-actions="{ item }">
      <s-strip>
        <s-btn-view :permission="Permissions.Clients.View" @click="show(item, true)" />
        <s-btn-edit v-if="canEdit(item)" @click="show(item)" />
        <v-btn v-if="sessionStore.hasPermission(Permissions.Clients.Manage)" :icon="mdiDelete" size="x-small"
          v-tooltip="t('remove')" @click.stop="remove(item)" />
      </s-strip>
    </template>
    <template #item.displayName="{ item, value }">
      <div class="flex flex-col items-start py-1">
        <div>{{ value }}</div>
        <span class="cursor-pointer text-sm font-normal text-neutral-600 dark:text-neutral-400"
          v-tooltip="t('filter-by-value', { value: item.clientId })" @click.stop="specification.match = item.clientId">
          {{ item.clientId }}
        </span>
      </div>
    </template>
    <template #item.grantTypes="{ item }">
      <div class="flex flex-row flex-wrap gap-1">
        <v-chip v-for="grantType in item.grantTypes" :key="grantType" size="x-small">{{ grantType }}</v-chip>
      </div>
    </template>
    <template #item.hasSecret="{ item }">
      <v-icon v-if="item.hasSecret" :icon="mdiCheck" size="small" />
    </template>
    <template #item.status="{ item }">
      <StatusSwitch :active="item.status === ClientStatus.Active" :permission="Permissions.Clients.Manage"
        :save="(active) => setStatus(item, active ? ClientStatus.Active : ClientStatus.Deactivated)" />
    </template>
  </s-list-view>
  <router-view v-if="isManaging" />
  <s-drawer v-else />
</template>

<script setup lang="ts">
import { computed, onMounted, reactive } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import { mdiCardAccountDetailsOutline, mdiCheck, mdiDelete, mdiFormTextbox, mdiTable } from "@mdi/js";
import { accessApi } from "@/api";
import ListCards from "@/components/List/ListCards.vue";
import ListTable from "@/components/List/ListTable.vue";
import StatusSwitch from "@/components/StatusSwitch.vue";
import type { ListFilter } from "@/composables/useListFilters";
import type { ListViewDefinition } from "@/composables/useListView";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import { useRecordStatus } from "@/composables/useRecordStatus";
import { useSearchList } from "@/composables/useSearchList";
import { ClientStatus } from "@/enums";
import Permissions, { getRegisterPermission } from "@/permissions";
import type { Client, ClientSpecification } from "@/portal";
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
const { getRecordRoute } = useRecordRoutes("client");
const { setStatus } = useRecordStatus({ api: accessApi, path: "v1/clients" });

const specification = reactive<ClientSpecification>({});

const filters: ListFilter[] = [
  {
    key: "match",
    label: t("client-id"),
    icon: mdiFormTextbox,
    fields: ["match"],
    describe: (spec) => spec.match,
  },
];

const sortBy = [{ key: "displayName", order: "asc" }];

const views: ListViewDefinition[] = [
  {
    key: "table",
    label: t("table"),
    icon: mdiTable,
    component: ListTable,
    hideOnMobile: true,
    options: { sortBy },
  },
  {
    key: "cards",
    label: t("cards"),
    icon: mdiCardAccountDetailsOutline,
    component: ListCards,
    options: { titleKey: "displayName", sortBy },
  },
];

const list = useSearchList<Client>({
  api: accessApi,
  path: "v1/clients/search",
  specification,
  headers: [
    {
      title: t("client"),
      value: "displayName",
      searchValues: ["clientId"],
    },
    {
      title: t("client-type"),
      key: "clientType",
      value: (item: Client) =>
        `${t(`enums.client-type.${item.clientType}`)} / ${t(`enums.client-application-type.${item.applicationType}`)}`,
    },
    {
      title: t("grant-types"),
      key: "grantTypes",
      value: (item: Client) => item.grantTypes.join(" "),
    },
    {
      title: t("identity"),
      value: "identityName",
    },
    {
      title: t("has-secret"),
      key: "hasSecret",
      value: (item: Client) => item.hasSecret || undefined,
      filterable: false,
    },
    {
      title: t("active"),
      key: "status",
      headerProps: { class: "w-1" },
      filterable: false,
      showEmpty: true,
    },
  ],
});

const { busy, refresh } = list;

// a new client is registered in the drawer, whereas an existing one has pages of its own
const isManaging = computed(() => !!route.params.id);

const canEdit = (item: Client) => !!getRecordRoute(item.id, false);

const add = () => router.push({ name: "client" });

const show = (item: Client, isViewing = false) => {
  const to = getRecordRoute(item.id, isViewing);

  if (to) {
    router.push(to);
  }
};

const remove = async (item: Client) => {
  if (!(await confirmationStore.show({ messageKey: "_confirmation.remove" })).confirmed) {
    return;
  }

  busy.value = true;

  try {
    await accessApi.delete(`v1/clients/${item.id}`);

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
    parentPath: "/clients",
  });

  refresh();
});
</script>
