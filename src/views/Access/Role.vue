<template>
  <s-form :submit="submit">
    <s-title :title="t('new-role')" close-drawer type="borderless" />
    <s-text-field v-model="state.name" :label="t('role-name')" class="mb-2"
      :error-messages="validation.message('name')" />
    <s-strip reverse>
      <s-btn-alert type="submit" :disabled="busy" :loading="busy" :validation="validation">
        {{ t("save") }}
      </s-btn-alert>
    </s-strip>
  </s-form>
</template>

<script setup lang="ts">
import { computed, reactive } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { required } from "@vuelidate/validators";
import { accessApi } from "@/api";
import { useDrawerForm } from "@/composables/useDrawerForm";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import { useValidation } from "@/composables/useValidation";
import { waitUntil } from "@/composables/waitUntil";
import type { RequiredPermissions, Role } from "@/portal";
import { getSectionRouteName } from "@/router/records";
import { useSessionStore } from "@/stores/session";

// Registers a new role, which is then managed on the pages of `RoleManagement.vue`.
const { t } = useI18n({ useScope: "global" });
const router = useRouter();
const sessionStore = useSessionStore();
const { getRecordRoute } = useRecordRoutes("role");

// the request is processed later, so the response does not have the id
const id = crypto.randomUUID();

const state = reactive({
  name: "",
});

const rules = computed(() => ({
  name: { required },
}));

const validation = useValidation(rules, state);

// A role does nothing without permissions, so these are selected next.  A role may be registered without the permission to
// select them, or to manage it at all.
const nextSection = computed(() => {
  const permissions = { name: getSectionRouteName("role", "permissions", false), params: { id } };

  return sessionStore.hasPermissions(router.resolve(permissions).meta.permission as RequiredPermissions)
    ? permissions
    : getRecordRoute(id, false);
});

// the search has no ids, and loading a role that does not exist yet is reported as a failure
const isRegistered = async () => {
  const { data } = await accessApi.post<Role[]>("v1/roles/search", { nameMatch: state.name });

  return !!data?.some((item) => item.id === id);
};

const { busy, submit } = useDrawerForm({
  name: "role",
  state,
  validation,
  register: () => accessApi.post("v1/roles", { id, name: state.name }),
  registered: async (isCancelled) => {
    const to = nextSection.value;

    if (!to || !(await waitUntil(isRegistered, { isCancelled }))) {
      return false;
    }

    await router.replace(to);

    return true;
  },
});
</script>
