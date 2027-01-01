<template>
  <div>
    <div class="text-body-2 text-medium-emphasis mb-4">
      {{ t("authenticator-description") }}
    </div>
    <template v-if="recoveryCodes.length">
      <div class="text-subtitle-2 mb-2">{{ t("recovery-codes") }}</div>
      <div class="text-body-2 text-medium-emphasis mb-2">
        {{ t("recovery-codes-description") }}
      </div>
      <s-container show-border>
        <div class="grid grid-cols-2 gap-x-4 gap-y-1 font-mono">
          <span v-for="code in recoveryCodes" :key="code">{{ code }}</span>
        </div>
      </s-container>
      <div class="flex justify-end gap-2 mt-4">
        <v-btn variant="text" :prepend-icon="`svg:${mdiContentCopy}`" @click="copyRecoveryCodes">{{
          t("copy-to-clipboard") }}</v-btn>
        <v-btn color="primary" @click="recoveryCodes = []">{{ t("close") }}</v-btn>
      </div>
    </template>
    <template v-else-if="setup">
      <div class="text-body-2 mb-2">{{ t("authenticator-setup") }}</div>
      <div class="flex justify-center my-4">
        <div class="w-56 bg-white p-2 rounded-lg [&_svg]:w-full [&_svg]:h-auto" v-html="setup.qrCodeSvg"></div>
      </div>
      <div class="text-body-2 text-medium-emphasis">{{ t("authenticator-secret") }}</div>
      <div class="font-mono break-all mb-4">{{ setup.secret }}</div>
      <s-text-field v-model="code" :label="t('authenticator-code')" inputmode="numeric" autocomplete="one-time-code"
        class="mb-2" @keyup.enter="register"></s-text-field>
      <div class="flex justify-end gap-2">
        <v-btn variant="text" :disabled="busy" @click="setup = undefined">{{ t("cancel") }}</v-btn>
        <v-btn color="primary" :disabled="busy || !code" :loading="busy" @click="register">{{ t("verify") }}</v-btn>
      </div>
    </template>
    <template v-else-if="authenticator?.registeredAt">
      <div class="text-body-2 mb-4">
        {{
          t("authenticator-registered-at", {
            registeredAt: useDateFormatter(authenticator.registeredAt).dateTime(),
            count: authenticator.recoveryCodesRemaining,
          })
        }}
      </div>
      <s-text-field v-model="code" :label="t('authenticator-code')" :hint="t('authenticator-code-hint')"
        persistent-hint autocomplete="one-time-code" class="mb-4"></s-text-field>
      <div class="flex justify-end gap-2">
        <v-btn variant="text" :disabled="busy || !code" @click="newRecoveryCodes">{{ t("new-recovery-codes") }}</v-btn>
        <v-btn color="error" :disabled="busy || !code" :loading="busy" @click="remove">{{ t("remove-authenticator")
          }}</v-btn>
      </div>
    </template>
    <template v-else-if="authenticator && authenticator.available === false">
      <div class="text-body-2">{{ t("authenticator-unavailable") }}</div>
    </template>
    <template v-else-if="authenticator">
      <div class="text-body-2 mb-4">{{ t("authenticator-not-registered") }}</div>
      <div class="flex justify-end">
        <v-btn color="primary" :disabled="busy" :loading="busy" @click="begin">{{ t("set-up-authenticator") }}</v-btn>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { mdiContentCopy } from "@mdi/js";
import { accessApi } from "@/api";
import { useSnackbarStore } from "@/stores/snackbar";
import { useDateFormatter } from "@/composables/useDateFormatter";
import type { Authenticator, AuthenticatorSetup, RecoveryCodes } from "@/portal";

const { t } = useI18n({ useScope: "global" });
const snackbarStore = useSnackbarStore();

const authenticator = ref<Authenticator>();
const setup = ref<AuthenticatorSetup>();
const recoveryCodes = ref<string[]>([]);
const code = ref("");
const busy = ref(false);

const refresh = async () => {
  try {
    const response = await accessApi.get<Authenticator>("v1/identities/self/authenticator");

    authenticator.value = response.data;
  } catch {
    // the failure has already been reported by the api interceptor
  }
};

const run = async (action: () => Promise<void>) => {
  busy.value = true;

  try {
    await action();
  } catch (error: any) {
    // any other failure has already been reported by the api interceptor
    if (error.response?.status === 400) {
      code.value = "";

      snackbarStore.add({
        message: t("exceptions.invalid-authenticator-code"),
        type: "error",
      });
    }
  } finally {
    busy.value = false;
  }
};

const begin = () =>
  run(async () => {
    const response = await accessApi.post<AuthenticatorSetup>("v1/identities/self/authenticator/setup");

    setup.value = response.data;
    code.value = "";
  });

const register = () =>
  run(async () => {
    const response = await accessApi.post<RecoveryCodes>("v1/identities/self/authenticator", {
      setupToken: setup.value?.setupToken,
      code: code.value,
    });

    setup.value = undefined;
    code.value = "";
    recoveryCodes.value = response.data.codes;

    snackbarStore.add({ message: t("_messages.authenticator-registered"), type: "success" });

    await refresh();
  });

const newRecoveryCodes = () =>
  run(async () => {
    const response = await accessApi.post<RecoveryCodes>("v1/identities/self/authenticator/recovery-codes", {
      code: code.value,
    });

    code.value = "";
    recoveryCodes.value = response.data.codes;

    snackbarStore.add({ message: t("_messages.recovery-codes-registered"), type: "success" });

    await refresh();
  });

const remove = () =>
  run(async () => {
    await accessApi.delete("v1/identities/self/authenticator", {
      data: { code: code.value },
    });

    code.value = "";

    snackbarStore.add({ message: t("_messages.authenticator-removed"), type: "success" });

    await refresh();
  });

const copyRecoveryCodes = () => {
  navigator.clipboard.writeText(recoveryCodes.value.join("\n"));
};

onMounted(refresh);
</script>
