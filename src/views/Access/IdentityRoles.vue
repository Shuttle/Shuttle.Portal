<template>
  <v-card flat border :title="t('roles')">
    <v-card-text>
      <v-alert v-if="!isAssignable" type="info" density="compact" variant="tonal">
        {{ t("_messages.identity-not-in-tenant") }}
      </v-alert>
      <AssignmentTable v-else :items="items" :headers="headers" :busy="busy" @assign="assign">
        <template v-if="tenants.length > 1" #filters>
          <v-select v-model="tenantId" :items="tenants" item-title="name" item-value="id" :label="t('tenant')"
            density="compact" variant="solo-filled" flat hide-details clearable :readonly="false"
            class="w-full flex-none sm:w-60" />
        </template>
      </AssignmentTable>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { accessApi } from "@/api";
import AssignmentTable from "@/components/AssignmentTable.vue";
import { useAssignments, type AssignmentOption } from "@/composables/useAssignments";
import { useRecord } from "@/composables/useRecordManagement";
import type { Identity, IdentityTenant } from "@/portal";
import { useSessionStore } from "@/stores/session";

const { t } = useI18n({ useScope: "global" });
const sessionStore = useSessionStore();
const { record: identity, isChangeable, refresh } = useRecord<Identity>();

const { assignments, setAssignments, assign } = useAssignments({
  api: accessApi,
  path: `v1/identities/${identity.value.id}/roles`,
  changed: refresh,
});

const busy = ref(false);
const tenantId = ref<string | null>(null);

// The roles in every tenant of the identity can be changed from within the system tenant, whereas any other tenant can only
// change its own.
const isAssignable = computed(
  () =>
    !isChangeable.value ||
    sessionStore.systemTenantActive ||
    !!identity.value.tenants?.some((item) => item.id === sessionStore.tenantId),
);

const showsTenants = computed(() => !isChangeable.value || sessionStore.systemTenantActive);

const headers = computed(() => [
  { title: t("role-name"), value: "name" },
  ...(showsTenants.value ? [{ title: t("tenant"), value: "tenantName" }] : []),
]);

const tenants = computed<IdentityTenant[]>(() =>
  assignments.value
    .filter(
      (item, index, items) =>
        showsTenants.value && items.findIndex((other) => other.tenantId === item.tenantId) === index,
    )
    .map((item) => ({ id: item.tenantId!, name: item.tenantName ?? "" }))
    .sort((a, b) => a.name.localeCompare(b.name)),
);

const items = computed(() =>
  tenantId.value ? assignments.value.filter((item) => item.tenantId === tenantId.value) : assignments.value,
);

const getAssigned = () =>
  (identity.value.roles ?? []).filter((item) => showsTenants.value || item.tenantId === sessionStore.tenantId);

onMounted(async () => {
  setAssignments(getAssigned());

  if (!isChangeable.value || !isAssignable.value) {
    return;
  }

  busy.value = true;

  try {
    const { data } = await accessApi.post<AssignmentOption[]>(
      "v1/roles/search",
      sessionStore.systemTenantActive ? { tenantIds: identity.value.tenants?.map((item) => item.id) } : {},
    );

    setAssignments(getAssigned(), data ?? []);
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    busy.value = false;
  }
});
</script>
