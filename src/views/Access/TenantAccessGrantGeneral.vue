<template>
  <v-card flat border :title="t('general')">
    <v-card-text>
      <v-alert v-if="grant.internal?.isNotificationWithheld" type="warning" variant="tonal" density="compact"
        class="mb-3">{{ t("notification-withheld") }}</v-alert>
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
import { useTenantAccessGrantText } from "@/composables/useTenantAccessGrantText";
import type { TenantAccessGrant } from "@/portal";

const { t } = useI18n({ useScope: "global" });
const { record: grant } = useRecord<TenantAccessGrant>();
const { getStatus, getEmergency, getAccessType } = useTenantAccessGrantText();

const at = (date?: string, name?: string) => {
  const value = useDateFormatter(date).dateTime();

  return value && name ? t("value-by", { value, name }) : value;
};

const details = computed(() => {
  const item = grant.value;
  const internal = item.internal;

  return [
    { title: t("application"), value: item.application },
    { title: t("tenant"), value: item.tenantName },
    { title: t("ticket"), value: item.ticketReference },
    { title: t("status"), value: getStatus(item) },
    { title: t("emergency"), value: getEmergency(item) },
    { title: t("scopes"), value: item.scopes.join(", ") },
    { title: t("access-type"), value: getAccessType(item) },
    { title: t("expires-at"), value: at(item.expiresAt) },
    { title: t("reason"), value: item.reason },
    { title: t("duration-hours"), value: item.durationHours || null },
    {
      title: t("category"),
      value: item.category ? t(`enums.emergency-access-category.${item.category}`) : null,
    },
    { title: t("requested"), value: at(item.requestedAt, item.requestedBy) },
    // no longer of interest once there has been a decision
    { title: t("lapses-at"), value: item.grantedAt || item.declinedAt ? null : at(item.lapsesAt) },
    { title: t("given"), value: at(item.grantedAt, item.grantedBy) },
    { title: t("declined"), value: at(item.declinedAt, item.declinedBy) },
    { title: t("revoked"), value: at(item.revokedAt, item.revokedBy) },
    { title: t("legal-basis"), value: internal?.legalBasis },
    { title: t("legal-basis-confirmed-by"), value: internal?.legalBasisConfirmedBy },
    {
      title: t("notification-released"),
      value: at(internal?.notificationReleasedAt, internal?.notificationReleasedBy),
    },
    { title: t("review-due-at"), value: internal?.reviewedAt ? null : at(internal?.reviewDueAt) },
    { title: t("reviewed"), value: at(internal?.reviewedAt, internal?.reviewedBy) },
    {
      title: t("outcome"),
      value: internal?.reviewOutcome
        ? t(`enums.emergency-access-review-outcome.${internal.reviewOutcome}`)
        : null,
    },
    { title: t("review-notes"), value: internal?.reviewNotes },
  ];
});
</script>
