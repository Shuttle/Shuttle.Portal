<template>
  <div v-if="canManage" class="flex items-center gap-2 py-2">
    <s-text-field
      v-model="uri"
      :label="$t('uri')"
      density="compact"
      variant="solo-filled"
      flat
      hide-details
      clearable
      class="grow"
      @keydown.enter.prevent="add"
    ></s-text-field>
    <v-btn :disabled="busy || !uri?.trim()" @click="add">{{ $t("add") }}</v-btn>
  </div>
  <s-data-table :items="items" :headers="headers" :loading="busy" hide-default-header>
    <template v-slot:no-data>
      <div class="p-4 text-center">{{ $t("table-empty") }}</div>
    </template>
    <template v-slot:item.action="{ item }">
      <s-strip v-if="canManage">
        <template v-if="editing?.uri === item.uri">
          <v-btn :icon="mdiCheck" size="x-small" v-tooltip="$t('save')" :disabled="busy || !editing?.value?.trim()" @click.stop="save" />
          <v-btn :icon="mdiClose" size="x-small" v-tooltip="$t('cancel')" :disabled="busy" @click.stop="editing = null" />
        </template>
        <template v-else>
          <s-btn-edit :disabled="busy" @click="edit(item.uri)" />
          <v-btn :icon="mdiDelete" size="x-small" v-tooltip="$t('remove')" :disabled="busy" @click.stop="remove(item.uri)" />
        </template>
      </s-strip>
    </template>
    <template v-slot:item.uri="{ item }">
      <s-text-field
        v-if="editing && editing.uri === item.uri"
        v-model="editing.value"
        density="compact"
        variant="solo-filled"
        flat
        hide-details
        autofocus
        @keydown.enter.prevent="save"
        @keydown.esc.prevent="editing = null"
      ></s-text-field>
      <span v-else>{{ item.uri }}</span>
    </template>
  </s-data-table>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { mdiCheck, mdiClose, mdiDelete } from "@mdi/js";
import { accessApi } from "@/api";
import Permissions from "@/permissions";
import { useConfirmationStore } from "@/stores/confirmation";
import { useSessionStore } from "@/stores/session";
import { useSnackbarStore } from "@/stores/snackbar";

const props = defineProps<{
  clientId: string;
  type: "redirect-uris" | "post-logout-redirect-uris";
}>();

const uris = defineModel<string[]>({ required: true });

const { t } = useI18n({ useScope: "global" });
const sessionStore = useSessionStore();
const confirmationStore = useConfirmationStore();

const busy = ref(false);
const uri = ref("");
const editing = ref<{ uri: string; value: string } | null>(null);

const canManage = computed(() => sessionStore.hasPermission(Permissions.Clients.Manage));

const items = computed(() => [...uris.value].sort().map((value) => ({ uri: value })));

// the header row is hidden, so the action column's width is set on its cells
const headers = [
  { value: "action", cellProps: { class: "w-px whitespace-nowrap p-2" } },
  { title: t("uri"), value: "uri", cellProps: { class: "p-2" } },
];

const edit = (value: string) => {
  editing.value = { uri: value, value };
};

const save = async () => {
  if (!editing.value || busy.value) {
    return;
  }

  const original = editing.value.uri;
  const value = editing.value.value?.trim();

  if (!value) {
    return;
  }

  if (value === original) {
    editing.value = null;
    return;
  }

  busy.value = true;

  try {
    // the new URI is added before the original is removed, so a rejected URI leaves the original in place
    await accessApi.post(`v1/clients/${props.clientId}/${props.type}`, { uri: value });
    await accessApi.delete(`v1/clients/${props.clientId}/${props.type}`, { params: { uri: original } });

    uris.value = [...uris.value.filter((item) => item !== original), value];
    editing.value = null;

    useSnackbarStore().requestSent();
  } catch {
    // the error is shown by the api interceptor
  } finally {
    busy.value = false;
  }
};

const add = async () => {
  const value = uri.value?.trim();

  if (!value || busy.value) {
    return;
  }

  busy.value = true;

  try {
    await accessApi.post(`v1/clients/${props.clientId}/${props.type}`, { uri: value });

    // the change is processed asynchronously, so the list reflects the request rather than waiting for the projection
    uris.value = [...uris.value, value];
    uri.value = "";

    useSnackbarStore().requestSent();
  } catch {
    // the error is shown by the api interceptor
  } finally {
    busy.value = false;
  }
};

const remove = async (value: string) => {
  if (!(await confirmationStore.show({ messageKey: "_confirmation.remove" })).confirmed) {
    return;
  }

  busy.value = true;

  try {
    await accessApi.delete(`v1/clients/${props.clientId}/${props.type}`, { params: { uri: value } });

    uris.value = uris.value.filter((item) => item !== value);

    useSnackbarStore().requestSent();
  } catch {
    // the error is shown by the api interceptor
  } finally {
    busy.value = false;
  }
};
</script>
