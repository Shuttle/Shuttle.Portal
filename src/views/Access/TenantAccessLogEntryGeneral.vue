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
import { useDateFormatter } from "@/composables/useDateFormatter";
import { useRecord } from "@/composables/useRecordManagement";
import type { TenantAccessLog } from "@/portal";

const { t } = useI18n({ useScope: "global" });
const { record: entry } = useRecord<TenantAccessLog>();

const details = computed(() => {
  const item = entry.value;

  return [
    { title: t("accessed-at"), value: useDateFormatter(item.accessedAt).dateTime() },
    { title: t("accessed-by"), value: item.identityName },
    { title: t("outcome"), value: t(`enums.tenant-access-outcome.${item.outcome}`) },
    { title: t("application"), value: item.application },
    { title: t("tenant"), value: item.tenantName },
    { title: t("scope"), value: item.scope },
    { title: t("operation"), value: item.operation },
    { title: t("access-type"), value: t(item.isWrite ? "log-access-write" : "log-access-read") },
    { title: t("ticket"), value: item.ticketReference },
    { title: t("records"), value: item.recordCount },
    { title: t("filters-used"), value: item.filterNames.join(", ") || t("none") },
    { title: t("record-ids"), value: item.recordIds.length ? item.recordIds : t("none") },
  ];
});
</script>
