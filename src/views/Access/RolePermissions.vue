<template>
  <v-card flat border :title="t('permissions')">
    <v-card-text>
      <AssignmentTable :items="assignments" :headers="headers" :busy="busy" @assign="assign">
        <template #item.status="{ item, value }">
          <div class="flex flex-row items-center gap-2">
            <v-icon :icon="getStatusIcon(item).icon" :class="getStatusIcon(item).class" size="small" />
            <span>{{ value }}</span>
          </div>
        </template>
      </AssignmentTable>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { mdiCheckCircleOutline, mdiDeleteCircleOutline, mdiMinusCircleOutline } from "@mdi/js";
import { accessApi } from "@/api";
import AssignmentTable from "@/components/AssignmentTable.vue";
import { useAssignments } from "@/composables/useAssignments";
import { usePermissionStatuses } from "@/composables/useData";
import { useRecord } from "@/composables/useRecordManagement";
import type { Permission, Role } from "@/portal";

const { t } = useI18n({ useScope: "global" });
const { record: role, isChangeable, refresh } = useRecord<Role>();
const permissionStatuses = usePermissionStatuses();

const { assignments, setAssignments, assign } = useAssignments({
  api: accessApi,
  path: `v1/roles/${role.value.id}/permissions`,
  changed: refresh,
});

const busy = ref(false);

const headers = [
  { title: t("permission"), value: "name" },
  { title: t("description"), value: "description" },
  {
    title: t("status"),
    key: "status",
    value: (item: Permission) => permissionStatuses.find((status) => status.value === item.status)?.text ?? item.status,
  },
];

const getStatusIcon = (item: Permission) => {
  switch (item.status) {
    case 2:
      return { icon: mdiMinusCircleOutline, class: "text-yellow-500" };
    case 3:
      return { icon: mdiDeleteCircleOutline, class: "text-red-500" };
    default:
      return { icon: mdiCheckCircleOutline, class: "text-green-500" };
  }
};

onMounted(async () => {
  setAssignments(role.value.permissions ?? []);

  if (!isChangeable.value) {
    return;
  }

  busy.value = true;

  try {
    const { data } = await accessApi.post<Permission[]>("v1/permissions/search", {});

    setAssignments(role.value.permissions ?? [], data ?? []);
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    busy.value = false;
  }
});
</script>
