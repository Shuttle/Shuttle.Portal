<template>
  <v-card flat border :title="t('tokens')">
    <v-card-text>
      <s-data-table :items="tokens" :headers="headers" :mobile="null" mobile-breakpoint="md" density="compact"
        class="border border-neutral-300 dark:border-neutral-700 rounded">
        <template #no-data>{{ t("table-empty") }}</template>
      </s-data-table>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useDateFormatter } from "@/composables/useDateFormatter";
import { useRecord } from "@/composables/useRecordManagement";
import type { Session, SessionToken } from "@/portal";
import { useSessionStore } from "@/stores/session";

const { t } = useI18n({ useScope: "global" });
const sessionStore = useSessionStore();
const { record: session } = useRecord<Session>();

// the section can also be opened by its address
const tokens = computed(() => (sessionStore.systemTenantActive ? session.value.tokens : []));

const headers = [
  {
    title: t("application"),
    value: "application",
    headerProps: { class: "w-px" },
    cellProps: { class: "whitespace-nowrap" },
  },
  {
    title: t("date-registered"),
    key: "dateRegistered",
    value: (item: SessionToken) => useDateFormatter(item.dateRegistered).dateTimeMilliseconds(),
  },
  {
    title: t("expiry-date"),
    key: "expiryDate",
    value: (item: SessionToken) => useDateFormatter(item.expiryDate).dateTimeMilliseconds(),
  },
  { title: t("token-hash"), value: "tokenHash", cellProps: { class: "wrap-anywhere" } },
];
</script>
