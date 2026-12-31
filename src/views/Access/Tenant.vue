<template>
  <s-form :submit="submit">
    <s-title :title="t('new-tenant')" close-drawer type="borderless" />
    <s-text-field v-model="state.id" :label="t('id')" class="mb-2" clearable />
    <s-text-field v-model="state.name" :label="t('name')" class="mb-2" :error-messages="validation.message('name')" />
    <s-text-field v-model="state.administratorIdentityName" :label="t('administrator-identity-name')" class="mb-2"
      :error-messages="validation.message('administratorIdentityName')" />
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
import { required } from "@vuelidate/validators";
import { accessApi } from "@/api";
import { useDrawerForm } from "@/composables/useDrawerForm";
import { useValidation } from "@/composables/useValidation";
import { waitUntil } from "@/composables/waitUntil";
import { TenantStatus } from "@/enums";
import type { RegisterTenant, Tenant } from "@/portal";

const { t } = useI18n({ useScope: "global" });

// used when no id has been entered
const newId = crypto.randomUUID();

const state = reactive({
  id: "",
  name: "",
  administratorIdentityName: "",
});

const rules = computed(() => ({
  name: { required },
  administratorIdentityName: { required },
}));

const validation = useValidation(rules, state);

const getId = () => state.id?.trim() || newId;

const isRegistered = async () => {
  const { data } = await accessApi.post<Tenant[]>("v1/tenants/search", { nameMatch: state.name });

  return !!data?.some((item) => item.id.toLowerCase() === getId().toLowerCase());
};

const { busy, submit } = useDrawerForm({
  name: "tenant",
  state,
  validation,
  register: () => {
    const message: RegisterTenant = {
      id: getId(),
      name: state.name,
      status: TenantStatus.Active,
      administratorIdentityName: state.administratorIdentityName,
    };

    return accessApi.post("v1/tenants", message);
  },
  // there is nothing to continue with, but the list is only refreshed once it has the tenant
  registered: async (isCancelled) => {
    await waitUntil(isRegistered, { isCancelled });

    return false;
  },
});
</script>
