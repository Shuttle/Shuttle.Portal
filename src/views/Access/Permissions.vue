<template>
  <v-card flat>
    <v-card-title class="sv-card-title">
      <s-title :title="$t('permissions')" />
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
      :show-select="sessionStore.hasPermission(Permissions.Permissions.Manage)"
      v-model="selected"
    >
      <template v-slot:no-data>
        <div class="p-4 text-center">
          <div>{{ t("table-empty") }}</div>
          <s-clear-filters v-if="filterBar.hasNonDefaultFilters" class="mt-2" :bar="filterBar" />
        </div>
      </template>
      <template v-slot:header.action="">
        <div
          class="flex flex-row items-center gap-2"
          v-if="sessionStore.hasPermissions(getRegisterPermission(Permissions.Permissions))"
        >
          <s-btn-add @click="add"></s-btn-add>
          <v-btn :icon="mdiUpload" size="x-small" @click="upload"></v-btn>
          <v-btn
            :icon="mdiDownload"
            size="x-small"
            @click="download"
            v-if="selected.length"
          ></v-btn>
        </div>
      </template>
      <template v-slot:item.status="{ item }">
        <div class="flex flex-row items-center my-2">
          <v-btn-toggle v-model="item.status" variant="outlined" divided>
            <v-btn
              v-for="status in statuses"
              v-bind:key="status.value"
              size="x-small"
              density="compact"
              :disabled="item.working"
              :value="status.value"
              @click.prevent="setStatus(item)"
              >{{ status.text }}</v-btn
            >
          </v-btn-toggle>
          <div
            v-if="item.working"
            class="flex flex-row items-center justify-center ml-2"
          >
            <v-icon :icon="mdiTimerSand"></v-icon>
          </div>
        </div>
      </template>
      <template v-slot:item.name="{ item }">
        <div class="flex items-center">
          <span class="grow cursor-pointer" v-tooltip="t('filter-by-value', { value: item.name })"
            @click.stop="specification.nameMatch = item.name">{{ item.name }}</span>
          <s-btn-edit
            v-if="sessionStore.hasPermission(Permissions.Permissions.Manage)"
            @click.stop="rename(item)"
            class="flex-none"
          />
        </div>
      </template>
      <template v-slot:item.description="{ item }">
        <div class="flex items-center">
          <div class="grow">{{ item.description }}</div>
          <s-btn-edit
            v-if="sessionStore.hasPermission(Permissions.Permissions.Manage)"
            @click.stop="description(item)"
            class="flex-none"
          />
        </div>
      </template>
    </s-data-table>
  </v-card>
  <s-drawer></s-drawer>
</template>

<script setup lang="ts">
import { accessApi } from "@/api";
import { computed, onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import { mdiTimerSand, mdiDownload, mdiUpload, mdiFormTextbox } from "@mdi/js";
import { useDebounceFn } from "@vueuse/core";
import { useRouter } from "vue-router";
import { useSecureTableHeaders } from "@/composables/useSecureTableHeaders";
import { useFilterBar, type FilterDefinition } from "@/composables/useFilterBar";
import { useFindInResults } from "@/composables/useFindInResults";
import Permissions, { getRegisterPermission } from "@/permissions";
import type { Permission, PermissionSpecification } from "@/portal";
import { useSessionStore } from "@/stores/session";
import { usePermissionStatuses } from "@/composables/useData";
import { useDrawerStore } from "@/stores/drawer";

const sessionStore = useSessionStore();
const { t } = useI18n({ useScope: "global" });
const router = useRouter();
const drawerStore = useDrawerStore();

const busy: Ref<boolean> = ref(false);
const selected: Ref<string[]> = ref([]);
let timeoutId: ReturnType<typeof setTimeout> | undefined;

type PermissionItem = Permission & {
  working: boolean;
};

const statuses = usePermissionStatuses();

const specification = reactive<PermissionSpecification>({ nameMatch: "" });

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
    permission: getRegisterPermission(Permissions.Permissions),
    filterable: false,
  },
  {
    title: t("status"),
    value: "status",
    headerProps: {
      class: "xl:w-72",
    },
    permission: Permissions.Permissions.Manage,
    filterable: false,
  },
  {
    headerProps: {
      class: "w-96",
    },
    title: t("permission"),
    value: "name",
  },
  {
    title: t("description"),
    value: "description",
  },
]);

const items: Ref<PermissionItem[]> = ref([]);

const workingItems = computed(() => {
  return items.value.filter((item: any) => {
    return item.working;
  });
});

const workingCount = computed(() => {
  return workingItems.value.length;
});

const getPermissionItem = (id: string): PermissionItem | undefined => {
  return items.value.find((item: PermissionItem) => {
    return item.id === id;
  });
};

const getWorkingPermissions = async () => {
  if (workingCount.value === 0) {
    return;
  }

  try {
    const response = await accessApi.post(`v1/permissions/search`, {
      ids: workingItems.value.map((item) => item.id),
    });

    response.data.forEach((item: PermissionItem) => {
      const permission = getPermissionItem(item.id);

      if (!permission) {
        return;
      }

      permission.working = permission.status !== item.status;
    });
  } finally {
    timeoutId = setTimeout(() => {
      getWorkingPermissions();
    }, 1000);
  }
};

const { search, displayedItems } = useFindInResults(items, headers);

let latestRequest = 0;

const refresh = async () => {
  const request = ++latestRequest;

  busy.value = true;

  try {
    const response = await accessApi.post(
      "v1/permissions/search",
      specification,
    );

    // Filters are applied as they change, so a slower, earlier response should not replace a later one.
    if (request !== latestRequest) {
      return;
    }

    items.value = response?.data;
  } finally {
    if (request === latestRequest) {
      busy.value = false;
    }
  }
};

const refreshDebounced = useDebounceFn(refresh, 400);

watch(specification, refreshDebounced, { deep: true });

const setStatus = async (permission: PermissionItem) => {
  permission.working = true;

  try {
    await accessApi.patch(`v1/permissions/${permission.id}/status`, {
      status: permission.status,
    });

    getWorkingPermissions();
  } finally {
    permission.working = false;
  }
};

const add = () => {
  router.push({ name: "permission" });
};

const upload = () => {
  router.push({ name: "permission-upload" });
};

const rename = (item: PermissionItem) => {
  router.push({ name: "permission-rename", params: { id: item.id } });
};

const description = (item: PermissionItem) => {
  router.push({ name: "permission-description", params: { id: item.id } });
};

const download = async () => {
  if (selected.value.length === 0) {
    return;
  }

  const response = await accessApi.post(
    "v1/permissions/download",
    selected.value,
    { responseType: "blob" },
  );

  const blob = new Blob([response.data], { type: "application/json" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "permissions.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
};

onMounted(() => {
  refresh();

  drawerStore.initialize({
    refresh: refresh,
    parentPath: "/permissions",
  });
});

onBeforeUnmount(() => {
  if (timeoutId) {
    clearTimeout(timeoutId);
    timeoutId = undefined;
  }
});
</script>
