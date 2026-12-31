<template>
  <s-form :submit="submit">
    <s-title :title="t('new-client')" close-drawer type="borderless" />
    <template v-if="secret">
      <v-alert type="warning" variant="tonal" class="mb-4">{{ t("secret-shown-once") }}</v-alert>
      <s-text-field :model-value="secret" :label="t('secret')" class="mb-2" readonly>
        <template v-slot:append-inner>
          <v-btn :icon="mdiContentCopy" size="x-small" flat v-tooltip="t('copy-to-clipboard')" @click="copy" />
        </template>
      </s-text-field>
      <s-strip reverse>
        <v-btn @click="open">{{ t("ok") }}</v-btn>
      </s-strip>
    </template>
    <template v-else>
      <s-text-field
        v-model="state.clientId"
        :label="t('client-id')"
        class="mb-2"
        :error-messages="validation.message('clientId')"
      ></s-text-field>
      <s-text-field
        v-model="state.displayName"
        :label="t('display-name')"
        class="mb-2"
        :error-messages="validation.message('displayName')"
      ></s-text-field>
      <v-select v-model="state.clientType" :items="clientTypes" :label="t('client-type')" class="mb-2"></v-select>
      <v-select v-model="state.applicationType" :items="applicationTypes" :label="t('application-type')" class="mb-2"></v-select>
      <v-select v-model="state.consentType" :items="consentTypes" :label="t('consent-type')" class="mb-2"></v-select>
      <client-configuration-fields v-model="state.configuration" :client-type="state.clientType" />
      <template v-if="state.clientType === 2">
        <v-checkbox v-model="state.generateSecret" :label="t('generate-secret')" density="compact" hide-details></v-checkbox>
        <s-date-input
          v-if="state.generateSecret"
          v-model="state.secretExpiresAt"
          :label="t('secret-expires-at')"
          class="mb-2"
        />
      </template>
      <s-strip reverse>
        <s-btn-alert type="submit" :disabled="busy" :loading="busy" :validation="validation">{{ t("save") }}</s-btn-alert>
      </s-strip>
    </template>
  </s-form>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { helpers, required } from "@vuelidate/validators";
import { mdiContentCopy } from "@mdi/js";
import { accessApi } from "@/api";
import ClientConfigurationFields from "@/components/ClientConfigurationFields.vue";
import { useDrawerForm } from "@/composables/useDrawerForm";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import { useValidation } from "@/composables/useValidation";
import { waitUntil } from "@/composables/waitUntil";
import type { Client, ClientConfiguration, RegisterClient } from "@/portal";
import { getSectionRouteName } from "@/router/records";
import { useDrawerStore } from "@/stores/drawer";
import { useSnackbarStore } from "@/stores/snackbar";

// Registers a new client, which is then managed on the pages of `ClientManagement.vue`.
const { t } = useI18n({ useScope: "global" });
const router = useRouter();
const drawerStore = useDrawerStore();
const { getRecordRoute } = useRecordRoutes("client");

// the request is processed later, so the page has to know which client to open
const id = crypto.randomUUID();

const secret = ref("");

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
  secretExpiresAt: null as Date | null,
  configuration: {
    displayName: "",
    identityId: null,
    grantTypes: ["authorization_code", "refresh_token"],
    scopes: ["openid", "profile", "offline_access"],
    jsonWebKeySet: "",
  } as ClientConfiguration,
});

const rules = computed(() => ({
  clientId: {
    required,
    format: helpers.withMessage(t("client-id"), helpers.regex(/^[A-Za-z0-9._~-]{1,100}$/)),
  },
  displayName: { required },
}));

const validation = useValidation(rules, state);

const copy = async () => {
  await navigator.clipboard.writeText(secret.value);

  useSnackbarStore().add({ message: t("copied") });
};

const isRegistered = async () => {
  const { data } = await accessApi.post<Client[]>("v1/clients/search", { ids: [id] });

  return !!data?.length;
};

// an interactive sign-in requires a redirect URI, so these are entered next
const getNextSection = () => {
  // a client may be registered without the permission to manage it
  const to = getRecordRoute(id, false);

  return to && state.configuration.grantTypes.includes("authorization_code")
    ? { name: getSectionRouteName("client", "redirect-uris", false), params: { id } }
    : to;
};

const continueWithClient = async (isCancelled?: () => boolean) => {
  const to = getNextSection();

  if (!to || !(await waitUntil(isRegistered, { isCancelled }))) {
    return false;
  }

  await router.replace(to);

  return true;
};

const register = async () => {
  const { configuration, clientId, displayName, clientType, applicationType, consentType } = state;
  const generateSecret = clientType === 2 && state.generateSecret;

  const message: RegisterClient = {
    ...configuration,
    id,
    displayName,
    clientId,
    clientType,
    applicationType,
    consentType,
    generateSecret,
    secretExpiresAt: generateSecret && state.secretExpiresAt ? state.secretExpiresAt.toISOString() : null,
  };

  const response = await accessApi.post("v1/clients", message);

  secret.value = response.data?.secret ?? "";

  return response;
};

const { busy, submit } = useDrawerForm({
  name: "client",
  state,
  validation,
  register,
  // the secret is only shown once, so it has to be closed before the client is opened
  registered: async (isCancelled) => !!secret.value || (await continueWithClient(isCancelled)),
});

const open = async () => {
  if (!(await continueWithClient())) {
    await drawerStore.close();
  }
};
</script>
