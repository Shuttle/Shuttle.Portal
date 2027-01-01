<template>
  <s-form :submit="submit">
    <s-title :title="$t('permission-upload')" close-drawer type="borderless" />
    <v-file-upload density="comfortable" v-model="state.file" :icon="`svg:${mdiCloudUploadOutline}`"
      title="drag-and-drop-file" :multiple="false"></v-file-upload>
    <div>{{ state.file?.value }}</div>
    <v-alert class="mt-2" variant="outlined" type="error" v-if="validation.message('file')">
      {{ validation.message("file") }}
    </v-alert>
    <s-strip reverse class="mt-2">
      <s-btn-alert type="submit" :disabled="busy" :validation="validation">{{
        $t("submit")
      }}</s-btn-alert>
    </s-strip>
  </s-form>
</template>

<script setup lang="ts">
import { computed, reactive, type Reactive, type ShallowRef } from "vue";
import { helpers } from "@vuelidate/validators";
import { useValidation } from "@/composables/useValidation";
import { accessApi } from "@/api";
import { useDrawerStore } from "@/stores/drawer";
import { useSnackbarStore } from "@/stores/snackbar";
import { useI18n } from "vue-i18n";
import { mdiCloudUploadOutline } from "@mdi/js";

const drawerStore = useDrawerStore();
const { t } = useI18n({ useScope: "global" });

const busy: Ref<boolean> = ref(false);

type State = {
  file: ShallowRef | null;
};

const state: Reactive<State> = reactive({
  file: shallowRef(null),
});

const rules = computed(() => {
  return {
    file: {
      required: helpers.withMessage(
        t("_messages.file-required"),
        () => state.file || state.file?.value.name,
      ),
    },
  };
});

const validation = useValidation(rules, state);

const submit = async () => {
  const errors = await validation.errors();

  if (errors.length) {
    return;
  }

  busy.value = true;

  try {
    const formData = new FormData();

    formData.append("file", state.file);

    await accessApi.post("v1/permissions/file", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    useSnackbarStore().requestSent();

    drawerStore.close();
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    busy.value = false;
  }
};
</script>
