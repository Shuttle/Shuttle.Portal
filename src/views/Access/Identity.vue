<template>
  <s-form :submit="submit">
    <s-title :title="t('new-identity')" close-drawer type="borderless" />
    <s-text-field v-model="state.name" :label="t('identity-name')" :prepend-inner-icon="mdiAccountOutline" class="mb-2"
      autocomplete="new" :error-messages="validation.message('name')" />
    <ShuttlePasswordField v-model="state.password" :label="t('password')" :prepend-inner-icon="mdiShieldOutline"
      class="mb-2" autocomplete="new-password" />
    <s-text-field v-model="state.description" :label="t('description')" class="mb-2" />
    <s-strip reverse>
      <s-btn-alert type="submit" :disabled="busy" :loading="busy" :validation="validation">
        {{ t(canContinue ? "save-and-continue" : "save") }}
      </s-btn-alert>
    </s-strip>
  </s-form>
</template>

<script setup lang="ts">
import { computed, reactive } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { mdiAccountOutline, mdiShieldOutline } from "@mdi/js";
import { required } from "@vuelidate/validators";
import { accessApi } from "@/api";
import ShuttlePasswordField from "@/components/ShuttlePasswordField.vue";
import { useDrawerForm } from "@/composables/useDrawerForm";
import { useValidation } from "@/composables/useValidation";
import { waitUntil } from "@/composables/waitUntil";
import { SignInMethod } from "@/enums";
import type { Identity, RegisterIdentity, RequiredPermissions } from "@/portal";
import { getSectionRouteName } from "@/router/records";
import { useSessionStore } from "@/stores/session";

// Registers a new identity, which is then managed on the pages of `IdentityManagement.vue`.
const { t } = useI18n({ useScope: "global" });
const router = useRouter();
const sessionStore = useSessionStore();

// the request is processed later, so the response does not have the id
const id = crypto.randomUUID();

const state = reactive({
  name: "",
  description: "",
  password: "",
});

const rules = computed(() => ({
  name: { required },
}));

const validation = useValidation(rules, state);

// roles can only be assigned once the identity belongs to a tenant
const nextSection = { name: getSectionRouteName("identity", "tenants", false), params: { id } };

// an identity may be registered without the permission to manage it
const canContinue = computed(() =>
  sessionStore.hasPermissions(router.resolve(nextSection).meta.permission as RequiredPermissions),
);

const isRegistered = async () => {
  const { data } = await accessApi.post<Identity[]>("v1/identities/search", { ids: [id] });

  return !!data?.length;
};

const { busy, submit } = useDrawerForm({
  name: "identity",
  state,
  validation,
  register: () =>
    accessApi.post<RegisterIdentity>("v1/identities", {
      id,
      name: state.name,
      description: state.description,
      password: state.password,
      activated: true,
      // without any sign-in methods an identity may not sign in with a password, so a password has to allow it
      signInMethods: state.password ? SignInMethod.All : undefined,
    }),
  registered: async (isCancelled) => {
    if (!canContinue.value || !(await waitUntil(isRegistered, { isCancelled }))) {
      return false;
    }

    await router.replace(nextSection);

    return true;
  },
});
</script>
