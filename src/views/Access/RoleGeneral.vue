<template>
  <v-card flat border :title="t('general')">
    <v-card-text>
      <s-form :submit="submit" section>
        <s-text-field v-model="state.name" :label="t('role-name')" class="mb-2"
          :error-messages="validation.message('name')" />
        <s-strip reverse>
          <s-btn-alert type="submit" :disabled="busy || isSame(role)" :validation="validation">{{ t("save") }}
          </s-btn-alert>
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
import { useRecord } from "@/composables/useRecordManagement";
import { useValidation } from "@/composables/useValidation";
import type { Role } from "@/portal";

const { t } = useI18n({ useScope: "global" });
const { record: role } = useRecord<Role>();

const state = reactive({ name: role.value.name });

const rules = computed(() => ({
  name: { required },
}));

const validation = useValidation(rules, state);

const isSame = (item: Role) => item.name === state.name;

const { busy, submit } = useRecordForm<Role>({
  name: "role",
  state,
  validation,
  getChange: () => ({
    requests: isSame(role.value) ? [] : [{ method: "patch", path: "/name", data: { name: state.name } }],
    isApplied: isSame,
  }),
  saved: () => Object.assign(state, { name: role.value.name }),
});
</script>
