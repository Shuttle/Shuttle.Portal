<template>
  <v-alert
    v-if="error"
    type="error"
    variant="tonal"
    class="mb-4"
    :text="error"
  />
  <s-form :submit="unlock">
    <shuttle-password-field
      v-model="masterPassword"
      :label="t('master-password')"
      autocomplete="off"
      class="mb-2"
      autofocus
    />
    <s-strip reverse>
      <v-btn
        type="submit"
        variant="tonal"
        :loading="busy"
        :disabled="!masterPassword"
        >{{ t("unlock") }}</v-btn
      >
      <v-btn variant="text" @click="emit('forgotten')">{{
        t("forgot-master-password")
      }}</v-btn>
    </s-strip>
  </s-form>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import ShuttlePasswordField from "@/components/ShuttlePasswordField.vue";
import { useAction } from "@/composables/useAction";
import { useDeadboltStore } from "@/stores/deadbolt";

const emit = defineEmits<{ forgotten: [] }>();

const { t } = useI18n({ useScope: "global" });
const deadboltStore = useDeadboltStore();
const { busy, error, run } = useAction();

const masterPassword = ref("");

const unlock = () => run(() => deadboltStore.unlock(masterPassword.value));
</script>
