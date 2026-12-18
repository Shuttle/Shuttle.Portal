<template>
  <s-form :submit="submit">
    <s-title :title="$t('client')" close-drawer type="borderless" />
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
      <s-text-field
        v-model="state.clientId"
        :label="$t('client-id')"
        class="mb-2"
        :error-messages="validation.message('clientId')"
      ></s-text-field>
      <s-text-field
        v-model="state.displayName"
        :label="$t('display-name')"
        class="mb-2"
        :error-messages="validation.message('displayName')"
      ></s-text-field>
      <v-select v-model="state.clientType" :items="clientTypes" :label="$t('client-type')" class="mb-2"></v-select>
      <v-select v-model="state.applicationType" :items="applicationTypes" :label="$t('application-type')" class="mb-2"></v-select>
      <v-select v-model="state.consentType" :items="consentTypes" :label="$t('consent-type')" class="mb-2"></v-select>
      <client-configuration-fields v-model="configuration" :client-type="state.clientType" />
      <template v-if="state.clientType === 2">
        <v-checkbox v-model="state.generateSecret" :label="$t('generate-secret')" density="compact" hide-details></v-checkbox>
        <s-date-input
          v-if="state.generateSecret"
          v-model="secretExpiresAt"
          :label="$t('secret-expires-at')"
          class="mb-2"
        />
      </template>
      <s-strip reverse>
        <s-btn-alert type="submit" :disabled="busy" :validation="validation">{{ $t("save") }}</s-btn-alert>
      </s-strip>
    </template>
  </s-form>
</template>

<script setup lang="ts">
import { computed, reactive, ref, type Ref } from "vue";
import { useI18n } from "vue-i18n";
import { helpers, required } from "@vuelidate/validators";
import { mdiContentCopy } from "@mdi/js";
import { useValidation } from "@/composables/useValidation";
import { accessApi } from "@/api";
import { useDrawerStore } from "@/stores/drawer";
import { useSnackbarStore } from "@/stores/snackbar";
import ClientConfigurationFields from "@/components/ClientConfigurationFields.vue";
import type { ClientConfiguration, RegisterClient } from "@/portal";

const { t } = useI18n({ useScope: "global" });
const drawerStore = useDrawerStore();

const busy: Ref<boolean> = ref(false);
const secret = ref("");
const secretExpiresAt: Ref<Date | null> = ref(null);

const enumItems = (name: string, values: number[]) =>
  values.map((value) => ({ value, title: t(`enums.${name}.${value}`) }));

const clientTypes = enumItems("client-type", [1, 2]);
const applicationTypes = enumItems("client-application-type", [1, 2]);
const consentTypes = enumItems("client-consent-type", [1, 2]);

const state = reactive({
  clientId: "",
  displayName: "",
  clientType: 1,
  applicationType: 1,
  consentType: 1,
  generateSecret: true,
});

const configuration = ref<ClientConfiguration>({
  displayName: "",
  identityId: null,
  grantTypes: ["authorization_code", "refresh_token"],
  scopes: ["openid", "profile", "offline_access"],
  jsonWebKeySet: "",
});

const rules = computed(() => {
  return {
    clientId: {
      required,
      format: helpers.withMessage(t("client-id"), helpers.regex(/^[A-Za-z0-9._~-]{1,100}$/)),
    },
    displayName: {
      required,
    },
  };
});

const validation = useValidation(rules, state);

const copy = async () => {
  await navigator.clipboard.writeText(secret.value);

  useSnackbarStore().add({ message: t("copied") });
};

const submit = async () => {
  const errors = await validation.errors();

  if (errors.length) {
    return;
  }

  busy.value = true;

  const confidential = state.clientType === 2;

  const message: RegisterClient = {
    ...configuration.value,
    displayName: state.displayName,
    clientId: state.clientId,
    clientType: state.clientType,
    applicationType: state.applicationType,
    consentType: state.consentType,
    generateSecret: confidential && state.generateSecret,
    secretExpiresAt: confidential && state.generateSecret && secretExpiresAt.value ? secretExpiresAt.value.toISOString() : null,
  };

  try {
    const response = await accessApi.post("v1/clients", message);

    useSnackbarStore().requestSent();

    if (response.data?.secret) {
      secret.value = response.data.secret;
      return;
    }

    drawerStore.close();
  } finally {
    busy.value = false;
  }
};
</script>
