<template>
  <v-card flat>
    <v-card-title class="sv-card-title">
      <s-title :title="`${t('sign-in-methods')} - ${name}`" close-drawer type="borderless"></s-title>
      <s-strip>
        <v-btn :icon="mdiRefresh" size="small" @click="refresh"></v-btn>
      </s-strip>
    </v-card-title>
    <v-divider></v-divider>
    <s-form :submit="save" class="p-4">
      <v-checkbox v-for="method in methods" :key="method.value" v-model="selected" :value="method.value"
        :label="method.title" :hint="method.hint" :persistent-hint="!!method.hint" density="compact"
        class="mb-2"></v-checkbox>
      <div v-if="!selected.length" class="text-error text-caption mb-2">
        {{ t("_messages.sign-in-method-required") }}
      </div>
      <s-strip reverse>
        <v-btn type="submit" color="primary" :disabled="busy || !selected.length || same" :loading="busy">{{
          t("save") }}</v-btn>
      </s-strip>
    </s-form>
    <v-divider></v-divider>
    <div class="px-4 pt-4 text-subtitle-2">{{ t("external-logins") }}</div>
    <s-data-table :items="externalLogins" :headers="headers" :mobile="null" mobile-breakpoint="md" :loading="busy"
      hide-default-footer>
      <template v-slot:item.action="{ item }">
        <v-btn :icon="mdiLinkOff" size="x-small" @click.stop="unlink(item)" v-tooltip="t('unlink')"></v-btn>
      </template>
      <template v-slot:item.method="{ item }">
        {{ methodTitle(item.method) }}
      </template>
      <template v-slot:item.linkedAt="{ item }">
        {{ useDateFormatter(item.linkedAt).dateTime() }}
      </template>
    </s-data-table>
  </v-card>
</template>

<script setup lang="ts">
import { accessApi } from "@/api";
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute } from "vue-router";
import { mdiLinkOff, mdiRefresh } from "@mdi/js";
import { useDateFormatter } from "@/composables/useDateFormatter";
import { useConfirmationStore } from "@/stores/confirmation";
import { useDrawerStore } from "@/stores/drawer";
import { useSnackbarStore } from "@/stores/snackbar";
import { SignInMethod } from "@/enums";
import type { IdentityExternalLogin } from "@/portal";

const { t } = useI18n({ useScope: "global" });
const confirmationStore = useConfirmationStore();
const drawerStore = useDrawerStore();

const id: Ref<string | string[]> = ref(useRoute().params.id);
const name: Ref<string> = ref("");
const current: Ref<number> = ref(SignInMethod.Existing);
const selected: Ref<number[]> = ref([]);
const externalLogins: Ref<IdentityExternalLogin[]> = ref([]);
const busy = ref(false);

const methods = [
  {
    value: SignInMethod.Password,
    title: t("sign-in-method-password"),
    hint: t("sign-in-method-password-hint"),
  },
  {
    value: SignInMethod.OAuth,
    title: t("sign-in-method-oauth"),
    hint: "",
  },
  {
    value: SignInMethod.OpenId,
    title: t("sign-in-method-openid"),
    hint: "",
  },
];

const methodTitle = (method: number) => {
  return methods.find((item) => item.value === method)?.title ?? `${method}`;
};

const flags = computed(() => {
  return selected.value.reduce((result, value) => result | value, 0);
});

const same = computed(() => {
  return flags.value === current.value;
});

const headers = [
  {
    value: "action",
    headerProps: {
      class: "w-1",
    },
  },
  {
    title: t("method"),
    value: "method",
  },
  {
    title: t("provider"),
    value: "provider",
  },
  {
    title: t("subject"),
    value: "subject",
  },
  {
    title: t("linked"),
    value: "linkedAt",
  },
];

const refresh = async () => {
  busy.value = true;

  try {
    const response = await accessApi.get(`v1/identities/${id.value}`);

    name.value = response.data.name;
    current.value = response.data.signInMethods ?? SignInMethod.Existing;
    selected.value = methods
      .map((item) => item.value)
      .filter((value) => (current.value & value) === value);
    externalLogins.value = response.data.externalLogins ?? [];
  } finally {
    busy.value = false;
  }
};

const save = async () => {
  if (!selected.value.length || same.value) {
    return;
  }

  const removesPassword =
    (current.value & SignInMethod.Password) === SignInMethod.Password &&
    (flags.value & SignInMethod.Password) !== SignInMethod.Password;

  // removing any method ends the identity's sessions
  if ((current.value & ~flags.value) !== 0) {
    if (
      !(
        await confirmationStore.show({
          messageKey: removesPassword
            ? "_confirmation.remove-password-sign-in"
            : "_confirmation.remove-sign-in-method",
        })
      ).confirmed
    ) {
      return;
    }
  }

  busy.value = true;

  try {
    await accessApi.patch(`v1/identities/${id.value}/sign-in-methods`, {
      signInMethods: flags.value,
    });

    useSnackbarStore().requestSent();

    drawerStore.close();
  } finally {
    busy.value = false;
  }
};

const unlink = async (item: IdentityExternalLogin) => {
  if (
    !(
      await confirmationStore.show({
        messageKey: "_confirmation.unlink-external-login",
      })
    ).confirmed
  ) {
    return;
  }

  busy.value = true;

  try {
    await accessApi.delete(`v1/identities/${id.value}/external-logins`, {
      params: {
        method: item.method,
        provider: item.provider,
        subject: item.subject,
      },
    });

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
