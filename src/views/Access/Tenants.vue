<template>
  <v-card flat>
    <v-card-title class="sv-card-title">
      <s-title :title="$t('tenants')" />
    </v-card-title>
    <v-divider></v-divider>
    <s-filter-bar :bar="filterBar" :describe="describeFilter" @refresh="refresh">
      <template v-slot:editor="{ filter }">
        <div v-if="filter.key === 'name'" class="p-3">
          <s-text-field v-model="specification.nameMatch" :label="t('name')" density="compact"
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
    >
      <template v-slot:no-data>
        <div class="p-4 text-center">
          <div>{{ t("table-empty") }}</div>
          <s-clear-filters v-if="filterBar.hasNonDefaultFilters" class="mt-2" :bar="filterBar" />
        </div>
      </template>
      <template v-slot:header.action="">
        <s-strip v-if="sessionStore.hasPermissions(getRegisterPermission(Permissions.Tenants))">
          <s-btn-add @click="add"></s-btn-add>
        </s-strip>
      </template>
      <template v-slot:item.action="{ item }">
        <v-btn
          v-if="sessionStore.hasPermission(Permissions.Tenants.Manage)"
          :icon="mdiDelete"
          size="x-small"
          @click.stop="remove(item)"
        />
      </template>
      <template v-slot:item.name="{ item }">
        <span class="cursor-pointer" v-tooltip="t('filter-by-value', { value: item.name })"
          @click.stop="specification.nameMatch = item.name">{{ item.name }}</span>
      </template>
      <template v-slot:item.status="{ item }">
        <v-switch
          :model-value="item.status === 1"
          color="primary"
          density="compact"
          hide-details
          @update:model-value="setStatus(item)"
        ></v-switch>
      </template>
    </s-data-table>
  </v-card>
  <s-drawer></s-drawer>
</template>

<script setup lang="ts">
import { accessApi } from "@/api";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import { mdiDelete, mdiFormTextbox } from "@mdi/js";
import { useDebounceFn } from "@vueuse/core";
import { useRouter } from "vue-router";
import { useSecureTableHeaders } from "@/composables/useSecureTableHeaders";
import { useFilterBar, type FilterDefinition } from "@/composables/useFilterBar";
import { useFindInResults } from "@/composables/useFindInResults";
import Permissions, { getRegisterPermission } from "@/permissions";
import type { Tenant, TenantSpecification } from "@/portal";
import { useSnackbarStore } from "@/stores/snackbar";
import { useConfirmationStore } from "@/stores/confirmation";
import { useDrawerStore } from "@/stores/drawer";
import { useSessionStore } from "@/stores/session";

const sessionStore = useSessionStore();
const confirmationStore = useConfirmationStore();
const drawerStore = useDrawerStore();
const { t } = useI18n({ useScope: "global" });
const router = useRouter();

const busy: Ref<boolean> = ref(false);
const items: Ref<Tenant[]> = ref([]);
const specification = reactive<TenantSpecification>({ nameMatch: "" });

type FilterKey = "name";

const filterBar = useFilterBar<FilterKey>({
  definitions: [{ key: "name", title: t("name"), icon: mdiFormTextbox }],
  hasValue: () => !!specification.nameMatch,
  clear: () => {
    specification.nameMatch = "";
  },
});

const describeFilter = (filter: FilterDefinition<FilterKey>) => {
  return specification.nameMatch
    ? `${filter.title}: ${specification.nameMatch}`
    : filter.title;
};

const headers = useSecureTableHeaders([
  {
    value: "action",
    headerProps: {
      class: "w-1",
    },
    permission: getRegisterPermission(Permissions.Tenants),
    filterable: false,
  },
  {
    title: t("id"),
    value: "id",
  },
  {
    title: t("name"),
    value: "name",
  },
  {
    permission: Permissions.Tenants.Manage,
    title: t("status"),
    key: "status",
  },
]);

const { search, displayedItems } = useFindInResults(items, headers);

let latestRequest = 0;

const refresh = async () => {
  const request = ++latestRequest;

  busy.value = true;

  try {
    const response = await accessApi.post("v1/tenants/search", specification);

    // Filters are applied as they change, so a slower, earlier response should not replace a later one.
    if (request !== latestRequest) {
      return;
    }

    items.value = response.data;
  } finally {
    if (request === latestRequest) {
      busy.value = false;
    }
  }
};

const refreshDebounced = useDebounceFn(refresh, 400);

watch(specification, refreshDebounced, { deep: true });

const setStatus = async (item: Tenant) => {
  try {
    item.status = item.status === 1 ? 0 : 1;
    await accessApi.patch(`v1/tenants/${item.id}/status`, {
      status: item.status,
    });
  } catch (error: any) {
    useSnackbarStore().add({
      message: error.toString(),
      type: "error",
    });
    item.status = item.status === 1 ? 0 : 1;
  }
};

const add = () => {
  router.push({ name: "tenant" });
};

const remove = async (item: Tenant) => {
  if (
    !(await confirmationStore.show({ messageKey: "_confirmation.remove" }))
      .confirmed
  ) {
    return;
  }

  busy.value = true;

  accessApi
    .delete(`v1/tenants/${item.id}`)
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
    parentPath: "/tenants",
  });
});
</script>
