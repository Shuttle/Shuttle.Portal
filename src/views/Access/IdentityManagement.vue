<template>
  <s-page :title="identity?.name ?? t('identity')" :description="identity?.description" close-path="/identities">
    <v-progress-linear :active="busy" indeterminate color="primary" height="2" class="mb-2" />
    <s-sections v-if="identity" :items="sections" :label="t('identity')">
      <s-read-only :view-only="isViewing">
        <router-view v-slot="{ Component }">
          <component :is="Component" :key="`${identity.id}-${isViewing}`" />
        </router-view>
      </s-read-only>
    </s-sections>
    <v-alert v-else-if="!busy" type="info" variant="tonal">{{ t("_messages.record-not-found") }}</v-alert>
  </s-page>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
  mdiAccountGroupOutline,
  mdiAccountOutline,
  mdiDomain,
  mdiKey,
  mdiLoginVariant,
  mdiTagMultipleOutline,
} from "@mdi/js";
import { accessApi } from "@/api";
import type { SectionItem } from "@/components/ShuttleSections.vue";
import { provideRecord } from "@/composables/useRecordManagement";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import { allowsSignInMethod } from "@/composables/useSignInMethods";
import { SignInMethod } from "@/enums";
import type { Identity } from "@/portal";

const props = defineProps<{
  id: string;
}>();

const { t } = useI18n({ useScope: "global" });
const { record: identity, busy } = provideRecord<Identity>({
  api: accessApi,
  path: "v1/identities",
  id: () => props.id,
});
const { isViewing, getSectionRoute } = useRecordRoutes("identity");

const getSection = (section: string, title: string, icon: string): SectionItem => ({
  title,
  icon,
  to: getSectionRoute(section, props.id),
});

const allowsPassword = computed(
  () => !!identity.value && allowsSignInMethod(identity.value, SignInMethod.Password),
);

const sections = computed<SectionItem[]>(() => [
  getSection("general", t("general"), mdiAccountOutline),
  getSection("names", t("alternate-names"), mdiTagMultipleOutline),
  getSection("tenants", t("tenants"), mdiDomain),
  getSection("roles", t("roles"), mdiAccountGroupOutline),
  getSection("sign-in-methods", t("sign-in"), mdiLoginVariant),
  ...(allowsPassword.value && !isViewing.value ? [getSection("password", t("password"), mdiKey)] : []),
]);
</script>
