<template>
  <!-- the list is only hidden, so that its filters are still there once a role is closed -->
  <s-list-view v-show="!isManaging" v-model:selected="selected" name="roles" :title="t('roles')" :list="list"
    :views="views" :filters="filters" :selectable="canDownload" :add-label="t('new-role')"
    :add-permission="getRegisterPermission(Permissions.Roles)" @add="add">
    <template #actions>
      <v-btn v-if="canDownload && selected.length" :icon="mdiDownload" size="x-small" :aria-label="t('download')"
        v-tooltip="t('download')" @click="download" />
      <v-btn v-if="sessionStore.hasPermissions(getRegisterPermission(Permissions.Roles))" :icon="mdiUpload" size="x-small"
        :aria-label="t('role-upload')" v-tooltip="t('role-upload')" @click="upload" />
    </template>
    <template #editor-name="{ specification: spec, set }">
      <v-text-field :model-value="spec.nameMatch" :label="t('role-name')" autocomplete="off" density="compact"
        variant="solo-filled" flat hide-details clearable autofocus @update:model-value="set('nameMatch', $event)" />
    </template>
    <template #item-actions="{ item }">
      <s-strip>
        <s-btn-view :permission="Permissions.Roles.View" @click="show(item, true)" />
        <s-btn-edit v-if="canEdit(item)" @click="show(item)" />
        <v-btn v-if="sessionStore.hasPermission(Permissions.Roles.Remove)" :icon="mdiDelete" size="x-small"
          v-tooltip="t('remove')" @click.stop="remove(item)" />
      </s-strip>
    </template>
  </s-list-view>
  <router-view v-if="isManaging" />
  <s-drawer v-else />
</template>

<script setup lang="ts">
import { isAxiosError } from "axios";
import { computed, onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import {
  mdiCardAccountDetailsOutline,
  mdiDelete,
  mdiDownload,
  mdiFormTextbox,
  mdiTable,
  mdiUpload,
} from "@mdi/js";
import { accessApi } from "@/api";
import ListCards from "@/components/List/ListCards.vue";
import ListTable from "@/components/List/ListTable.vue";
import type { ListFilter } from "@/composables/useListFilters";
import type { ListViewDefinition } from "@/composables/useListView";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import { useSearchList } from "@/composables/useSearchList";
import Permissions, { getRegisterPermission } from "@/permissions";
import type { Role } from "@/portal";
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
const { getRecordRoute } = useRecordRoutes("role");

const selected = ref<string[]>([]);

const specification = reactive<{ nameMatch?: string }>({});

const filters: ListFilter[] = [
  {
    key: "name",
    label: t("role-name"),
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

const list = useSearchList<Role>({
  api: accessApi,
  path: "v1/roles/search",
  specification,
  headers: [
    {
      title: t("role-name"),
      value: "name",
    },
  ],
});

const { busy, refresh } = list;

// a new role is registered in the drawer, whereas an existing one has pages of its own
const isManaging = computed(() => !!route.params.id);

const canDownload = computed(() => sessionStore.hasPermission(Permissions.Roles.Manage));

const canEdit = (item: Role) => !!getRecordRoute(item.id, false);

const add = () => router.push({ name: "role" });

const upload = () => router.push({ name: "role-upload" });

const show = (item: Role, isViewing = false) => {
  const to = getRecordRoute(item.id, isViewing);

  if (to) {
    router.push(to);
  }
};

const remove = async (item: Role) => {
  if (!(await confirmationStore.show({ messageKey: "_confirmation.remove" })).confirmed) {
    return;
  }

  busy.value = true;

  try {
    await accessApi.delete(`v1/roles/${item.id}`);

    selected.value = selected.value.filter((id) => id !== item.id);

    snackbarStore.requestSent();
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    await refresh();
  }
};

const download = async () => {
  try {
    const response = await accessApi.post("v1/roles/download", selected.value, { responseType: "blob" });

    // the api interceptor returns, rather than throws, the error of a session that has expired
    if (isAxiosError(response)) {
      return;
    }

    const url = URL.createObjectURL(new Blob([response.data], { type: "application/json" }));
    const link = document.createElement("a");

    link.href = url;
    link.download = "roles.json";
    link.click();

    URL.revokeObjectURL(url);
  } catch {
    // the failure has already been reported by the api interceptor
  }
};

onMounted(() => {
  drawerStore.initialize({
    refresh,
    parentPath: "/roles",
  });

  refresh();
});
</script>
