<template>
  <!-- the thumb of the switch extends to the left of it -->
  <div class="flex flex-row items-center h-6 pl-1.5">
    <v-switch :model-value="props.active" :loading="busy" :disabled="busy || !isChangeable" color="primary"
      density="compact" hide-details class="status-switch grow-0 shrink-0" :aria-label="t('active')"
      v-tooltip="t(props.active ? 'active' : 'inactive')" @click.stop
      @update:model-value="change(!!$event)"></v-switch>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useConfirmationStore } from "@/stores/confirmation";
import { useSessionStore } from "@/stores/session";

// Activates or deactivates a record in a list; it is on when the record is active.
const props = defineProps<{
  active: boolean;
  // sends the request, and then updates the record
  save: (active: boolean) => Promise<unknown>;
  permission?: string;
  // asked before the record is deactivated, when that has consequences
  confirmation?: string;
  disabled?: boolean;
}>();

const confirmationStore = useConfirmationStore();
const sessionStore = useSessionStore();
const { t } = useI18n({ useScope: "global" });

const busy = ref(false);

const isChangeable = computed(
  () => !props.disabled && (!props.permission || sessionStore.hasPermission(props.permission)),
);

const change = async (active: boolean) => {
  if (busy.value) {
    return;
  }

  busy.value = true;

  try {
    if (
      !active &&
      props.confirmation &&
      !(await confirmationStore.show({ messageText: props.confirmation })).confirmed
    ) {
      return;
    }

    await props.save(active);
  } catch {
    // the failure has already been reported by the api interceptor; the switch keeps the current status
  } finally {
    busy.value = false;
  }
};
</script>

<style scoped>
/* as high as a line of text, since it would otherwise extend beyond a row of a table, which then gets a scrollbar */
.status-switch :deep(.v-selection-control) {
  min-height: 24px;
}
</style>
