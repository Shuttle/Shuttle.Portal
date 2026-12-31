<template>
  <v-card flat border :title="t('general')">
    <v-card-text>
      <s-form :submit="submit" section>
        <!-- these are only determined when the client is registered -->
        <DetailList :items="details" class="mb-6" />
        <s-text-field v-model="state.displayName" :label="t('display-name')" class="mb-2"
          :error-messages="validation.message('displayName')" />
        <ClientConfigurationFields :model-value="state" :client-type="client.clientType"
          :initial-identity-name="client.identityName" />
        <s-strip reverse>
          <s-btn-alert type="submit" :disabled="busy || isSame(client)" :validation="validation">{{ t("save") }}
          </s-btn-alert>
        </s-strip>
      </s-form>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed, reactive } from "vue";
import { useI18n } from "vue-i18n";
import { required } from "@vuelidate/validators";
import ClientConfigurationFields from "@/components/ClientConfigurationFields.vue";
import DetailList from "@/components/DetailList.vue";
import { useRecordForm } from "@/composables/useRecordForm";
import { useRecord } from "@/composables/useRecordManagement";
import { useValidation } from "@/composables/useValidation";
import type { Client, ClientConfiguration } from "@/portal";

const { t } = useI18n({ useScope: "global" });
const { record: client } = useRecord<Client>();

const details = computed(() => [
  { title: t("client-id"), value: client.value.clientId },
  { title: t("client-type"), value: t(`enums.client-type.${client.value.clientType}`) },
  { title: t("application-type"), value: t(`enums.client-application-type.${client.value.applicationType}`) },
  { title: t("consent-type"), value: t(`enums.client-consent-type.${client.value.consentType}`) },
]);

// copied, since the loaded client would otherwise be changed while editing
const getValues = (item: ClientConfiguration): ClientConfiguration => ({
  displayName: item.displayName,
  identityId: item.identityId ?? null,
  grantTypes: [...item.grantTypes],
  scopes: [...item.scopes],
  jsonWebKeySet: item.jsonWebKeySet ?? "",
});

const state = reactive(getValues(client.value));

const rules = computed(() => ({
  displayName: { required },
}));

const validation = useValidation(rules, state);

// the API trims the values, and does not keep the order of the lists
const normalize = (item: ClientConfiguration) =>
  JSON.stringify([
    item.displayName.trim(),
    item.identityId ?? null,
    [...new Set(item.grantTypes)].sort(),
    [...new Set(item.scopes.map((scope) => scope.trim()))].sort(),
    (item.jsonWebKeySet ?? "").trim(),
  ]);

const isSame = (item: Client) => normalize(getValues(item)) === normalize(state);

const { busy, submit } = useRecordForm<Client>({
  name: "client",
  state,
  validation,
  getChange: () => ({
    requests: isSame(client.value) ? [] : [{ method: "put", path: "/configuration", data: getValues(state) }],
    isApplied: isSame,
  }),
  saved: () => Object.assign(state, getValues(client.value)),
});
</script>
