<template>
  <v-card flat border :title="t('tenants')">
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
import type { Identity, Tenant } from "@/portal";

const { t } = useI18n({ useScope: "global" });
const { record: identity, isChangeable, refresh } = useRecord<Identity>();

const { assignments, setAssignments, assign } = useAssignments({
  api: accessApi,
  path: `v1/identities/${identity.value.id}/tenants`,
  changed: refresh,
});

const busy = ref(false);

const headers = [{ title: t("name"), value: "name" }];

onMounted(async () => {
  setAssignments(identity.value.tenants ?? []);

  if (!isChangeable.value) {
    return;
  }

  busy.value = true;

  try {
    const { data } = await accessApi.post<Tenant[]>("v1/tenants/search", {});

    setAssignments(identity.value.tenants ?? [], data ?? []);
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    busy.value = false;
  }
});
</script>
