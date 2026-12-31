<template>
  <v-card flat border :title="t('general')">
    <v-card-text>
      <DetailList :items="details" />
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import DetailList from "@/components/DetailList.vue";
import { useRecord } from "@/composables/useRecordManagement";
import { TenantStatus } from "@/enums";
import type { Tenant } from "@/portal";

const { t } = useI18n({ useScope: "global" });
const { record: tenant } = useRecord<Tenant>();

const details = computed(() => [
  { title: t("id"), value: tenant.value.id },
  { title: t("name"), value: tenant.value.name },
  { title: t("status"), value: t(tenant.value.status === TenantStatus.Active ? "active" : "inactive") },
]);
</script>
