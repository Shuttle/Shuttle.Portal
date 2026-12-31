<template>
  <v-card flat border :title="t('general')">
    <v-card-text>
      <s-form :submit="submit" section>
        <s-text-field v-model="state.name" :label="t('name')" class="mb-2"
          :error-messages="validation.message('name')" />
        <s-text-field v-model="state.description" :label="t('description')" class="mb-2" />
        <s-strip reverse>
          <s-btn-alert type="submit" :disabled="busy || isSame" :validation="validation">{{ t("save") }}</s-btn-alert>
        </s-strip>
      </s-form>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed, reactive } from "vue";
import { useI18n } from "vue-i18n";
import { required } from "@vuelidate/validators";
import { useRecordForm } from "@/composables/useRecordForm";
import { useRecord, type RecordRequest } from "@/composables/useRecordManagement";
import { useValidation } from "@/composables/useValidation";
import type { Permission } from "@/portal";

const { t } = useI18n({ useScope: "global" });
const { record: permission } = useRecord<Permission>();

const getValues = (item: Permission) => ({
  name: item.name,
  description: item.description ?? "",
});

const state = reactive(getValues(permission.value));

const rules = computed(() => ({
  name: { required },
}));

const validation = useValidation(rules, state);

const isNameSame = (item: Permission) => getValues(item).name === state.name;
const isDescriptionSame = (item: Permission) => getValues(item).description === state.description;

const isSame = computed(() => isNameSame(permission.value) && isDescriptionSame(permission.value));

// each value has an endpoint of its own, so only those that have been changed are sent
const getRequests = (): RecordRequest[] => [
  ...(isNameSame(permission.value)
    ? []
    : [{ method: "patch" as const, path: "/name", data: { name: state.name } }]),
  ...(isDescriptionSame(permission.value)
    ? []
    : [{ method: "patch" as const, path: "/description", data: { description: state.description } }]),
];

const { busy, submit } = useRecordForm<Permission>({
  name: "permission",
  state,
  validation,
  getChange: () => ({
    requests: getRequests(),
    isApplied: (item) => isNameSame(item) && isDescriptionSame(item),
  }),
  saved: () => Object.assign(state, getValues(permission.value)),
});
</script>
