<template>
  <v-card flat border :title="t('change-password')">
    <v-card-text>
      <v-alert v-if="!isAllowed" type="info" density="compact" variant="tonal">
        {{ t("_messages.password-sign-in-not-allowed") }}
      </v-alert>
      <s-form v-else :submit="submit" section>
        <ShuttlePasswordField v-model="state.password" :label="t('new-password')" class="mb-2"
          autocomplete="new-password" :error-messages="validation.message('password')" />
        <s-strip reverse>
          <s-btn-alert type="submit" :disabled="busy" :validation="validation">{{ t("change") }}</s-btn-alert>
        </s-strip>
      </s-form>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import { required } from "@vuelidate/validators";
import { isAxiosError } from "axios";
import { accessApi } from "@/api";
import ShuttlePasswordField from "@/components/ShuttlePasswordField.vue";
import { useRecord } from "@/composables/useRecordManagement";
import { allowsSignInMethod } from "@/composables/useSignInMethods";
import { useValidation } from "@/composables/useValidation";
import { SignInMethod } from "@/enums";
import type { Identity } from "@/portal";
import { useSnackbarStore } from "@/stores/snackbar";

const { t } = useI18n({ useScope: "global" });
const { record: identity } = useRecord<Identity>();

const busy = ref(false);

const state = reactive({ password: "" });

const rules = computed(() => ({
  password: { required },
}));

const validation = useValidation(rules, state);

const isAllowed = computed(() => allowsSignInMethod(identity.value, SignInMethod.Password));

// The endpoint is not a path of the identity, and there is nothing to show once it has been changed, so the record is not used.
const submit = async () => {
  if ((await validation.errors()).length || busy.value) {
    return;
  }

  busy.value = true;

  try {
    const response = await accessApi.patch("v1/identities/password", {
      id: identity.value.id,
      newPassword: state.password,
    });

    // the api interceptor returns the error of a session that has expired
    if (isAxiosError(response)) {
      return;
    }

    state.password = "";
    validation.v$.value.$reset();

    useSnackbarStore().add({ message: t("_messages.password-changed"), type: "success" });
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    busy.value = false;
  }
};
</script>
