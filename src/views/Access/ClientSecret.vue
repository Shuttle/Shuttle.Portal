<template>
  <v-card flat border :title="t('secret')">
    <v-card-text>
      <v-alert v-if="client.clientType !== 2" type="info" density="compact" variant="tonal">
        {{ t("_messages.client-secret-not-allowed") }}
      </v-alert>
      <s-form v-else-if="secret" section>
        <v-alert type="warning" variant="tonal" class="mb-4">{{ t("secret-shown-once") }}</v-alert>
        <s-text-field :model-value="secret" :label="t('secret')" class="mb-2" readonly>
          <template v-slot:append-inner>
            <v-btn :icon="mdiContentCopy" size="x-small" flat v-tooltip="t('copy-to-clipboard')" @click="copy" />
          </template>
        </s-text-field>
        <s-strip reverse>
          <v-btn @click="secret = ''">{{ t("ok") }}</v-btn>
        </s-strip>
      </s-form>
      <s-form v-else :submit="submit" section>
        <v-alert type="info" variant="tonal" class="mb-4">{{ t("_confirmation.new-secret") }}</v-alert>
        <s-date-input v-model="expiresAt" :label="t('secret-expires-at')" class="mb-4" />
        <s-strip reverse>
          <s-btn-alert type="submit" :disabled="busy" :loading="busy">{{ t("new-secret") }}</s-btn-alert>
        </s-strip>
      </s-form>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { isAxiosError } from "axios";
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import { mdiContentCopy } from "@mdi/js";
import { accessApi } from "@/api";
import { useRecord } from "@/composables/useRecordManagement";
import type { Client } from "@/portal";
import { useSnackbarStore } from "@/stores/snackbar";

const { t } = useI18n({ useScope: "global" });
const snackbarStore = useSnackbarStore();
const { record: client, refresh } = useRecord<Client>();

const busy = ref(false);
const secret = ref("");
const expiresAt = ref<Date | null>(null);

const copy = async () => {
  await navigator.clipboard.writeText(secret.value);

  snackbarStore.add({ message: t("copied") });
};

// the response has the secret, which cannot be retrieved again
const submit = async () => {
  if (busy.value) {
    return;
  }

  busy.value = true;

  try {
    const response = await accessApi.post(`v1/clients/${client.value.id}/secret`, {
      expiresAt: expiresAt.value ? expiresAt.value.toISOString() : null,
    });

    // the api interceptor returns, rather than throws, the error of a session that has expired
    if (isAxiosError(response)) {
      return;
    }

    secret.value = response.data.secret;
    expiresAt.value = null;

    await refresh();
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    busy.value = false;
  }
};
</script>
