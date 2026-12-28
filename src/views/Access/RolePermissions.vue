<template>
  <v-card flat>
    <v-card-title class="sv-card-title">
      <s-title
        :title="`${t('permissions')} - ${name}`"
        close-drawer
        type="borderless"
      />
      <s-strip>
        <v-btn :icon="mdiRefresh" size="small" @click="refresh"></v-btn>
        <s-text-field
          v-model="search"
          density="compact"
          :label="$t('search')"
          :prepend-inner-icon="mdiMagnify"
          variant="solo-filled"
          flat
          hide-details
          single-line
        ></s-text-field>
      </s-strip>
    </v-card-title>
    <v-divider></v-divider>
    <s-data-table
      :items="items"
      :headers="headers"
      :mobile="null"
      mobile-breakpoint="md"
      v-model:search="search"
      :loading="busy"
    >
      <template v-slot:item.active="{ item }">
        <v-icon v-if="item.working" :icon="mdiTimerSand"></v-icon>
        <v-checkbox-btn
          v-else
          v-model="item.active"
          @update:model-value="toggle(item)"
        />
      </template>
      <template v-slot:item.statusIcon="{ item }">
        <v-icon :icon="item.statusIcon" :class="getIconClasses(item)"></v-icon>
      </template>
      <template v-slot:item.permission="{ item }">
        <span :class="!item.active ? 'text-gray-500' : ''">{{
          item.name
        }}</span>
      </template>
    </s-data-table>
  </v-card>
</template>

<script setup lang="ts">
import { accessApi } from "@/api";
import { computed, onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import {
  mdiMagnify,
  mdiTimerSand,
  mdiRefresh,
  mdiCheckCircleOutline,
  mdiDeleteCircleOutline,
  mdiMinusCircleOutline,
} from "@mdi/js";
import type { IdentifierAvailability, Permission } from "@/portal";
import { useSnackbarStore } from "@/stores/snackbar";

const { t } = useI18n({ useScope: "global" });
const snackbarStore = useSnackbarStore();

const props = defineProps<{
  id: string;
}>();

type PermissionItem = Permission & {
  active: boolean;
  activeOnToggle: boolean;
  working: boolean;
  statusName: string;
  statusIcon: string;
};

const name: Ref<string> = ref("");
const rolePermissions: Ref<PermissionItem[]> = ref([]);
const permissions = ref([]);
const busy: Ref<boolean> = ref(false);
const search: Ref<string> = ref("");
let timeoutId: ReturnType<typeof setTimeout> | undefined;

const headers: any = [
  {
    value: "active",
    headerProps: {
      class: "w-1",
    },
    align: "center",
    filterable: false,
  },
  {
    value: "statusIcon",
    headerProps: {
      class: "w-1",
    },
    filterable: false,
  },
  {
    title: t("permission"),
    value: "name",
  },
  {
    title: t("status"),
    value: "statusName",
  },
];

const getIconClasses = (item: PermissionItem) => {
  switch (item.status) {
    case 1: {
      return "text-green-500";
    }
    case 2: {
      return "text-yellow-500";
    }
    case 3: {
      return "text-red-500";
    }
  }
};

const items: ComputedRef<PermissionItem[]> = computed(() => {
  const result: PermissionItem[] = [];

  rolePermissions.value.forEach((item) => {
    result.push({
      ...item,
      active: true,
      working: false,
    });
  });

  permissions.value
    .filter((item: PermissionItem) => {
      return !result.some((r) => r.id == item.id);
    })
    .forEach((item: PermissionItem) => {
      result.push({
        ...item,
        active: false,
        working: false,
      });
    });

  const active = t("active");
  const deactivated = t("deactivated");
  const removed = t("removed");

  result.forEach((item: PermissionItem) => {
    let statusName = active;
    let statusIcon = mdiCheckCircleOutline;

    switch (item.status) {
      case 2: {
        statusName = deactivated;
        statusIcon = mdiMinusCircleOutline;
        break;
      }
      case 3: {
        statusName = removed;
        statusIcon = mdiDeleteCircleOutline;
        break;
      }
    }

    item.statusName = statusName;
    item.statusIcon = statusIcon;
  });

  // Selected permissions are listed first, each group in alphabetical order of permission name.
  result.sort(
    (a, b) =>
      Number(b.active) - Number(a.active) ||
      (a.name ?? "").localeCompare(b.name ?? "", undefined, { sensitivity: "base" }),
  );

  // Items become reactive only after sorting; otherwise the computed tracks `active` and a toggle rebuilds the list.
  return result.map((item) => reactive(item));
});

const refresh = async () => {
  const roleResponse = await accessApi.get(`v1/roles/${props.id}`);

  name.value = roleResponse.data.name;
  rolePermissions.value = roleResponse.data.permissions;

  const permissionsResponse = await accessApi.post("v1/permissions/search", {});

  permissions.value = permissionsResponse.data;
};

const workingItems: ComputedRef<PermissionItem[]> = computed(() => {
  return items.value.filter((item) => {
    return item.working;
  });
});

const workingCount: ComputedRef<number> = computed(() => {
  return workingItems.value.length;
});

const getPermissionItem = (id: string) => {
  return items.value.find((item) => item.id === id);
};

const getPermissionAvailability = async () => {
  if (workingCount.value === 0) {
    return;
  }

  const response = await accessApi.post<IdentifierAvailability[]>(
    `v1/roles/${props.id}/permissions/availability`,
    {
      values: workingItems.value.map((item) => item.id),
    },
  );

  response.data.forEach((availability) => {
    const permissionItem = getPermissionItem(availability.id);

    if (!permissionItem) {
      return;
    }

    permissionItem.working = permissionItem.activeOnToggle
      ? availability.active
      : !availability.active;
  });

  timeoutId = setTimeout(() => {
    getPermissionAvailability();
  }, 1000);
};

const toggle = async (item: PermissionItem) => {
  if (item.working) {
    snackbarStore.working();
    return;
  }

  item.working = true;
  item.activeOnToggle = !item.active;

  await accessApi.patch(`v1/roles/${props.id}/permissions/${item.id}/status`, {
    active: item.active,
  });

  getPermissionAvailability();
};

onMounted(() => {
  refresh();
});

onBeforeUnmount(() => {
  if (timeoutId) {
    clearTimeout(timeoutId);
    timeoutId = undefined;
  }
});
</script>
