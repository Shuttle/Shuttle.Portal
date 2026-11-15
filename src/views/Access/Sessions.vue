<template>
  <v-card flat>
    <v-card-title class="sv-card-title">
      <s-title :title="$t('sessions')" />
    </v-card-title>
    <v-divider></v-divider>
    <s-filter-bar :bar="filterBar" :describe="describeFilter" @refresh="refresh">
      <template v-slot:editor="{ filter }">
        <div v-if="filter.key === 'identity'" class="p-3">
          <s-text-field v-model="specification.identityNameMatch" :label="t('identity')" density="compact"
            variant="solo-filled" flat hide-details clearable autofocus></s-text-field>
        </div>
        <div v-else-if="filter.key === 'application'" class="p-3">
          <s-text-field v-model="specification.application" :label="t('application')" density="compact"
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
        <v-btn
          v-if="sessionStore.hasPermission(Permissions.Sessions.Manage)"
          :icon="mdiDeleteSweepOutline"
          size="x-small"
          @click="removeAll()"
        ></v-btn>
      </template>
      <template v-slot:item.action="{ item }">
        <v-btn
          v-if="sessionStore.hasPermission(Permissions.Sessions.Manage)"
          :icon="mdiDelete"
          size="x-small"
          @click.stop="remove(item)"
        />
      </template>
      <template #expanded-row="{ columns, item }">
        <tr>
          <td :colspan="columns.length">
            <s-container show-border>
              <v-tabs v-model="item.tab" class="mb-2">
                <v-tab value="permissions">
                  <span>{{ $t("permissions") }}</span>
                </v-tab>
                <v-tab value="tokens" v-if="sessionStore.systemTenantActive">
                  <span>{{ $t("tokens") }}</span>
                </v-tab>
              </v-tabs>
              <v-tabs-window v-model="item.tab">
                <v-tabs-window-item value="permissions">
                  <div v-if="permissionTenants(item).length > 1" class="w-64 py-2">
                    <v-select v-model="item.permissionTenantFilter" :items="tenantFilterOptions(item)"
                      :label="$t('tenant')" density="compact" variant="solo-filled" flat hide-details
                      clearable></v-select>
                  </div>
                  <s-data-table
                    :items="getVisiblePermissions(item)"
                    :headers="permissionHeaders"
                    :sort-by="[{ key: 'tenantName', order: 'asc' }, { key: 'name', order: 'asc' }]"
                    :mobile="null"
                    mobile-breakpoint="md"
                  >
                  </s-data-table>
                </v-tabs-window-item>
                <v-tabs-window-item
                  value="tokens"
                  v-if="sessionStore.systemTenantActive"
                >
                  <s-data-table
                    :items="item.tokens"
                    :headers="tokenHeaders"
                    :mobile="null"
                    mobile-breakpoint="md"
                  >
                  </s-data-table>
                </v-tabs-window-item>
              </v-tabs-window>
            </s-container>
          </td>
        </tr>
      </template>
    </s-data-table>
  </v-card>
</template>

<script setup lang="ts">
import { accessApi } from "@/api";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import {
  mdiDelete,
  mdiDeleteSweepOutline,
  mdiAccountOutline,
  mdiApplicationOutline,
} from "@mdi/js";
import { useDebounceFn } from "@vueuse/core";
import { useConfirmationStore } from "@/stores/confirmation";
import { useSecureTableHeaders } from "@/composables/useSecureTableHeaders";
import { useFilterBar, type FilterDefinition } from "@/composables/useFilterBar";
import { useFindInResults } from "@/composables/useFindInResults";
import Permissions from "@/permissions";
import type { Session, SessionPermission, SessionSpecification } from "@/portal";
import { useDateFormatter } from "@/composables/useDateFormatter";
import { useSessionStore } from "@/stores/session";

const confirmationStore = useConfirmationStore();
const sessionStore = useSessionStore();

const { t } = useI18n({ useScope: "global" });
const busy: Ref<boolean> = ref(false);
const expanded: Ref<string[]> = ref([]);

const specification = reactive<SessionSpecification>({
  application: "",
  identityNameMatch: "",
});

type FilterKey = "identity" | "application";

const filterBar = useFilterBar<FilterKey>({
  definitions: [
    { key: "identity", title: t("identity"), icon: mdiAccountOutline },
    { key: "application", title: t("application"), icon: mdiApplicationOutline },
  ],
  hasValue: (key) => {
    switch (key) {
      case "identity": {
        return !!specification.identityNameMatch;
      }
      case "application": {
        return !!specification.application;
      }
    }
  },
  clear: (key) => {
    switch (key) {
      case "identity": {
        specification.identityNameMatch = "";
        break;
      }
      case "application": {
        specification.application = "";
        break;
      }
    }
  },
});

const describeFilter = (filter: FilterDefinition<FilterKey>) => {
  const value =
    filter.key === "identity"
      ? specification.identityNameMatch
      : specification.application;

  return value ? `${filter.title}: ${value}` : filter.title;
};

const headers = useSecureTableHeaders([
  {
    value: "action",
    headerProps: {
      class: "w-1",
    },
    permission: Permissions.Sessions.Manage,
    filterable: false,
  },
  {
    title: t("identity"),
    value: "identityName",
  },
  {
    title: t("description"),
    value: "identityDescription",
  },
  {
    title: t("date-registered"),
    key: "item.dateRegistered",
    value: (item: any) => {
      return useDateFormatter(item.dateRegistered).dateTimeMilliseconds();
    },
  },
  {
    title: t("expiry-date"),
    key: "item.expiryDate",
    value: (item: any) => {
      return useDateFormatter(item.expiryDate).dateTimeMilliseconds();
    },
  },
]);

const permissionHeaders = useSecureTableHeaders([
  {
    headerProps: {
      class: "w-px",
    },
    cellProps: {
      class: "whitespace-nowrap",
    },
    title: t("tenant"),
    key: "tenantName",
    value: (item: SessionPermission) => {
      return sessionStore.getTenantName(item.tenantId);
    },
  },
  {
    headerProps: {
      class: "w-fit",
    },
    title: t("permission"),
    value: "name",
  },
]);

const tokenHeaders = useSecureTableHeaders([
  {
    headerProps: {
      class: "w-px",
    },
    cellProps: {
      class: "whitespace-nowrap",
    },
    title: t("application"),
    value: "application",
  },
  {
    title: t("date-registered"),
    key: "item.dateRegistered",
    value: (item: any) => {
      return useDateFormatter(item.dateRegistered).dateTimeMilliseconds();
    },
  },
  {
    title: t("expiry-date"),
    key: "item.expiryDate",
    value: (item: any) => {
      return useDateFormatter(item.expiryDate).dateTimeMilliseconds();
    },
  },
  {
    title: t("token-hash"),
    value: "tokenHash",
  },
]);

const items: Ref<Session[]> = ref([]);

const { search, displayedItems } = useFindInResults(items, headers);

const getTenantPermissions = (item: Session) => {
  return sessionStore.systemTenantActive
    ? item.permissions
    : item.permissions.filter(
        (permission) => permission.tenantId === sessionStore.tenantId,
      );
};

const permissionTenants = (item: Session) => {
  const result: string[] = [];

  getTenantPermissions(item).forEach((permission) => {
    if (!result.includes(permission.tenantId)) {
      result.push(permission.tenantId);
    }
  });

  return result;
};

const tenantFilterOptions = (item: Session) => {
  return permissionTenants(item).map((tenantId) => ({
    title: sessionStore.getTenantName(tenantId),
    value: tenantId,
  }));
};

const getVisiblePermissions = (item: Session) => {
  const permissions = getTenantPermissions(item);

  return item.permissionTenantFilter
    ? permissions.filter(
        (permission) => permission.tenantId === item.permissionTenantFilter,
      )
    : permissions;
};

const getSelectedTab = (id: string) => {
  return items.value.find((item) => item.id === id)?.tab || "permissions";
};

const getPermissionTenantFilter = (id: string) => {
  return items.value.find((item) => item.id === id)?.permissionTenantFilter;
};

let latestRequest = 0;

const refresh = async () => {
  const request = ++latestRequest;

  busy.value = true;

  try {
    const { data } = await accessApi.post<Session[]>(
      "v1/sessions/search",
      specification,
    );

    // Filters are applied as they change, so a slower, earlier response should not replace a later one.
    if (!data || request !== latestRequest) {
      return;
    }

    data.forEach((item) => {
      item.tab = getSelectedTab(item.id ?? "");
      item.permissionTenantFilter = getPermissionTenantFilter(item.id ?? "");
    });

    items.value = data;
  } finally {
    if (request === latestRequest) {
      busy.value = false;
    }
  }
};

const refreshDebounced = useDebounceFn(refresh, 400);

watch(specification, refreshDebounced, { deep: true });

const remove = async (item: Session) => {
  if (
    !(await confirmationStore.show({ messageKey: "_confirmation.remove" }))
      .confirmed
  ) {
    return;
  }

  busy.value = true;

  accessApi
    .delete(`v1/sessions/${item.id}`)
    .then(function () {
      refresh();
    })
    .finally(() => {
      busy.value = false;
    });
};

const removeAll = async () => {
  if (
    !(await confirmationStore.show({ messageKey: "_confirmation.remove" }))
      .confirmed
  ) {
    return;
  }

  busy.value = true;

  accessApi
    .delete(`v1/sessions`)
    .then(function () {
      refresh();
    })
    .finally(() => {
      busy.value = false;
    });
};

onMounted(() => {
  refresh();
});
</script>
