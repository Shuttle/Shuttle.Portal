<template>
  <v-card flat border :title="t('identities')">
    <v-card-text>
      <AssignmentTable :items="assignments" :headers="headers" :busy="busy" @assign="assign" />
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { accessApi } from "@/api";
import AssignmentTable from "@/components/AssignmentTable.vue";
import { useAssignments } from "@/composables/useAssignments";
import { useRecord } from "@/composables/useRecordManagement";
import type { Identity, Role } from "@/portal";

const { t } = useI18n({ useScope: "global" });
const { record: role, isChangeable, refresh } = useRecord<Role>();

// the role is assigned to the identity, so the endpoints are those of the identity
const { assignments, setAssignments, assign } = useAssignments({
  api: accessApi,
  path: (item) => `v1/identities/${item.id}/roles`,
  getId: () => role.value.id,
  changed: refresh,
});

const busy = ref(false);

const headers = [
  { title: t("name"), value: "name" },
  { title: t("description"), value: "description" },
];

onMounted(async () => {
  setAssignments(role.value.identities ?? []);

  if (!isChangeable.value) {
    return;
  }

  busy.value = true;

  try {
    const { data } = await accessApi.post<Identity[]>("v1/identities/search", { shouldIncludeTenants: true });

    // a role can only be assigned to an identity that belongs to the tenant of the role
    const available = (data ?? []).filter((item) => item.tenants?.some((tenant) => tenant.id === role.value.tenantId));

    setAssignments(role.value.identities ?? [], available);
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    busy.value = false;
  }
});
</script>
