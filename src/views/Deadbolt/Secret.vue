<template>
  <s-title :title="t('secret')" close-drawer type="borderless" />
  <v-alert
    v-if="error"
    type="error"
    variant="tonal"
    class="mb-4"
    :text="error"
  />
  <s-form :submit="submit">
    <s-text-field
      v-model="state.origin"
      :label="t('site')"
      placeholder="https://example.com"
      class="mb-2"
      :error-messages="validation.message('origin')"
    />
    <s-text-field v-model="state.name" :label="t('name')" class="mb-2" />
    <s-text-field
      v-model="state.username"
      :label="t('username')"
      class="mb-2"
    />
    <shuttle-password-field
      v-model="state.password"
      :label="t('password')"
      autocomplete="new-password"
      class="mb-2"
      :error-messages="validation.message('password')"
    />
    <s-text-field
      v-model="state.usernameSelector"
      :label="t('username-field')"
      :hint="t('field-selector-hint')"
      class="mb-2"
    />
    <s-text-field
      v-model="state.passwordSelector"
      :label="t('password-field')"
      :hint="t('field-selector-hint')"
      class="mb-2"
    />
    <s-strip reverse>
      <s-btn-alert
        type="submit"
        :disabled="busy || (!!props.id && !existing)"
        :validation="validation"
        >{{ t("save") }}</s-btn-alert
      >
    </s-strip>
  </s-form>
</template>

<script setup lang="ts">
import { required } from "@vuelidate/validators";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import ShuttlePasswordField from "@/components/ShuttlePasswordField.vue";
import { useAction } from "@/composables/useAction";
import { useValidation } from "@/composables/useValidation";
import type { SecretContent } from "@/deadbolt/core/vault";
import { useDrawerStore } from "@/stores/drawer";
import { useDeadboltStore } from "@/stores/deadbolt";

const props = defineProps<{ id?: string }>();

const { t } = useI18n({ useScope: "global" });
const drawerStore = useDrawerStore();
const deadboltStore = useDeadboltStore();
const { busy, error, run } = useAction();

const existing = ref<{ id: string; version: number }>();

const state = reactive<SecretContent>({
  name: "",
  origin: "",
  username: "",
  password: "",
  usernameSelector: "",
  passwordSelector: "",
});

const validation = useValidation(
  { origin: { required }, password: { required } },
  state,
);

const submit = () =>
  run(async () => {
    if ((await validation.errors()).length) {
      return;
    }

    await deadboltStore.saveSecret({ ...state }, existing.value);
    await drawerStore.close(false);
  });

onMounted(() => {
  const { id } = props;

  // a locked vault closes the drawer
  if (!id || deadboltStore.status !== "unlocked") {
    return;
  }

  run(async () => {
    const {
      version,
      id: secretId,
      ...content
    } = await deadboltStore.getSecret(id);

    Object.assign(state, content);
    existing.value = { id: secretId, version };
  });
});
</script>
