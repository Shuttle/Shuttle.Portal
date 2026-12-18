<template>
  <s-form :submit="submit">
    <s-title :title="`${$t('new-secret')}: ${clientId}`" close-drawer type="borderless" />
    <template v-if="secret">
      <v-alert type="warning" variant="tonal" class="mb-4">{{ $t("secret-shown-once") }}</v-alert>
      <s-text-field :model-value="secret" :label="$t('secret')" class="mb-2" readonly>
        <template v-slot:append-inner>
          <v-btn :icon="mdiContentCopy" size="x-small" flat v-tooltip="$t('copy-to-clipboard')" @click="copy" />
        </template>
      </s-text-field>
      <s-strip reverse>
        <v-btn @click="drawerStore.close()">{{ $t("ok") }}</v-btn>
      </s-strip>
    </template>
    <template v-else>
      <v-alert type="info" variant="tonal" class="mb-4">{{ $t("_confirmation.new-secret") }}</v-alert>
      <s-date-input v-model="expiresAt" :label="$t('secret-expires-at')" class="mb-2" />
      <s-strip reverse>
        <v-btn type="submit" :disabled="busy">{{ $t("new-secret") }}</v-btn>
      </s-strip>
    </template>
  </s-form>
</template>

<script setup lang="ts">
import { onMounted, ref, type Ref } from "vue";
import { useI18n } from "vue-i18n";
import { mdiContentCopy } from "@mdi/js";
import { accessApi } from "@/api";
import { useDrawerStore } from "@/stores/drawer";
import { useSnackbarStore } from "@/stores/snackbar";

const { t } = useI18n({ useScope: "global" });
const drawerStore = useDrawerStore();

const props = defineProps({
  id: String,
});

const busy = ref(false);
const clientId = ref("");
const secret = ref("");
const expiresAt: Ref<Date | null> = ref(null);

const copy = async () => {
  await navigator.clipboard.writeText(secret.value);

  useSnackbarStore().add({ message: t("copied") });
};

const submit = async () => {
  busy.value = true;

  try {
    const response = await accessApi.post(`v1/clients/${props.id}/secret`, {
      expiresAt: expiresAt.value ? expiresAt.value.toISOString() : null,
    });

    secret.value = response.data.secret;
  } finally {
    busy.value = false;
  }
};

onMounted(async () => {
  clientId.value = (await accessApi.get(`v1/clients/${props.id}`)).data.clientId;
});
</script>
