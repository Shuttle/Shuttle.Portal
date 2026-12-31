<template>
  <s-page :title="role?.name ?? t('role')" :description="role?.tenantName" close-path="/roles">
    <v-progress-linear :active="busy" indeterminate color="primary" height="2" class="mb-2" />
    <s-sections v-if="role" :items="sections" :label="t('role')">
      <s-read-only :view-only="isViewing">
        <router-view v-slot="{ Component }">
          <component :is="Component" :key="`${role.id}-${isViewing}`" />
        </router-view>
      </s-read-only>
    </s-sections>
    <v-alert v-else-if="!busy" type="info" variant="tonal">{{ t("_messages.record-not-found") }}</v-alert>
  </s-page>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { mdiAccountGroupOutline, mdiAccountOutline, mdiShieldOutline } from "@mdi/js";
import { accessApi } from "@/api";
import type { SectionItem } from "@/components/ShuttleSections.vue";
import { provideRecord } from "@/composables/useRecordManagement";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import type { Role } from "@/portal";

const props = defineProps<{
  id: string;
}>();

const { t } = useI18n({ useScope: "global" });
const { record: role, busy } = provideRecord<Role>({
  api: accessApi,
  path: "v1/roles",
  id: () => props.id,
});
const { isViewing, getSectionRoute } = useRecordRoutes("role");

const sections = computed<SectionItem[]>(() => [
  { title: t("general"), icon: mdiAccountGroupOutline, to: getSectionRoute("general", props.id) },
  { title: t("permissions"), icon: mdiShieldOutline, to: getSectionRoute("permissions", props.id) },
  { title: t("identities"), icon: mdiAccountOutline, to: getSectionRoute("identities", props.id) },
]);
</script>
