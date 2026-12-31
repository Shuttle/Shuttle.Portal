<template>
  <div class="flex flex-col gap-4">
    <v-card flat border :title="t('sign-in-methods')">
      <v-card-text>
        <s-form :submit="save" section>
          <v-checkbox v-for="method in methods" :key="method.value" v-model="state.methods" :value="method.value"
            :label="method.title" :hint="method.hint" :persistent-hint="!!method.hint" density="compact"
            class="mb-2" />
          <div v-if="!state.methods.length" class="text-error text-sm mb-2">
            {{ t("_messages.sign-in-method-required") }}
          </div>
          <s-strip reverse>
            <s-btn-alert type="submit" :disabled="busy || !state.methods.length || isSame">{{ t("save") }}
            </s-btn-alert>
          </s-strip>
        </s-form>
      </v-card-text>
    </v-card>
    <v-card flat border :title="t('external-logins')">
      <v-card-text>
        <s-data-table :items="identity.externalLogins ?? []" :headers="headers" :items-per-page="-1"
          hide-default-footer density="compact" class="border border-neutral-300 dark:border-neutral-700 rounded">
          <template #no-data>{{ t("table-empty") }}</template>
          <template v-slot:item.action="{ item }">
            <v-btn :icon="mdiLinkOff" size="x-small" :disabled="busy" v-tooltip="t('unlink')"
              @click.stop="unlink(item)" />
          </template>
        </s-data-table>
      </v-card-text>
    </v-card>
    <v-card flat border :title="t('authenticator')">
      <v-card-text>
        <div class="flex flex-row flex-wrap items-center justify-between gap-3">
          <div v-if="identity.authenticatorRegisteredAt">
            {{ t("registered") }}: {{ useDateFormatter(identity.authenticatorRegisteredAt).dateTime() }}
          </div>
          <div v-else>{{ t("authenticator-not-registered") }}</div>
          <v-btn v-if="isChangeable && identity.authenticatorRegisteredAt" :prepend-icon="mdiShieldOffOutline"
            variant="tonal" :disabled="busy" @click="removeAuthenticator">
            {{ t("remove-authenticator") }}
          </v-btn>
        </div>
      </v-card-text>
    </v-card>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive } from "vue";
import { useI18n } from "vue-i18n";
import { mdiLinkOff, mdiShieldOffOutline } from "@mdi/js";
import { useDateFormatter } from "@/composables/useDateFormatter";
import { useRecordForm } from "@/composables/useRecordForm";
import { useRecord } from "@/composables/useRecordManagement";
import { getSignInMethodFlags, useSignInMethods } from "@/composables/useSignInMethods";
import { SignInMethod } from "@/enums";
import type { Identity, IdentityExternalLogin } from "@/portal";
import { useConfirmationStore } from "@/stores/confirmation";

const { t } = useI18n({ useScope: "global" });
const confirmationStore = useConfirmationStore();
const { record: identity, isChangeable, change } = useRecord<Identity>();
const { methods, getMethods, getMethodTitle } = useSignInMethods();

const getValues = () => ({ methods: getMethods(identity.value).map((item) => item.value) });

const state = reactive(getValues());

const flags = computed(() => state.methods.reduce((result, value) => result | value, 0));
const current = computed(() => getSignInMethodFlags(identity.value));
const isSame = computed(() => flags.value === current.value);

const headers = [
  ...(isChangeable.value ? [{ value: "action", headerProps: { class: "w-1" } }] : []),
  {
    title: t("method"),
    key: "method",
    value: (item: IdentityExternalLogin) => getMethodTitle(item.method),
  },
  { title: t("provider"), value: "provider" },
  { title: t("subject"), value: "subject" },
  {
    title: t("linked"),
    key: "linkedAt",
    value: (item: IdentityExternalLogin) => useDateFormatter(item.linkedAt).dateTime(),
  },
];

const { busy, submit } = useRecordForm<Identity>({
  name: "identity-sign-in-methods",
  state,
  getChange: () => {
    const signInMethods = flags.value;

    return {
      requests: [{ method: "patch", path: "/sign-in-methods", data: { signInMethods } }],
      isApplied: (item) => getSignInMethodFlags(item) === signInMethods,
    };
  },
  saved: () => Object.assign(state, getValues()),
});

const isConfirmed = async (messageKey: string) =>
  (await confirmationStore.show({ messageKey: `_confirmation.${messageKey}` })).confirmed;

const save = async () => {
  if (busy.value || !state.methods.length || isSame.value) {
    return;
  }

  const removed = current.value & ~flags.value;

  // removing any method ends the sessions of the identity
  if (
    removed &&
    !(await isConfirmed(removed & SignInMethod.Password ? "remove-password-sign-in" : "remove-sign-in-method"))
  ) {
    return;
  }

  await submit();
};

const unlink = async ({ method, provider, subject }: IdentityExternalLogin) => {
  if (!(await isConfirmed("unlink-external-login"))) {
    return;
  }

  await change({
    requests: [{ method: "delete", path: "/external-logins", params: { method, provider, subject } }],
    isApplied: (item) =>
      !item.externalLogins?.some(
        (login) => login.method === method && login.provider === provider && login.subject === subject,
      ),
  });
};

const removeAuthenticator = async () => {
  if (!(await isConfirmed("remove-authenticator"))) {
    return;
  }

  await change({
    requests: [{ method: "delete", path: "/authenticator" }],
    isApplied: (item) => !item.authenticatorRegisteredAt,
    message: t("_messages.authenticator-removed"),
  });
};
</script>
