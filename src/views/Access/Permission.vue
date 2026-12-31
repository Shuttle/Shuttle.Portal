<template>
  <s-form :submit="submit">
    <s-title :title="t('new-permission')" close-drawer type="borderless" />
    <s-text-field v-model="state.name" :label="t('name')" class="mb-2" :error-messages="validation.message('name')" />
    <s-text-field v-model="state.description" :label="t('description')" class="mb-2" />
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
import { PermissionStatus } from "@/enums";
import type { Permission, RegisterPermission } from "@/portal";

// Registers a new permission, which is then managed on the pages of `PermissionManagement.vue`.
const { t } = useI18n({ useScope: "global" });
const router = useRouter();
const { getRecordRoute } = useRecordRoutes("permission");

// the request is processed later, so the response does not have the id
const id = crypto.randomUUID();

const state = reactive({
  name: "",
  description: "",
});

const rules = computed(() => ({
  name: { required },
}));

const validation = useValidation(rules, state);

const isRegistered = async () => {
  const { data } = await accessApi.post<Permission[]>("v1/permissions/search", { ids: [id] });

  return !!data?.length;
};

const { busy, submit } = useDrawerForm({
  name: "permission",
  state,
  validation,
  register: () =>
    accessApi.post<RegisterPermission>("v1/permissions", {
      id,
      name: state.name,
      description: state.description,
      status: PermissionStatus.Active,
    }),
  registered: async (isCancelled) => {
    // a permission may be registered without the permission to manage it
    const to = getRecordRoute(id, false);

    if (!to || !(await waitUntil(isRegistered, { isCancelled }))) {
      return false;
    }

    await router.replace(to);

    return true;
  },
});
</script>
