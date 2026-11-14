<template>
  <v-card flat>
    <v-card-title class="sv-card-title">
      <s-title :title="`${t('names')} - ${name}`" close-drawer type="borderless"></s-title>
      <s-strip>
        <v-btn :icon="mdiRefresh" size="small" @click="refresh"></v-btn>
      </s-strip>
    </v-card-title>
    <v-divider></v-divider>
    <s-form :submit="addAlternateName" class="p-4">
      <div class="flex items-center gap-2">
        <s-text-field v-model="state.newName" :label="$t('new-alternate-name')" class="grow" density="compact"
          hide-details :loading="checkingAvailability"></s-text-field>
        <s-btn-alert type="submit" color="primary" :disabled="!canAdd" :validation="validation">{{ $t("add") }}
        </s-btn-alert>
      </div>
      <div v-if="nameErrorMessage" class="text-error text-caption mt-1">{{ nameErrorMessage }}</div>
    </s-form>
    <v-divider></v-divider>
    <s-data-table :items="items" :headers="headers" :mobile="null" mobile-breakpoint="md" :loading="busy"
      hide-default-footer>
      <template v-slot:item.name="{ item }">
        <div class="flex items-center gap-2">
          {{ item.name }}
          <v-chip v-if="item.primary" size="small" color="primary" variant="tonal">{{ $t("primary") }}</v-chip>
        </div>
      </template>
      <template v-slot:item.action="{ item }">
        <s-strip v-if="!item.primary">
          <v-btn :icon="mdiSwapHorizontal" size="x-small" @click.stop="promote(item, 2)"
            v-tooltip="$t('swap-with-primary-name')"></v-btn>
          <v-btn :icon="mdiStarOutline" size="x-small" @click.stop="promote(item, 1)"
            v-tooltip="$t('replace-primary-name')"></v-btn>
          <v-btn :icon="mdiDelete" size="x-small" @click.stop="remove(item)" v-tooltip="$t('remove')"></v-btn>
        </s-strip>
      </template>
    </s-data-table>
  </v-card>
</template>

<script setup lang="ts">
import { accessApi } from "@/api";
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute } from "vue-router";
import {
  mdiDelete,
  mdiRefresh,
  mdiStarOutline,
  mdiSwapHorizontal,
} from "@mdi/js";
import { required } from "@vuelidate/validators";
import { useValidation } from "@/composables/useValidation";
import { useSnackbarStore } from "@/stores/snackbar";
import { useConfirmationStore } from "@/stores/confirmation";

const { t } = useI18n({ useScope: "global" });
const confirmationStore = useConfirmationStore();

const id: Ref<string | string[]> = ref(useRoute().params.id);
const name: Ref<string> = ref("");
const alternateNames: Ref<string[]> = ref([]);
const busy = ref(false);

const state = reactive({
  newName: "",
});

const rules = computed(() => {
  return {
    newName: {
      required,
    },
  };
});

const validation = useValidation(rules, state);

const checkingAvailability = ref(false);
const nameTaken = ref(false);
let availabilityTimeoutId: ReturnType<typeof setTimeout> | undefined;
let availabilityRequestId = 0;

const nameErrorMessage = computed(() => {
  return nameTaken.value
    ? t("_messages.name-already-in-use")
    : validation.message("newName");
});

const canAdd = computed(() => {
  return (
    !!state.newName.trim() &&
    !busy.value &&
    !checkingAvailability.value &&
    !nameTaken.value
  );
});

const checkAvailability = async (value: string) => {
  const requestId = ++availabilityRequestId;

  if (!value.trim()) {
    checkingAvailability.value = false;
    return;
  }

  checkingAvailability.value = true;

  try {
    const { data } = await accessApi.post(`v1/identities/search`, {
      name: value,
    });

    if (requestId !== availabilityRequestId) {
      return;
    }

    nameTaken.value = !!data?.length;
  } finally {
    if (requestId === availabilityRequestId) {
      checkingAvailability.value = false;
    }
  }
};

watch(
  () => state.newName,
  (value) => {
    nameTaken.value = false;

    if (availabilityTimeoutId) {
      clearTimeout(availabilityTimeoutId);
    }

    availabilityTimeoutId = setTimeout(() => checkAvailability(value), 400);
  },
);

const headers = [
  {
    value: "action",
    headerProps: {
      class: "w-1",
    },
  },
  {
    title: t("name"),
    value: "name",
  },
];

type NameItem = {
  name: string;
  primary: boolean;
};

const items = computed<NameItem[]>(() => {
  const result: NameItem[] = [{ name: name.value, primary: true }];

  alternateNames.value.forEach((item) => {
    result.push({ name: item, primary: false });
  });

  return result;
});

const refresh = async () => {
  busy.value = true;

  try {
    const response = await accessApi.get(`v1/identities/${id.value}`);

    name.value = response.data.name;
    alternateNames.value = response.data.alternateNames ?? [];
  } finally {
    busy.value = false;
  }
};

const addAlternateName = async () => {
  const errors = await validation.errors();

  if (errors.length || checkingAvailability.value || nameTaken.value) {
    return;
  }

  busy.value = true;

  try {
    await accessApi.post(`v1/identities/${id.value}/alternate-names`, {
      name: state.newName,
    });

    state.newName = "";
    validation.v$.value.$reset();

    useSnackbarStore().requestSent();

    await refresh();
  } finally {
    busy.value = false;
  }
};

const remove = async (item: NameItem) => {
  if (
    !(await confirmationStore.show({ messageKey: "_confirmation.remove" }))
      .confirmed
  ) {
    return;
  }

  busy.value = true;

  try {
    await accessApi.delete(
      `v1/identities/${id.value}/alternate-names/${encodeURIComponent(item.name)}`,
    );

    useSnackbarStore().requestSent();

    await refresh();
  } finally {
    busy.value = false;
  }
};

// mode: 1 = Replace (the alternate becomes primary; the current primary name is discarded),
//       2 = Swap (the alternate becomes primary; the current primary name becomes an alternate).
const promote = async (item: NameItem, mode: 1 | 2) => {
  if (
    !(
      await confirmationStore.show({
        messageKey:
          mode === 1
            ? "_confirmation.replace-primary-name"
            : "_confirmation.swap-primary-name",
      })
    ).confirmed
  ) {
    return;
  }

  busy.value = true;

  try {
    await accessApi.patch(
      `v1/identities/${id.value}/alternate-names/promotion`,
      {
        name: item.name,
        mode: mode,
      },
    );

    useSnackbarStore().requestSent();

    await refresh();
  } finally {
    busy.value = false;
  }
};

onMounted(() => {
  refresh();
});
</script>
