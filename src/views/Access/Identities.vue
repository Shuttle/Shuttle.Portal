<template>
  <!-- the list is only hidden, so that its filters are still there once an identity is closed -->
  <s-list-view v-show="!isManaging" name="identities" :title="t('identities')" :list="list" :views="views"
    :filters="filters" :add-label="t('new-identity')" :add-permission="getRegisterPermission(Permissions.Identities)" @add="add">
    <template #editor-name="{ specification: spec, set }">
      <v-text-field :model-value="spec.nameMatch" :label="t('name')" autocomplete="off" density="compact"
        variant="solo-filled" flat hide-details clearable autofocus @update:model-value="set('nameMatch', $event)" />
    </template>
    <template #item-actions="{ item }">
      <s-strip>
        <s-btn-view :permission="Permissions.Identities.View" @click="show(item, true)" />
        <s-btn-edit v-if="canEdit(item)" @click="show(item)" />
        <v-btn v-if="sessionStore.hasPermission(Permissions.Identities.Remove)" :icon="mdiDelete" size="x-small"
          v-tooltip="t('remove')" @click.stop="remove(item)" />
      </s-strip>
    </template>
    <template #item.name="{ item, value }">
      <div class="flex flex-row items-center gap-2 py-1">
        <div class="flex flex-col grow min-w-0">
          <div>{{ value }}</div>
          <div v-if="item.description" class="text-sm font-normal text-neutral-600 dark:text-neutral-400">
            {{ item.description }}
          </div>
        </div>
        <v-btn :icon="mdiContentCopy" size="x-small" variant="text" class="flex-none"
          v-tooltip="t('copy-to-clipboard')" @click.stop="copyName(item)" />
      </div>
    </template>
    <template #item.sign-in-methods="{ item }">
      <div class="flex flex-row flex-wrap gap-1">
        <v-chip v-for="method in getMethods(item)" :key="method.value" size="small" variant="tonal">{{ method.title }}
        </v-chip>
      </div>
    </template>
    <template #item.registered="{ item }">
      <div class="flex flex-col py-1">
        <div class="whitespace-nowrap">{{ useDateFormatter(item.dateRegistered).dateTime() }}</div>
        <div class="text-sm text-neutral-600 dark:text-neutral-400">{{ item.registeredBy }}</div>
      </div>
    </template>
  </s-list-view>
  <router-view v-if="isManaging" />
  <s-drawer v-else />
</template>

<script setup lang="ts">
import { computed, onMounted, reactive } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import {
  mdiCardAccountDetailsOutline,
  mdiContentCopy,
  mdiDelete,
  mdiFormTextbox,
  mdiTable,
} from "@mdi/js";
import { accessApi } from "@/api";
import ListCards from "@/components/List/ListCards.vue";
import ListTable from "@/components/List/ListTable.vue";
import { useDateFormatter } from "@/composables/useDateFormatter";
import type { ListFilter } from "@/composables/useListFilters";
import type { ListViewDefinition } from "@/composables/useListView";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import { useSearchList } from "@/composables/useSearchList";
import { useSignInMethods } from "@/composables/useSignInMethods";
import Permissions, { getRegisterPermission } from "@/permissions";
import type { Identity } from "@/portal";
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
const { getMethods } = useSignInMethods();
const { getRecordRoute } = useRecordRoutes("identity");

const specification = reactive<{ nameMatch?: string }>({});

const filters: ListFilter[] = [
  {
    key: "name",
    label: t("name"),
    icon: mdiFormTextbox,
    fields: ["nameMatch"],
    describe: (spec) => spec.nameMatch,
  },
];

const sortBy = [{ key: "name", order: "asc" }];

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
    options: { titleKey: "name", sortBy },
  },
];

const list = useSearchList<Identity>({
  api: accessApi,
  path: "v1/identities/search",
  specification,
  // the tenants determine whether the roles of the identity may be changed from within the tenant of the session
  fixed: { shouldIncludeTenants: true },
  headers: [
    {
      title: t("name"),
      value: "name",
      searchValues: ["description"],
    },
    {
      title: t("sign-in-methods"),
      key: "sign-in-methods",
      value: (item: Identity) =>
        getMethods(item)
          .map((method) => method.title)
          .join(", "),
    },
    {
      title: t("registered"),
      key: "registered",
      value: (item: Identity) => useDateFormatter(item.dateRegistered).dateTime(),
      searchValues: ["registeredBy"],
    },
    {
      title: t("activated"),
      key: "activated",
      value: (item: Identity) => useDateFormatter(item.dateActivated).dateTime(),
      cellProps: { class: "whitespace-nowrap" },
    },
  ],
});

const { busy, refresh } = list;

// a new identity is registered in the drawer, whereas an existing one has pages of its own
const isManaging = computed(() => !!route.params.id);

// other than in the system tenant, only the roles of an identity that belongs to the tenant can be changed
const canEdit = (item: Identity) =>
  !!getRecordRoute(item.id, false) &&
  (sessionStore.systemTenantActive || !!item.tenants?.some((tenant) => tenant.id === sessionStore.tenantId));

const add = () => router.push({ name: "identity" });

const show = (item: Identity, isViewing = false) => {
  const to = getRecordRoute(item.id, isViewing);

  if (to) {
    router.push(to);
  }
};

const copyName = async (item: Identity) => {
  await navigator.clipboard.writeText(item.name);

  snackbarStore.open(t("copied"));
};

const remove = async (item: Identity) => {
  if (!(await confirmationStore.show({ messageKey: "_confirmation.remove" })).confirmed) {
    return;
  }

  busy.value = true;

  try {
    await accessApi.delete(`v1/identities/${item.id}`);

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
    parentPath: "/identities",
  });

  refresh();
});
</script>
