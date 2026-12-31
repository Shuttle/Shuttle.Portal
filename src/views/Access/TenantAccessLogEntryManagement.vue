<template>
  <s-page :title="entry?.operation ?? t('tenant-access-log-entry')" :description="entry?.identityName" close-path="/tenant-access-log">
    <v-progress-linear :active="busy" indeterminate color="primary" height="2" class="mb-2" />
    <s-sections v-if="entry" :items="sections" :label="t('tenant-access-log-entry')">
      <s-read-only :view-only="isViewing">
        <router-view v-slot="{ Component }">
          <component :is="Component" :key="entry.id" />
        </router-view>
      </s-read-only>
    </s-sections>
    <v-alert v-else-if="!busy" type="info" variant="tonal">{{ t("_messages.record-not-found") }}</v-alert>
  </s-page>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { mdiClipboardTextClockOutline } from "@mdi/js";
import { accessApi } from "@/api";
import type { SectionItem } from "@/components/ShuttleSections.vue";
import { provideRecord } from "@/composables/useRecordManagement";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import type { TenantAccessLog } from "@/portal";

const props = defineProps<{
  id: string;
  // there is no endpoint that returns a single entry, so the list finds it
  find: (id: string) => Promise<TenantAccessLog | undefined>;
}>();

const { t } = useI18n({ useScope: "global" });
const { record: entry, busy } = provideRecord<TenantAccessLog>({
  api: accessApi,
  path: "v1/tenant-access-log",
  id: () => props.id,
  find: (id) => props.find(id),
});
const { isViewing, getSectionRoute } = useRecordRoutes("tenant-access-log-entry");

const sections = computed<SectionItem[]>(() => [
  { title: t("general"), icon: mdiClipboardTextClockOutline, to: getSectionRoute("general", props.id) },
]);
</script>
