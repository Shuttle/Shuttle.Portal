<template>
  <v-alert
    v-if="error"
    type="error"
    variant="tonal"
    class="mb-4"
    :text="error"
  />

  <s-form v-if="!recoveryKey" :submit="prepare">
    <shuttle-password-field
      v-if="mode === 'change'"
      v-model="credential"
      :label="t('current-master-password')"
      autocomplete="off"
      class="mb-2"
    />
    <s-text-field
      v-if="mode === 'recover'"
      v-model="credential"
      :label="t('recovery-key')"
      class="mb-2"
      spellcheck="false"
    />
    <v-alert
      type="info"
      variant="tonal"
      class="mb-4"
      :text="t('master-password-hint')"
    />
    <shuttle-password-field
      v-model="masterPassword"
      :label="t('new-master-password')"
      :hint="t('master-password-minimum-length', { count: minimumLength })"
      persistent-hint
      autocomplete="new-password"
      class="mb-2"
    />
    <shuttle-password-field
      v-model="confirmation"
      :label="t('confirm-new-master-password')"
      autocomplete="new-password"
      class="mb-2"
      :error-messages="
        confirmation && confirmation !== masterPassword
          ? t('passwords-do-not-match')
          : ''
      "
    />
    <s-strip reverse>
      <v-btn
        type="submit"
        variant="tonal"
        :loading="busy"
        :disabled="!canPrepare"
        >{{ t("continue") }}</v-btn
      >
      <slot name="actions"></slot>
    </s-strip>
  </s-form>

  <s-form v-else :submit="commit">
    <p class="mb-4">{{ t("recovery-key-hint") }}</p>
    <v-sheet
      border
      rounded
      class="p-4 mb-4 text-center font-semibold"
      data-testid="recovery-key"
      >{{ recoveryKey }}</v-sheet
    >
    <v-alert
      v-if="mode !== 'setup'"
      type="warning"
      variant="tonal"
      class="mb-4"
      :text="t('recovery-key-replaced')"
    />
    <s-text-field
      v-model="typedGroup"
      :label="t('recovery-key-confirm')"
      class="mb-2"
    />
    <s-strip reverse>
      <v-btn
        type="submit"
        variant="tonal"
        :loading="busy"
        :disabled="typedGroup.trim().toUpperCase() !== recoveryKey.slice(-4)"
        >{{ t("recovery-key-saved") }}</v-btn
      >
    </s-strip>
  </s-form>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import ShuttlePasswordField from "@/components/ShuttlePasswordField.vue";
import { useAction } from "@/composables/useAction";
import { HARD_MINIMUM_PASSWORD_LENGTH } from "@/deadbolt/core/vault";
import { useDeadboltStore } from "@/stores/deadbolt";

const { mode } = defineProps<{ mode: "setup" | "recover" | "change" }>();
const emit = defineEmits<{ completed: [] }>();

const { t } = useI18n({ useScope: "global" });
const deadboltStore = useDeadboltStore();
const { busy, error, run } = useAction();

const credential = ref("");
const masterPassword = ref("");
const confirmation = ref("");
const recoveryKey = ref("");
const typedGroup = ref("");
const minimumLength = ref(HARD_MINIMUM_PASSWORD_LENGTH);

onMounted(() =>
  run(async () => {
    minimumLength.value = await deadboltStore.getMinimumPasswordLength();
  }),
);

const canPrepare = computed(
  () =>
    masterPassword.value.length >= minimumLength.value &&
    masterPassword.value === confirmation.value &&
    (mode === "setup" || !!credential.value),
);

const prepare = () =>
  run(async () => {
    recoveryKey.value = await deadboltStore.prepareKeys(
      masterPassword.value,
      mode === "setup"
        ? undefined
        : {
            type: mode === "recover" ? "RecoveryKey" : "MasterPassword",
            value: credential.value,
          },
    );

    credential.value = "";
    masterPassword.value = "";
    confirmation.value = "";
  });

// Nothing has been stored up to here, so leaving earlier keeps the existing master password and recovery key.
const commit = () =>
  run(async () => {
    await deadboltStore.commitKeys();

    emit("completed");
  });
</script>
