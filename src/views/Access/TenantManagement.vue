<template>
  <s-page :title="tenant?.name ?? t('tenant')" :description="tenant?.id" close-path="/tenants">
    <v-progress-linear :active="busy" indeterminate color="primary" height="2" class="mb-2" />
    <s-sections v-if="tenant" :items="sections" :label="t('tenant')">
      <s-read-only :view-only="isViewing">
        <router-view v-slot="{ Component }">
          <component :is="Component" :key="tenant.id" />
        </router-view>
      </s-read-only>
    </s-sections>
    <v-alert v-else-if="!busy" type="info" variant="tonal">{{ t("_messages.record-not-found") }}</v-alert>
  </s-page>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { mdiDomain } from "@mdi/js";
import { accessApi } from "@/api";
import type { SectionItem } from "@/components/ShuttleSections.vue";
import { provideRecord } from "@/composables/useRecordManagement";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import type { Tenant } from "@/portal";

const props = defineProps<{
  id: string;
}>();

const { t } = useI18n({ useScope: "global" });
const { record: tenant, busy } = provideRecord<Tenant>({
  api: accessApi,
  path: "v1/tenants",
  id: () => props.id,
});
const { isViewing, getSectionRoute } = useRecordRoutes("tenant");

const sections = computed<SectionItem[]>(() => [
  { title: t("general"), icon: mdiDomain, to: getSectionRoute("general", props.id) },
]);
</script>
