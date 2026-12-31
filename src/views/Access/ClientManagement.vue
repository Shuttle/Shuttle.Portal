<template>
  <s-page :title="client?.displayName ?? t('client')" :description="client?.clientId" close-path="/clients">
    <v-progress-linear :active="busy" indeterminate color="primary" height="2" class="mb-2" />
    <s-sections v-if="client" :items="sections" :label="t('client')">
      <s-read-only :view-only="isViewing">
        <router-view v-slot="{ Component, route }">
          <component :is="Component" :key="`${client.id}-${String(route.name)}`" />
        </router-view>
      </s-read-only>
    </s-sections>
    <v-alert v-else-if="!busy" type="info" variant="tonal">{{ t("_messages.record-not-found") }}</v-alert>
  </s-page>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { mdiApplicationOutline, mdiKeyVariant, mdiLoginVariant, mdiLogoutVariant } from "@mdi/js";
import { accessApi } from "@/api";
import type { SectionItem } from "@/components/ShuttleSections.vue";
import { provideRecord } from "@/composables/useRecordManagement";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import type { Client } from "@/portal";

const props = defineProps<{
  id: string;
}>();

const { t } = useI18n({ useScope: "global" });
const { record: client, busy } = provideRecord<Client>({
  api: accessApi,
  path: "v1/clients",
  id: () => props.id,
});
const { isViewing, getSectionRoute } = useRecordRoutes("client");

const getSection = (section: string, title: string, icon: string): SectionItem => ({
  title,
  icon,
  to: getSectionRoute(section, props.id),
});

const sections = computed<SectionItem[]>(() => [
  getSection("general", t("general"), mdiApplicationOutline),
  getSection("redirect-uris", t("redirect-uris"), mdiLoginVariant),
  getSection("post-logout-redirect-uris", t("post-logout-redirect-uris"), mdiLogoutVariant),
  // only a confidential client has a secret
  ...(client.value?.clientType === 2 && !isViewing.value ? [getSection("secret", t("secret"), mdiKeyVariant)] : []),
]);
</script>
