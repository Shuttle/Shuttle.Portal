<template>
  <v-select
    v-model="configuration.grantTypes"
    :items="grantTypes"
    :label="$t('grant-types')"
    class="mb-2"
    multiple
    chips
    :closable-chips="!isReadOnly"
  ></v-select>
  <v-autocomplete
    v-if="configuration.grantTypes.includes('client_credentials')"
    v-model="configuration.identityId"
    v-model:search="identitySearch"
    :items="identities"
    item-title="name"
    item-value="id"
    :label="$t('identity')"
    :loading="identitiesBusy"
    class="mb-2"
    autocomplete="off"
    no-filter
    :clearable="!isReadOnly"
  ></v-autocomplete>
  <v-combobox
    v-model="configuration.scopes"
    :label="$t('scopes')"
    :hint="isReadOnly ? undefined : $t('list-hint')"
    persistent-hint
    class="mb-2"
    multiple
    chips
    :closable-chips="!isReadOnly"
  ></v-combobox>
  <v-textarea
    v-if="clientType === 2"
    v-model="configuration.jsonWebKeySet"
    :label="$t('json-web-key-set')"
    class="mb-2"
    rows="3"
    auto-grow
  ></v-textarea>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useDebounceFn } from "@vueuse/core";
import { accessApi } from "@/api";
import { useReadOnly } from "@/composables/useReadOnly";
import type { ClientConfiguration } from "@/portal";

const props = defineProps<{
  clientType: number;
  initialIdentityName?: string;
}>();

const isReadOnly = useReadOnly();

const configuration = defineModel<ClientConfiguration>({ required: true });

const grantTypes = computed(() =>
  props.clientType === 2
    ? ["authorization_code", "refresh_token", "client_credentials"]
    : ["authorization_code", "refresh_token"],
);

type IdentityItem = { id: string; name: string };

const identitySearch = ref("");
const identities = ref<IdentityItem[]>([]);
const identitiesBusy = ref(false);

const searchIdentities = useDebounceFn(async () => {
  identitiesBusy.value = true;

  try {
    const response = await accessApi.post("v1/identities/search", {
      nameMatch: identitySearch.value ?? "",
    });

    const items: IdentityItem[] = response.data.map((item: any) => ({
      id: item.id,
      name: item.name,
    }));

    // keep the selected identity available while a different name is being searched
    const selected = identities.value.find((item) => item.id === configuration.value.identityId);

    if (selected && !items.some((item) => item.id === selected.id)) {
      items.unshift(selected);
    }

    identities.value = items;
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    identitiesBusy.value = false;
  }
}, 300);

watch(identitySearch, () => {
  // there is nothing to select while the client is only being viewed
  if (!isReadOnly.value) {
    searchIdentities();
  }
});

watch(
  () => props.initialIdentityName,
  (name) => {
    if (name && configuration.value.identityId) {
      identities.value = [{ id: configuration.value.identityId, name }];
    }
  },
  { immediate: true },
);

watch(
  () => props.clientType,
  (clientType) => {
    if (clientType !== 2) {
      configuration.value.grantTypes = configuration.value.grantTypes.filter(
        (item) => item !== "client_credentials",
      );
      configuration.value.jsonWebKeySet = "";
    }
  },
);
</script>
