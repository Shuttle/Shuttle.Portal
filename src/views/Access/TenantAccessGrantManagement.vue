<template>
  <s-page :title="grant?.ticketReference || t('tenant-access-grant')" :description="grant?.tenantName" close-path="/tenant-access-grants">
    <v-progress-linear :active="busy" indeterminate color="primary" height="2" class="mb-2" />
    <s-sections v-if="grant" :items="sections" :label="t('tenant-access-grant')">
      <s-read-only :view-only="isViewing">
        <router-view v-slot="{ Component }">
          <component :is="Component" :key="grant.id" />
        </router-view>
      </s-read-only>
    </s-sections>
    <v-alert v-else-if="!busy" type="info" variant="tonal">{{ t("_messages.record-not-found") }}</v-alert>
  </s-page>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { mdiKeyChainVariant } from "@mdi/js";
import { accessApi } from "@/api";
import type { SectionItem } from "@/components/ShuttleSections.vue";
import { provideRecord } from "@/composables/useRecordManagement";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import type { TenantAccessGrant } from "@/portal";

const props = defineProps<{
  id: string;
}>();

const { t } = useI18n({ useScope: "global" });
const { record: grant, busy } = provideRecord<TenantAccessGrant>({
  api: accessApi,
  path: "v1/tenant-access-grants",
  id: () => props.id,
  // the page is only available in the system tenant, so the internal details are included
  find: async (id) =>
    (
      await accessApi.get<TenantAccessGrant>(`v1/tenant-access-grants/${id}`, {
        params: { shouldIncludeInternal: true },
      })
    ).data,
});
const { isViewing, getSectionRoute } = useRecordRoutes("tenant-access-grant");

const sections = computed<SectionItem[]>(() => [
  { title: t("general"), icon: mdiKeyChainVariant, to: getSectionRoute("general", props.id) },
]);
</script>
