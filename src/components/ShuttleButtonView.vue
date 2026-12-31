<template>
  <v-btn
    v-if="shouldShow()"
    :icon="mdiEye"
    v-tooltip="t('view')"
    size="x-small"
    @click.stop="emit('click', $event)"
  >
  </v-btn>
</template>

<script setup lang="ts">
import type { RequiredPermissions } from "@/portal";
import { useSessionStore } from "@/stores/session";
import { mdiEye } from "@mdi/js";
import { useI18n } from "vue-i18n";

const { t } = useI18n({ useScope: "global" });
const sessionStore = useSessionStore();

const props = defineProps<{
  permission?: RequiredPermissions;
}>();

const emit = defineEmits<{
  (e: "click", event: MouseEvent): void;
}>();

const shouldShow = () => {
  return sessionStore.hasPermissions(props.permission);
};
</script>
