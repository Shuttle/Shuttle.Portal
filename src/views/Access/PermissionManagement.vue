<template>
  <s-page :title="permission?.name ?? t('permission')" :description="permission?.description" close-path="/permissions">
    <v-progress-linear :active="busy" indeterminate color="primary" height="2" class="mb-2" />
    <s-sections v-if="permission" :items="sections" :label="t('permission')">
      <s-read-only :view-only="isViewing">
        <router-view v-slot="{ Component }">
          <component :is="Component" :key="`${permission.id}-${isViewing}`" />
        </router-view>
      </s-read-only>
    </s-sections>
    <v-alert v-else-if="!busy" type="info" variant="tonal">{{ t("_messages.record-not-found") }}</v-alert>
  </s-page>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { mdiShieldOutline } from "@mdi/js";
import { accessApi } from "@/api";
import type { SectionItem } from "@/components/ShuttleSections.vue";
import { provideRecord } from "@/composables/useRecordManagement";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import type { Permission } from "@/portal";

const props = defineProps<{
  id: string;
}>();

const { t } = useI18n({ useScope: "global" });
const { record: permission, busy } = provideRecord<Permission>({
  api: accessApi,
  path: "v1/permissions",
  id: () => props.id,
});
const { isViewing, getSectionRoute } = useRecordRoutes("permission");

const sections = computed<SectionItem[]>(() => [
  { title: t("general"), icon: mdiShieldOutline, to: getSectionRoute("general", props.id) },
]);
</script>
