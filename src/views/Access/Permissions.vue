<template>
  <!-- the list is only hidden, so that its filters are still there once a permission is closed -->
  <s-list-view v-show="!isManaging" v-model:selected="selected" name="permissions" :title="t('permissions')" :list="list"
    :views="views" :filters="filters" :selectable="canManage" :add-label="t('new-permission')"
    :add-permission="getRegisterPermission(Permissions.Permissions)" @add="add">
    <template #actions>
      <v-btn v-if="canManage && selected.length" :icon="mdiDownload" size="x-small" :aria-label="t('download')"
        v-tooltip="t('download')" @click="download" />
      <v-btn v-if="sessionStore.hasPermissions(getRegisterPermission(Permissions.Permissions))" :icon="mdiUpload"
        size="x-small" :aria-label="t('permission-upload')" v-tooltip="t('permission-upload')" @click="upload" />
    </template>
    <template #editor-name="{ specification: spec, set }">
      <v-text-field :model-value="spec.nameMatch" :label="t('name')" autocomplete="off" density="compact"
        variant="solo-filled" flat hide-details clearable autofocus @update:model-value="set('nameMatch', $event)" />
    </template>
    <template #item-actions="{ item }">
      <s-strip>
        <s-btn-view :permission="Permissions.Permissions.View" @click="show(item, true)" />
        <s-btn-edit v-if="canEdit(item)" @click="show(item)" />
        <v-btn v-if="canManage && item.status !== PermissionStatus.Removed" :icon="mdiDelete" size="x-small"
          v-tooltip="t('remove')" @click.stop="remove(item)" />
      </s-strip>
    </template>
    <template #item.name="{ item, value }">
      <div class="flex flex-col items-start py-1">
        <div class="flex flex-row flex-wrap items-center gap-2">
          <span class="cursor-pointer" v-tooltip="t('filter-by-value', { value })"
            @click.stop="specification.nameMatch = item.name">{{ value }}</span>
          <v-chip v-if="item.status === PermissionStatus.Removed" size="x-small" color="error" variant="tonal">
            {{ t("removed") }}
          </v-chip>
        </div>
        <div v-if="item.description" class="text-sm font-normal text-neutral-600 dark:text-neutral-400">
          {{ item.description }}
        </div>
      </div>
    </template>
    <template #item.status="{ item }">
      <StatusSwitch :active="item.status === PermissionStatus.Active" :permission="Permissions.Permissions.Manage"
        :save="(active) => setStatus(item, active ? PermissionStatus.Active : PermissionStatus.Deactivated)" />
    </template>
  </s-list-view>
  <router-view v-if="isManaging" />
  <s-drawer v-else />
</template>

<script setup lang="ts">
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
import StatusSwitch from "@/components/StatusSwitch.vue";
import { useJsonDownload } from "@/composables/useJsonDownload";
import type { ListFilter } from "@/composables/useListFilters";
import type { ListViewDefinition } from "@/composables/useListView";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import { useRecordStatus } from "@/composables/useRecordStatus";
import { useSearchList } from "@/composables/useSearchList";
import { PermissionStatus } from "@/enums";
import Permissions, { getRegisterPermission } from "@/permissions";
import type { Permission } from "@/portal";
import { useConfirmationStore } from "@/stores/confirmation";
import { useDrawerStore } from "@/stores/drawer";
import { useSessionStore } from "@/stores/session";

const route = useRoute();
const router = useRouter();
const confirmationStore = useConfirmationStore();
const drawerStore = useDrawerStore();
const sessionStore = useSessionStore();
const { t } = useI18n({ useScope: "global" });
const { getRecordRoute } = useRecordRoutes("permission");
const { setStatus } = useRecordStatus({ api: accessApi, path: "v1/permissions" });

const selected = ref<string[]>([]);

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

const list = useSearchList<Permission>({
  api: accessApi,
  path: "v1/permissions/search",
  specification,
  headers: [
    {
      title: t("permission"),
      value: "name",
      searchValues: ["description"],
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

// a new permission is registered in the drawer, whereas an existing one has pages of its own
const isManaging = computed(() => !!route.params.id);

const canManage = computed(() => sessionStore.hasPermission(Permissions.Permissions.Manage));

const canEdit = (item: Permission) => !!getRecordRoute(item.id, false);

const add = () => router.push({ name: "permission" });

const upload = () => router.push({ name: "permission-upload" });

const show = (item: Permission, isViewing = false) => {
  const to = getRecordRoute(item.id, isViewing);

  if (to) {
    router.push(to);
  }
};

// a permission that has been removed remains in the list, and can be activated again
const remove = async (item: Permission) => {
  if (!(await confirmationStore.show({ messageKey: "_confirmation.remove" })).confirmed) {
    return;
  }

  busy.value = true;

  try {
    await setStatus(item, PermissionStatus.Removed);
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    busy.value = false;
  }
};

const downloadPermissions = useJsonDownload({
  api: accessApi,
  path: "v1/permissions/download",
  fileName: "permissions.json",
});

const download = () => downloadPermissions(selected.value);

onMounted(() => {
  drawerStore.initialize({
    refresh,
    parentPath: "/permissions",
  });

  refresh();
});
</script>
