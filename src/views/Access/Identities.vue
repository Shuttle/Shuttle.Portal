<template>
  <v-card flat>
    <v-card-title class="sv-card-title">
      <s-title :title="$t('identities')" />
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
    <s-data-table :items="displayedItems" :headers="headers" :mobile="null" mobile-breakpoint="md"
      :loading="busy" show-expand v-model:expanded="expanded" item-value="name" expand-on-click
      :sort-by="[{ key: 'name', order: 'asc' }]" :row-props="rowProps">
      <template v-slot:no-data>
        <div class="p-4 text-center">
          <div>{{ t("table-empty") }}</div>
          <s-clear-filters v-if="filterBar.hasNonDefaultFilters" class="mt-2" :bar="filterBar" />
        </div>
      </template>
      <template v-slot:header.action="">
        <s-btn-add :permission="Permissions.Identities.Manage" @click="add"></s-btn-add>
      </template>
      <template v-slot:item.action="{ item }">
        <s-strip>
          <v-btn v-if="
            shouldShowRoles(item) &&
            sessionStore.hasTenantPermission(Permissions.Identities.Register)
          " :icon="mdiAccountGroupOutline" size="x-small" @click.stop="roles(item)" />
          <v-btn v-if="sessionStore.systemTenantActive" :icon="mdiDomain" size="x-small" @click.stop="tenants(item)" />
          <v-btn v-if="sessionStore.hasPermission(Permissions.Identities.Manage)" :icon="mdiTagMultipleOutline"
            size="x-small" @click.stop="names(item)" />
          <v-btn v-if="sessionStore.hasPermission(Permissions.Identities.Register)" :icon="mdiLoginVariant"
            size="x-small" v-tooltip="t('sign-in-methods')" @click.stop="signInMethods(item)" />
          <v-btn v-if="allowsPassword(item) && sessionStore.hasPermission(Permissions.Identities.Register)"
            :icon="mdiKey" size="x-small" @click.stop="password(item)" />
          <v-btn v-if="item.authenticatorRegisteredAt && sessionStore.hasPermission(Permissions.Identities.Register)"
            :icon="mdiShieldOffOutline" size="x-small" v-tooltip="t('remove-authenticator')"
            @click.stop="removeAuthenticator(item)" />
          <v-btn v-if="sessionStore.hasPermission(Permissions.Identities.Manage)" :icon="mdiDelete" size="x-small"
            @click.stop="remove(item)" />
        </s-strip>
      </template>
      <template v-slot:item.name="{ item }">
        <div class="flex items-center">
          <div class="grow">{{ item.name }}</div>
          <v-btn :icon="mdiContentCopy" size="x-small" class="flex-none" @click.stop="copyNameToClipboard(item)"
            v-tooltip="`${t('copy-to-clipboard')}: ${item.name}`" />
          <s-btn-edit v-if="sessionStore.hasPermission(Permissions.Identities.Manage)" @click.stop="rename(item)"
            class="flex-none" />
        </div>
      </template>
      <template v-slot:item.signInMethods="{ item }">
        <div class="flex flex-wrap gap-1">
          <v-chip v-for="method in signInMethodItems(item)" :key="method" size="small" variant="tonal">{{ method }}
          </v-chip>
        </div>
      </template>
      <template v-slot:item.registered="{ item }">
        <div>
          <div>{{ useDateFormatter(item.dateRegistered).dateTimeMilliseconds() }}</div>
          <div class="text-caption text-medium-emphasis">{{ item.registeredBy }}</div>
        </div>
      </template>
      <template v-slot:item.description="{ item }">
        <div class="flex items-center">
          <div class="grow">{{ item.description }}</div>
          <s-btn-edit v-if="sessionStore.hasPermission(Permissions.Identities.Manage)" @click.stop="description(item)"
            class="flex-none" />
        </div>
      </template>
      <template #expanded-row="{ columns, item }">
        <tr>
          <td :colspan="columns.length">
            <s-container show-border>
              <v-tabs v-model="item.tab">
                <v-tab value="roles">
                  {{ $t("roles") }}
                </v-tab>
                <v-tab value="tenants" v-if="sessionStore.hasPermission(Permissions.Tenants.Manage)">
                  {{ $t("tenants") }}
                </v-tab>
                <v-tab value="alternate-names">
                  {{ $t("alternate-names") }}
                </v-tab>
              </v-tabs>
              <v-divider></v-divider>
              <v-tabs-window v-model="item.tab">
                <v-tabs-window-item value="roles">
                  <div v-if="roleTenants(item).length > 1" class="w-64 py-2">
                    <v-select v-model="item.roleTenantFilter" :items="tenantFilterOptions(item)" :label="$t('tenant')"
                      density="compact" variant="solo-filled" flat hide-details clearable></v-select>
                  </div>
                  <s-data-table :items="roleItems(item)" :headers="roleHeaders"
                    :sort-by="[{ key: 'tenantName', order: 'asc' }, { key: 'name', order: 'asc' }]">
                  </s-data-table>
                </v-tabs-window-item>
                <v-tabs-window-item value="tenants">
                  <s-data-table :items="item.tenants" :headers="tenantHeaders" hide-default-header>
                  </s-data-table>
                </v-tabs-window-item>
                <v-tabs-window-item value="alternate-names">
                  <s-data-table :items="alternateNameItems(item)" :headers="alternateNameHeaders" hide-default-header>
                    <template v-slot:item.name="{ item: nameItem }">
                      <div class="flex items-center gap-2">
                        {{ nameItem.name }}
                        <v-chip v-if="nameItem.primary" size="small" color="primary" variant="tonal">{{ $t("primary")
                          }}</v-chip>
                      </div>
                    </template>
                  </s-data-table>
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
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import {
  mdiDelete,
  mdiAccountGroupOutline,
  mdiContentCopy,
  mdiFormTextbox,
  mdiKey,
  mdiDomain,
  mdiTagMultipleOutline,
  mdiShieldOffOutline,
  mdiLoginVariant,
} from "@mdi/js";
import { SignInMethod } from "@/enums";
import { useDebounceFn } from "@vueuse/core";
import { useDateFormatter } from "@/composables/useDateFormatter";
import { useSecureTableHeaders } from "@/composables/useSecureTableHeaders";
import { useFilterBar, type FilterDefinition } from "@/composables/useFilterBar";
import { useFindInResults } from "@/composables/useFindInResults";
import { useRouter } from "vue-router";
import { useConfirmationStore } from "@/stores/confirmation";
import Permissions from "@/permissions";
import type { Identity, IdentitySpecification, IdentityTenant } from "@/portal";
import { useSessionStore } from "@/stores/session";
import { useDrawerStore } from "@/stores/drawer";
import { useSnackbarStore } from "@/stores/snackbar";

const confirmationStore = useConfirmationStore();
const sessionStore = useSessionStore();
const drawerStore = useDrawerStore();
const { t } = useI18n({ useScope: "global" });
const router = useRouter();

const busy = ref(false);
const expanded: Ref<string[]> = ref([]);

const specification = reactive<IdentitySpecification>({
  ids: [],
  nameMatch: "",
  shouldIncludePermissions: false,
  shouldIncludeRoles: true,
  shouldIncludeTenants: true,
  shouldIncludeAlternateNames: true,
});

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
    cellProps: {
      class: "p-2",
    },
    permission: () =>
      sessionStore.hasPermission(Permissions.Identities.Manage) ||
      sessionStore.hasTenantPermission(Permissions.Identities.Register),
  },
  {
    headerProps: {
      class: "w-96",
    },
    cellProps: {
      class: "p-2",
    },
    title: t("name"),
    value: "name",
  },
  {
    headerProps: {
      class: "w-96",
    },
    cellProps: {
      class: "p-2",
    },
    title: t("description"),
    value: "description",
  },
  {
    title: t("sign-in-methods"),
    key: "signInMethods",
    value: (item: any) => signInMethodItems(item).join(", "),
    cellProps: {
      class: "p-2",
    },
  },
  {
    title: t("registered"),
    key: "registered",
    value: (item: any) => {
      return `${useDateFormatter(item.dateRegistered).dateTimeMilliseconds()} ${item.registeredBy}`;
    },
    cellProps: {
      class: "p-2 whitespace-nowrap",
    },
  },
  {
    title: t("activated"),
    key: "item.dateActivated",
    value: (item: any) => {
      return useDateFormatter(item.dateActivated).dateTimeMilliseconds();
    },
    cellProps: {
      class: "p-2 whitespace-nowrap",
    },
  },
]);

const roleHeaders = useSecureTableHeaders([
  {
    title: t("tenant"),
    value: "tenantName",
    headerProps: {
      class: "w-px",
    },
    cellProps: {
      class: "whitespace-nowrap",
    },
  },
  {
    title: t("role"),
    value: "name",
    headerProps: {
      class: "w-fit",
    },
  },
]);

const tenantHeaders = useSecureTableHeaders([
  {
    title: t("tenant"),
    value: "name",
  },
]);

const alternateNameHeaders = useSecureTableHeaders([
  {
    title: t("name"),
    value: "name",
  },
]);

const items: Ref<Identity[]> = ref([]);

const { search, displayedItems } = useFindInResults(items, headers);

const shouldShowRoles = (identity: Identity) => {
  // While operating in the system tenant, roles can be managed for an identity in any of its tenants, not just
  // the system tenant, so the identity's own tenant membership no longer gates the button.
  return (
    sessionStore.systemTenantActive ||
    identity.tenants?.some((item) => {
      return item.id === sessionStore.tenantId;
    })
  );
};

const getSelectedTab = (id: string) => {
  return items.value.find((item) => item.id === id)?.tab || "roles";
};

const getRoleTenantFilter = (id: string) => {
  return items.value.find((item) => item.id === id)?.roleTenantFilter;
};

const roleTenants = (identity: Identity) => {
  const result: IdentityTenant[] = [];

  (identity.roles ?? []).forEach((item) => {
    if (!result.some((tenant) => tenant.id === item.tenantId)) {
      result.push({ id: item.tenantId, name: item.tenantName });
    }
  });

  return result;
};

const tenantFilterOptions = (identity: Identity) => {
  return roleTenants(identity).map((item) => ({
    title: item.name,
    value: item.id,
  }));
};

const roleItems = (identity: Identity) => {
  return identity.roleTenantFilter
    ? (identity.roles ?? []).filter(
      (item) => item.tenantId === identity.roleTenantFilter,
    )
    : (identity.roles ?? []);
};

const alternateNameItems = (identity: Identity) => {
  return [
    { name: identity.name, primary: true },
    ...(identity.alternateNames ?? []).map((name) => ({ name, primary: false })),
  ];
};

const signInMethodTitles = [
  { value: SignInMethod.Password, title: t("sign-in-method-password") },
  { value: SignInMethod.OAuth, title: t("sign-in-method-oauth") },
  { value: SignInMethod.OpenId, title: t("sign-in-method-openid") },
];

// identities registered before the sign-in methods existed allow all of them but Password
const signInMethodFlags = (identity: Identity) => {
  return identity.signInMethods ?? SignInMethod.Existing;
};

const signInMethodItems = (identity: Identity) => {
  return signInMethodTitles
    .filter((item) => (signInMethodFlags(identity) & item.value) === item.value)
    .map((item) => item.title);
};

const allowsPassword = (identity: Identity) => {
  return (signInMethodFlags(identity) & SignInMethod.Password) === SignInMethod.Password;
};

const rowProps = () => {
  return {
    class: {
      "align-top": true,
    },
  };
};

const copyNameToClipboard = async (item: Identity) => {
  await navigator.clipboard.writeText(item.name);

  useSnackbarStore().open(t("copied"));
};

let latestRequest = 0;

const refresh = async () => {
  const request = ++latestRequest;

  busy.value = true;

  try {
    const { data } = await accessApi.post<Identity[]>(
      "v1/identities/search",
      specification,
    );

    // Filters are applied as they change, so a slower, earlier response should not replace a later one.
    if (!data || request !== latestRequest) {
      return;
    }

    data.forEach((item) => {
      item.tab = getSelectedTab(item.id ?? "");
      item.roleTenantFilter = getRoleTenantFilter(item.id ?? "");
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

const remove = async (item: Identity) => {
  if (
    !(await confirmationStore.show({ messageKey: "_confirmation.remove" }))
      .confirmed
  ) {
    return;
  }

  busy.value = true;

  try {
    await accessApi.delete(`v1/identities/${item.id}`);

    useSnackbarStore().requestSent();

    refresh();
  } finally {
    busy.value = false;
  }
};

const removeAuthenticator = async (item: Identity) => {
  if (
    !(await confirmationStore.show({ messageKey: "_confirmation.remove-authenticator" }))
      .confirmed
  ) {
    return;
  }

  busy.value = true;

  try {
    await accessApi.delete(`v1/identities/${item.id}/authenticator`);

    useSnackbarStore().add({
      message: t("_messages.authenticator-removed"),
      type: "success",
    });

    refresh();
  } finally {
    busy.value = false;
  }
};

const add = () => {
  router.push({ name: "identity" });
};

const roles = (item: Identity) => {
  router.push({ name: "identity-roles", params: { id: item.id } });
};

const tenants = (item: Identity) => {
  router.push({ name: "identity-tenants", params: { id: item.id } });
};

const password = (item: Identity) => {
  router.push({ name: "identity-password", params: { id: item.id } });
};

const signInMethods = (item: Identity) => {
  router.push({ name: "identity-sign-in-methods", params: { id: item.id } });
};

const names = (item: Identity) => {
  router.push({ name: "identity-names", params: { id: item.id } });
};

const rename = (item: Identity) => {
  router.push({ name: "identity-rename", params: { id: item.id } });
};

const description = (item: Identity) => {
  router.push({ name: "identity-description", params: { id: item.id } });
};

onMounted(() => {
  refresh();

  drawerStore.initialize({
    refresh: refresh,
    parentPath: "/identities",
  });
});
</script>
