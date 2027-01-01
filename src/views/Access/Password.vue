<template>
  <s-form :submit="change" :size="getSize()">
    <s-title
      :title="$t('change-password')"
      :close-path="getClosePath()"
      :type="getTitleType()"
    />
    <s-text-field
      :prepend-icon="`svg:${mdiAccountOutline}`"
      v-model="state.identityName"
      :label="$t('identity-name')"
      class="mb-2"
      :error-messages="validation.message('identityName')"
      readonly
    >
    </s-text-field>
    <s-text-field
      :prepend-icon="`svg:${mdiKey}`"
      v-model="state.password"
      :label="$t('password')"
      :icon-end="getPasswordIcon()"
      icon-end-clickable
      :append-icon="`svg:${getPasswordIcon()}`"
      @click:append="togglePasswordIcon"
      :type="getPasswordType()"
      autocomplete="current-password"
      :error-messages="validation.message('password')"
    >
    </s-text-field>
    <div class="flex justify-end mt-4">
      <s-btn-alert type="submit" :disabled="busy" :validation="validation">{{
        $t("change")
      }}</s-btn-alert>
    </div>
  </s-form>
</template>

<script setup lang="ts">
import {
  mdiAccountOutline,
  mdiEyeOutline,
  mdiEyeOffOutline,
  mdiKey,
} from "@mdi/js";
import { computed, onMounted, reactive, ref, type Reactive } from "vue";
import { required } from "@vuelidate/validators";
import { useValidation } from "@/composables/useValidation";
import { useSnackbarStore } from "@/stores/snackbar";
import { useSessionStore } from "@/stores/session";
import { useI18n } from "vue-i18n";
import { accessApi } from "@/api";
import router from "@/router";
import type { ChangePassword } from "@/portal";

const props = defineProps({
  id: String,
});

const { t } = useI18n({ useScope: "global" });
const snackbarStore = useSnackbarStore();

const busy: Ref<boolean> = ref(false);

const getClosePath = (): string => {
  return props.id === "token" ? "/dashboard" : "/identities";
};

const getTitleType = (): string => {
  return props.id === "token" ? "borderless" : "normal";
};

const getSize = (): "small" | "full" => {
  return props.id === "token" ? "small" : "full";
};

type State = {
  identityName: string | undefined;
  password: string;
};

const state: Reactive<State> = reactive({
  identityName: "",
  password: "",
});

const rules = computed(() => {
  return {
    identityName: {
      required,
    },
    password: {
      required,
    },
  };
});

const validation = useValidation(rules, state);

const passwordVisible: Ref<boolean> = ref(false);

const getPasswordIcon = (): string => {
  return passwordVisible.value ? mdiEyeOutline : mdiEyeOffOutline;
};

const getPasswordType = (): string => {
  return passwordVisible.value ? "text" : "password";
};

const togglePasswordIcon = () => {
  passwordVisible.value = !passwordVisible.value;
};

const change = async () => {
  const sessionStore = useSessionStore();
  const errors = await validation.errors();

  if (errors.length) {
    return;
  }

  busy.value = true;

  try {
    await accessApi.patch<ChangePassword>("v1/identities/password", {
      id: props.id === "token" ? undefined : props.id,
      token: props.id === "token" ? sessionStore.token : undefined,
      newPassword: state.password,
    });

    snackbarStore.add({
      message: t("_messages.password-changed"),
      type: "success",
    });

    router.push(props.id === "token" ? "/dashboard" : "/identities");
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    busy.value = false;
  }
};

onMounted(async () => {
  if (props.id === "token") {
    const sessionStore = useSessionStore();

    state.identityName = sessionStore.identityName ?? "";

    return;
  }

  try {
    const response = await accessApi.get(`v1/identities/${props.id}`);

    state.identityName = response.data.name;
  } catch {
    // the failure has already been reported by the api interceptor
  }
});
</script>
