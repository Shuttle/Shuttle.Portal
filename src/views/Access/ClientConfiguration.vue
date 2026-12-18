<template>
  <s-form :submit="submit">
    <s-title :title="`${$t('client')}: ${clientId}`" close-drawer type="borderless" />
    <s-text-field
      v-model="configuration.displayName"
      :label="$t('display-name')"
      class="mb-2"
    ></s-text-field>
    <client-configuration-fields
      v-if="loaded"
      v-model="configuration"
      :client-type="clientType"
      :initial-identity-name="identityName"
    />
    <s-strip reverse>
      <v-btn type="submit" :disabled="busy || !loaded || !configuration.displayName.trim()">{{ $t("save") }}</v-btn>
    </s-strip>
  </s-form>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { accessApi } from "@/api";
import { useDrawerStore } from "@/stores/drawer";
import { useSnackbarStore } from "@/stores/snackbar";
import ClientConfigurationFields from "@/components/ClientConfigurationFields.vue";
import type { Client, ClientConfiguration } from "@/portal";

const drawerStore = useDrawerStore();

const props = defineProps({
  id: String,
});

const busy = ref(false);
const loaded = ref(false);
const clientId = ref("");
const clientType = ref(1);
const identityName = ref("");

const configuration = ref<ClientConfiguration>({
  displayName: "",
  identityId: null,
  grantTypes: [],
  scopes: [],
  jsonWebKeySet: "",
});

const submit = async () => {
  busy.value = true;

  try {
    await accessApi.put(`v1/clients/${props.id}/configuration`, configuration.value);

    useSnackbarStore().requestSent();

    drawerStore.close();
  } finally {
    busy.value = false;
  }
};

onMounted(async () => {
  const response = await accessApi.get(`v1/clients/${props.id}`);
  const client: Client = response.data;

  clientId.value = client.clientId;
  clientType.value = client.clientType;
  identityName.value = client.identityName;

  configuration.value = {
    displayName: client.displayName,
    identityId: client.identityId ?? null,
    grantTypes: [...client.grantTypes],
    scopes: [...client.scopes],
    jsonWebKeySet: client.jsonWebKeySet ?? "",
  };

  loaded.value = true;
});
</script>
