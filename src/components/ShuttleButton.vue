<template>
  <v-btn
    v-if="shouldShow()"
    @click.stop="emit('click', $event)"
    variant="tonal"
  >
    <slot></slot>
  </v-btn>
</template>

<script setup lang="ts">
import type { RequiredPermissions } from "@/portal";
import { useSessionStore } from "@/stores/session";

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
