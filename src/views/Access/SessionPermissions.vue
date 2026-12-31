<template>
  <v-card flat border :title="t('permissions')">
    <v-card-text>
      <v-select v-if="tenants.length > 1" v-model="tenantId" :items="tenants" :label="t('tenant')" density="compact"
        variant="solo-filled" flat hide-details clearable :readonly="false" menu-icon="$dropdown" class="mb-3 max-w-64" />
      <s-data-table :items="visiblePermissions" :headers="headers"
        :sort-by="[{ key: 'tenantName', order: 'asc' }, { key: 'name', order: 'asc' }]" :mobile="null"
        mobile-breakpoint="md" density="compact" class="border border-neutral-300 dark:border-neutral-700 rounded">
        <template #no-data>{{ t("table-empty") }}</template>
      </s-data-table>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useRecord } from "@/composables/useRecordManagement";
import type { Session, SessionPermission } from "@/portal";
import { useSessionStore } from "@/stores/session";

const { t } = useI18n({ useScope: "global" });
const sessionStore = useSessionStore();
const { record: session } = useRecord<Session>();

const tenantId = ref<string | null>(null);

const permissions = computed(() =>
  sessionStore.systemTenantActive
    ? session.value.permissions
    : session.value.permissions.filter((permission) => permission.tenantId === sessionStore.tenantId),
);

const tenants = computed(() =>
  [...new Set(permissions.value.map((permission) => permission.tenantId))].map((id) => ({
    title: sessionStore.getTenantName(id),
    value: id,
  })),
);

const visiblePermissions = computed(() =>
  tenantId.value
    ? permissions.value.filter((permission) => permission.tenantId === tenantId.value)
    : permissions.value,
);

const headers = [
  {
    title: t("tenant"),
    key: "tenantName",
    value: (item: SessionPermission) => sessionStore.getTenantName(item.tenantId),
    headerProps: { class: "w-px" },
    cellProps: { class: "whitespace-nowrap" },
  },
  { title: t("permission"), value: "name" },
];
</script>
