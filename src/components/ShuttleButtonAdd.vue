<template>
  <v-btn-primary
    v-if="shouldShow() && props.label"
    :prepend-icon="mdiPlus"
    variant="flat"
    @click.stop="emit('click', $event)"
  >
    {{ props.label }}
  </v-btn-primary>
  <v-btn-primary
    v-else-if="shouldShow()"
    v-bind="props"
    :icon="mdiPlus"
    v-tooltip="t('add')"
    size="x-small"
    @click.stop="emit('click', $event)"
  >
  </v-btn-primary>
</template>

<script setup lang="ts">
import { useSessionStore } from "@/stores/session";
import { mdiPlus } from "@mdi/js";
import { useI18n } from "vue-i18n";

const { t } = useI18n({ useScope: "global" });
const sessionStore = useSessionStore();

const props = defineProps<{
  permission?: string;
  // Shows a button with text, rather than only an icon.
  label?: string;
}>();

const emit = defineEmits<{
  (e: "click", event: MouseEvent): void;
}>();

const shouldShow = () => {
  return !props.permission || sessionStore.hasPermission(props.permission);
};
</script>
