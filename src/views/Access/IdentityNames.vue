<template>
  <v-card flat border :title="t('alternate-names')">
    <v-card-text>
      <s-form v-if="isChangeable" :submit="add" section>
        <div class="flex flex-row items-start gap-2 mb-2">
          <s-text-field v-model="state.name" :label="t('new-alternate-name')" class="grow" density="compact"
            :loading="isChecking" :error-messages="errorMessage" />
          <s-btn-alert type="submit" color="primary" :disabled="!canAdd">{{ t("add") }}</s-btn-alert>
        </div>
      </s-form>
      <s-data-table :items="names" :headers="headers" :items-per-page="-1" hide-default-footer density="compact"
        class="border border-neutral-300 dark:border-neutral-700 rounded">
        <template v-slot:item.name="{ item }">
          <div class="flex flex-row items-center gap-2">
            {{ item.name }}
            <v-chip v-if="item.primary" size="small" color="primary" variant="tonal">{{ t("primary") }}</v-chip>
          </div>
        </template>
        <template v-slot:item.action="{ item }">
          <s-strip v-if="!item.primary">
            <v-btn :icon="mdiSwapHorizontal" size="x-small" :disabled="busy" v-tooltip="t('swap-with-primary-name')"
              @click.stop="promote(item.name, PromotionMode.Swap)" />
            <v-btn :icon="mdiStarOutline" size="x-small" :disabled="busy" v-tooltip="t('replace-primary-name')"
              @click.stop="promote(item.name, PromotionMode.Replace)" />
            <v-btn :icon="mdiDelete" size="x-small" :disabled="busy" v-tooltip="t('remove')"
              @click.stop="remove(item.name)" />
          </s-strip>
        </template>
      </s-data-table>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useDebounceFn } from "@vueuse/core";
import { mdiDelete, mdiStarOutline, mdiSwapHorizontal } from "@mdi/js";
import { accessApi } from "@/api";
import { useRecord } from "@/composables/useRecordManagement";
import type { Identity } from "@/portal";
import { useConfirmationStore } from "@/stores/confirmation";

enum PromotionMode {
  // the alternate name becomes the primary one, and the current primary name is discarded
  Replace = 1,
  // the alternate name becomes the primary one, and the current primary name becomes an alternate one
  Swap = 2,
}

const { t } = useI18n({ useScope: "global" });
const confirmationStore = useConfirmationStore();
const { record: identity, busy, isChangeable, change } = useRecord<Identity>();

const state = reactive({ name: "" });

const isChecking = ref(false);
const isTaken = ref(false);

const errorMessage = computed(() => (isTaken.value ? t("_messages.name-already-in-use") : undefined));

const canAdd = computed(() => !!state.name?.trim() && !busy.value && !isChecking.value && !isTaken.value);

let latestCheck = 0;

const checkAvailability = async (name: string, check: number) => {
  if (check !== latestCheck) {
    return;
  }

  try {
    const { data } = await accessApi.post<Identity[]>("v1/identities/search", { name });

    if (check === latestCheck) {
      isTaken.value = !!data?.length;
    }
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    if (check === latestCheck) {
      isChecking.value = false;
    }
  }
};

const checkAvailabilityDebounced = useDebounceFn(checkAvailability, 400);

watch(
  () => state.name,
  (name) => {
    const check = ++latestCheck;

    isTaken.value = false;
    isChecking.value = !!name?.trim();

    if (isChecking.value) {
      checkAvailabilityDebounced(name, check);
    }
  },
);

const headers = [
  ...(isChangeable.value ? [{ value: "action", headerProps: { class: "w-1" } }] : []),
  { title: t("name"), value: "name" },
];

const names = computed(() => [
  { name: identity.value.name, primary: true },
  ...(identity.value.alternateNames ?? []).map((name) => ({ name, primary: false })),
]);

const hasAlternateName = (item: Identity, name: string) =>
  !!item.alternateNames?.some((other) => other.toLowerCase() === name.toLowerCase());

const add = async () => {
  if (!canAdd.value) {
    return;
  }

  const name = state.name;

  const result = await change({
    requests: [{ method: "post", path: "/alternate-names", data: { name } }],
    isApplied: (item) => hasAlternateName(item, name),
  });

  if (result !== "failed") {
    state.name = "";
  }
};

const remove = async (name: string) => {
  if (!(await confirmationStore.show({ messageKey: "_confirmation.remove" })).confirmed) {
    return;
  }

  await change({
    requests: [{ method: "delete", path: `/alternate-names/${encodeURIComponent(name)}` }],
    isApplied: (item) => !hasAlternateName(item, name),
  });
};

const promote = async (name: string, mode: PromotionMode) => {
  if (
    !(
      await confirmationStore.show({
        messageKey:
          mode === PromotionMode.Replace
            ? "_confirmation.replace-primary-name"
            : "_confirmation.swap-primary-name",
      })
    ).confirmed
  ) {
    return;
  }

  await change({
    requests: [{ method: "patch", path: "/alternate-names/promotion", data: { name, mode } }],
    isApplied: (item) => item.name.toLowerCase() === name.toLowerCase(),
  });
};
</script>
