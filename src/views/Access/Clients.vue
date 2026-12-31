<template>
  <v-card flat>
    <v-card-title class="sv-card-title">
      <s-title :title="$t('clients')" />
    </v-card-title>
    <v-divider></v-divider>
    <s-filter-bar :bar="filterBar" :describe="describeFilter" @refresh="refresh">
      <template v-slot:editor="{ filter }">
        <div v-if="filter.key === 'match'" class="p-3">
          <s-text-field v-model="specification.match" :label="t('client-id')" density="compact"
            variant="solo-filled" flat hide-details clearable autofocus></s-text-field>
        </div>
      </template>
    </s-filter-bar>
    <v-divider></v-divider>
    <s-find-in-results v-model="search" :count="displayedItems.length" :total="items.length" />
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
      <template v-slot:header.action="">
        <s-strip v-if="sessionStore.hasPermissions(getRegisterPermission(Permissions.Clients))">
          <s-btn-add @click="add"></s-btn-add>
        </s-strip>
      </template>
      <template v-slot:item.action="{ item }">
        <s-strip v-if="sessionStore.hasPermission(Permissions.Clients.Manage)">
          <v-btn :icon="mdiPencil" size="x-small" v-tooltip="t('edit')" @click.stop="edit(item)" />
          <v-btn
            v-if="item.clientType === 2"
            :icon="mdiKeyVariant"
            size="x-small"
            v-tooltip="t('new-secret')"
            @click.stop="newSecret(item)"
          />
          <v-btn :icon="mdiDelete" size="x-small" v-tooltip="t('remove')" @click.stop="remove(item)" />
        </s-strip>
      </template>
      <template v-slot:item.clientId="{ item }">
        <span class="cursor-pointer" v-tooltip="t('filter-by-value', { value: item.clientId })"
          @click.stop="specification.match = item.clientId">{{ item.clientId }}</span>
      </template>
      <template v-slot:item.clientType="{ item }">
        {{ t(`enums.client-type.${item.clientType}`) }} / {{ t(`enums.client-application-type.${item.applicationType}`) }}
      </template>
      <template v-slot:item.grantTypes="{ item }">
        <v-chip v-for="grantType in item.grantTypes" :key="grantType" size="x-small" class="mr-1">{{ grantType }}</v-chip>
      </template>
      <template v-slot:item.hasSecret="{ item }">
        <v-icon v-if="item.hasSecret" :icon="mdiCheck" size="small" />
      </template>
      <template v-slot:item.status="{ item }">
        <v-switch
          :model-value="item.status === 1"
          :disabled="!sessionStore.hasPermission(Permissions.Clients.Manage)"
          color="primary"
          density="compact"
          hide-details
          @update:model-value="setStatus(item)"
        ></v-switch>
      </template>
      <template #expanded-row="{ columns, item }">
        <tr>
          <td :colspan="columns.length">
            <s-container show-border>
              <v-tabs v-model="item.tab">
                <v-tab value="redirect-uris">{{ $t("redirect-uris") }}</v-tab>
                <v-tab value="post-logout-redirect-uris">{{ $t("post-logout-redirect-uris") }}</v-tab>
              </v-tabs>
              <v-divider></v-divider>
              <v-tabs-window v-model="item.tab">
                <v-tabs-window-item value="redirect-uris">
                  <client-redirect-uris v-model="item.redirectUris" :client-id="item.id" type="redirect-uris" />
                </v-tabs-window-item>
                <v-tabs-window-item value="post-logout-redirect-uris">
                  <client-redirect-uris v-model="item.postLogoutRedirectUris" :client-id="item.id" type="post-logout-redirect-uris" />
                </v-tabs-window-item>
              </v-tabs-window>
            </s-container>
          </td>
        </tr>
      </template>
    </s-data-table>
  </v-card>
  <s-drawer></s-drawer>
</template>

<script setup lang="ts">
import { accessApi } from "@/api";
import { onMounted, reactive, ref, watch, type Ref } from "vue";
import { useI18n } from "vue-i18n";
import { mdiCheck, mdiDelete, mdiFormTextbox, mdiKeyVariant, mdiPencil } from "@mdi/js";
import { useDebounceFn } from "@vueuse/core";
import { useRouter } from "vue-router";
import { useSecureTableHeaders } from "@/composables/useSecureTableHeaders";
import { useFilterBar, type FilterDefinition } from "@/composables/useFilterBar";
import { useFindInResults } from "@/composables/useFindInResults";
import Permissions, { getRegisterPermission } from "@/permissions";
import ClientRedirectUris from "@/components/ClientRedirectUris.vue";
import type { Client, ClientSpecification } from "@/portal";
import { useConfirmationStore } from "@/stores/confirmation";
import { useDrawerStore } from "@/stores/drawer";
import { useSessionStore } from "@/stores/session";

const sessionStore = useSessionStore();
const confirmationStore = useConfirmationStore();
const drawerStore = useDrawerStore();
const { t } = useI18n({ useScope: "global" });
const router = useRouter();

const busy: Ref<boolean> = ref(false);
const items: Ref<Client[]> = ref([]);
const expanded: Ref<string[]> = ref([]);
const specification = reactive<ClientSpecification>({ match: "" });

type FilterKey = "match";

const filterBar = useFilterBar<FilterKey>({
  definitions: [{ key: "match", title: t("client-id"), icon: mdiFormTextbox }],
  hasValue: () => !!specification.match,
  clear: () => {
    specification.match = "";
  },
});

const describeFilter = (filter: FilterDefinition<FilterKey>) => {
  return specification.match ? `${filter.title}: ${specification.match}` : filter.title;
};

const headers = useSecureTableHeaders([
  {
    value: "action",
    headerProps: {
      class: "w-1",
    },
    filterable: false,
  },
  {
    title: t("client-id"),
    value: "clientId",
  },
  {
    title: t("display-name"),
    value: "displayName",
  },
  {
    title: t("client-type"),
    key: "clientType",
    value: (item: Client) => `${item.clientTypeName} ${item.applicationTypeName}`,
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
    filterable: false,
  },
  {
    title: t("status"),
    key: "status",
    filterable: false,
  },
]);

const { search, displayedItems } = useFindInResults(items, headers);

let latestRequest = 0;

const refresh = async () => {
  const request = ++latestRequest;

  busy.value = true;

  try {
    const response = await accessApi.post("v1/clients/search", specification);

    // Filters are applied as they change, so a slower, earlier response should not replace a later one.
    if (request !== latestRequest) {
      return;
    }

    // keep the selected tab of an expanded client across a refresh
    const tabs = new Map(items.value.map((item) => [item.id, item.tab]));

    items.value = response.data.map((item: Client) => ({ ...item, tab: tabs.get(item.id) ?? "redirect-uris" }));
  } finally {
    if (request === latestRequest) {
      busy.value = false;
    }
  }
};

const refreshDebounced = useDebounceFn(refresh, 400);

watch(specification, refreshDebounced, { deep: true });

const setStatus = async (item: Client) => {
  const status = item.status === 1 ? 2 : 1;

  try {
    await accessApi.patch(`v1/clients/${item.id}/status`, { status });

    item.status = status;
  } catch {
    // the error is shown by the api interceptor; the switch keeps the current status
  }
};

const add = () => {
  router.push({ name: "client" });
};

const edit = (item: Client) => {
  router.push({ name: "client-configuration", params: { id: item.id } });
};

const newSecret = (item: Client) => {
  router.push({ name: "client-secret", params: { id: item.id } });
};

const remove = async (item: Client) => {
  if (!(await confirmationStore.show({ messageKey: "_confirmation.remove" })).confirmed) {
    return;
  }

  busy.value = true;

  accessApi
    .delete(`v1/clients/${item.id}`)
    .then(function () {
      refresh();
    })
    .finally(() => {
      busy.value = false;
    });
};

onMounted(() => {
  refresh();

  drawerStore.initialize({
    refresh: refresh,
    parentPath: "/clients",
  });
});
</script>
