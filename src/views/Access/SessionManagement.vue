<template>
  <s-page :title="session?.identityName ?? t('session')" :description="session?.identityDescription" close-path="/sessions">
    <v-progress-linear :active="busy" indeterminate color="primary" height="2" class="mb-2" />
    <s-sections v-if="session" :items="sections" :label="t('session')">
      <s-read-only :view-only="isViewing">
        <router-view v-slot="{ Component }">
          <component :is="Component" :key="session.id" />
        </router-view>
      </s-read-only>
    </s-sections>
    <v-alert v-else-if="!busy" type="info" variant="tonal">{{ t("_messages.record-not-found") }}</v-alert>
  </s-page>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { mdiKeyVariant, mdiShieldOutline } from "@mdi/js";
import { accessApi } from "@/api";
import type { SectionItem } from "@/components/ShuttleSections.vue";
import { provideRecord } from "@/composables/useRecordManagement";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import type { Session } from "@/portal";
import { useSessionStore } from "@/stores/session";

const props = defineProps<{
  id: string;
}>();

const { t } = useI18n({ useScope: "global" });
const sessionStore = useSessionStore();
const { record: session, busy } = provideRecord<Session>({
  api: accessApi,
  path: "v1/sessions",
  id: () => props.id,
  // there is no endpoint that returns a single session
  find: async (id) => (await accessApi.post<Session[]>("v1/sessions/search", { ids: [id] })).data?.[0],
});
const { isViewing, getSectionRoute } = useRecordRoutes("session");

const sections = computed<SectionItem[]>(() => [
  { title: t("permissions"), icon: mdiShieldOutline, to: getSectionRoute("permissions", props.id) },
  // the tokens are for all the tenants of the identity
  ...(sessionStore.systemTenantActive
    ? [{ title: t("tokens"), icon: mdiKeyVariant, to: getSectionRoute("tokens", props.id) }]
    : []),
]);
</script>
