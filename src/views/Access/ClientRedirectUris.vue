<template>
  <v-card flat border :title="t(props.type)">
    <v-card-text>
      <s-form v-if="isChangeable" :submit="add" section>
        <div class="flex flex-row items-start gap-2 mb-2">
          <s-text-field v-model="state.uri" :label="t('uri')" class="grow" density="compact" />
          <s-btn-alert type="submit" color="primary" :disabled="busy || !state.uri?.trim()">{{ t("add") }}</s-btn-alert>
        </div>
      </s-form>
      <s-data-table :items="items" :headers="headers" :items-per-page="-1" hide-default-footer density="compact"
        class="border border-neutral-300 dark:border-neutral-700 rounded">
        <template #no-data>{{ t("table-empty") }}</template>
        <template v-slot:item.action="{ item }">
          <s-strip>
            <template v-if="editing?.uri === item.uri">
              <v-btn :icon="mdiCheck" size="x-small" v-tooltip="t('save')" :disabled="busy || !editing?.value?.trim()"
                @click.stop="save" />
              <v-btn :icon="mdiClose" size="x-small" v-tooltip="t('cancel')" :disabled="busy"
                @click.stop="editing = null" />
            </template>
            <template v-else>
              <s-btn-edit :disabled="busy" @click="edit(item.uri)" />
              <v-btn :icon="mdiDelete" size="x-small" v-tooltip="t('remove')" :disabled="busy"
                @click.stop="remove(item.uri)" />
            </template>
          </s-strip>
        </template>
        <template v-slot:item.uri="{ item }">
          <s-text-field v-if="editing && editing.uri === item.uri" v-model="editing.value" :aria-label="t('uri')"
            density="compact" variant="solo-filled" flat hide-details autofocus @keydown.enter.prevent="save"
            @keydown.esc.prevent="editing = null" />
          <span v-else class="wrap-anywhere">{{ item.uri }}</span>
        </template>
      </s-data-table>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import { mdiCheck, mdiClose, mdiDelete } from "@mdi/js";
import { useRecord } from "@/composables/useRecordManagement";
import type { Client } from "@/portal";
import { useConfirmationStore } from "@/stores/confirmation";

const props = defineProps<{
  type: "redirect-uris" | "post-logout-redirect-uris";
}>();

const { t } = useI18n({ useScope: "global" });
const confirmationStore = useConfirmationStore();
const { record: client, busy, isChangeable, change, refresh } = useRecord<Client>();

const state = reactive({ uri: "" });
const editing = ref<{ uri: string; value: string } | null>(null);

const getUris = (item: Client) =>
  props.type === "redirect-uris" ? item.redirectUris : item.postLogoutRedirectUris;

const items = computed(() => [...getUris(client.value)].sort().map((uri) => ({ uri })));

const headers = [
  ...(isChangeable.value ? [{ value: "action", headerProps: { class: "w-1" } }] : []),
  { title: t("uri"), value: "uri" },
];

const path = `/${props.type}`;

const add = async () => {
  const uri = state.uri?.trim();

  if (!uri || busy.value) {
    return;
  }

  const result = await change({
    requests: [{ method: "post", path, data: { uri } }],
    isApplied: (item) => getUris(item).includes(uri),
  });

  if (result !== "failed") {
    state.uri = "";
  }
};

const edit = (uri: string) => {
  editing.value = { uri, value: uri };
};

const save = async () => {
  const original = editing.value?.uri;
  const uri = editing.value?.value?.trim();

  if (!original || !uri || busy.value) {
    return;
  }

  if (uri === original) {
    editing.value = null;
    return;
  }

  const result = await change({
    // the new URI is added before the original is removed, so a rejected URI leaves the original in place
    requests: [
      { method: "post", path, data: { uri } },
      { method: "delete", path, params: { uri: original } },
    ],
    isApplied: (item) => getUris(item).includes(uri) && !getUris(item).includes(original),
  });

  if (result === "failed") {
    // the new URI may have been added without the original having been removed
    await refresh();
  } else {
    editing.value = null;
  }
};

const remove = async (uri: string) => {
  if (!(await confirmationStore.show({ messageKey: "_confirmation.remove" })).confirmed) {
    return;
  }

  await change({
    requests: [{ method: "delete", path, params: { uri } }],
    isApplied: (item) => !getUris(item).includes(uri),
  });
};
</script>
