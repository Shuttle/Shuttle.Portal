<template>
  <s-form :submit="submit">
    <s-title :title="$t('schedule')" close-drawer type="borderless" />
    <s-text-field v-model="state.id" :label="$t('id')" class="mb-2" :readonly="!!props.id" :clearable="!props.id"
      :error-messages="validation.message('id')">
    </s-text-field>
    <s-text-field v-model="state.name" :label="$t('name')" class="mb-2" :error-messages="validation.message('name')">
    </s-text-field>
    <s-text-field v-model="state.cronExpression" :label="$t('cron-expression')" class="mb-2"
      :hint="$t('cron-expression-hint')" persistent-hint :error-messages="validation.message('cronExpression')">
    </s-text-field>
    <s-text-field v-model="state.inboxWorkQueueUri" :label="$t('inbox-work-queue-uri')" class="mb-2" clearable
      :hint="$t('inbox-work-queue-uri-hint')" persistent-hint
      :error-messages="validation.message('inboxWorkQueueUri')">
    </s-text-field>
    <s-strip reverse>
      <s-btn-alert type="submit" :disabled="busy || (!!props.id && !registered)" :validation="validation">{{
        $t("save")
      }}</s-btn-alert>
    </s-strip>
  </s-form>
</template>

<script setup lang="ts">
import { helpers, maxLength, required } from "@vuelidate/validators";
import { useI18n } from "vue-i18n";
import { schedulingApi } from "@/api";
import { useValidation } from "@/composables/useValidation";
import type { RegisterSchedule, Schedule } from "@/portal";
import { useDrawerStore } from "@/stores/drawer";

const props = defineProps<{
  id?: string;
}>();

const { t } = useI18n({ useScope: "global" });
const drawerStore = useDrawerStore();

const busy: Ref<boolean> = ref(false);

// The values that the API currently has, so that only those that have changed are sent.
const registered: Ref<Schedule | undefined> = ref();

const state = reactive<RegisterSchedule>({
  id: "",
  name: "",
  cronExpression: "",
  inboxWorkQueueUri: "",
});

const maximumLength = 130;

const isGuid = (value?: string | null) =>
  !helpers.req(value) ||
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value!.trim());

const getCronFields = (value: string) =>
  value.split(" ").filter((field) => !!field);

// The day rules only apply once there are five fields; the values themselves are validated by the API.
const hasFiveFields = (value: string) =>
  !helpers.req(value) || getCronFields(value).length === 5;

const satisfiesDays = (value: string, predicate: (days: string[]) => boolean) => {
  const fields = getCronFields(value ?? "");

  return fields.length !== 5 || predicate([fields[2]!, fields[4]!]);
};

const isDaySpecified = (day: string) =>
  day !== "?" && !day.split(",").some((part) => part.startsWith("*"));

const rules = computed(() => {
  return {
    id: {
      guid: helpers.withMessage(t("_messages.invalid-guid"), isGuid),
    },
    name: {
      required,
      maxLength: maxLength(maximumLength),
    },
    cronExpression: {
      required,
      maxLength: maxLength(maximumLength),
      fieldCount: helpers.withMessage(t("cron-expression-field-count"), hasFiveFields),
      noDays: helpers.withMessage(t("cron-expression-no-days"), (value: string) =>
        satisfiesDays(value, (days) => days.some((day) => day !== "?")),
      ),
      bothDays: helpers.withMessage(t("cron-expression-both-days"), (value: string) =>
        satisfiesDays(value, (days) => !days.every(isDaySpecified)),
      ),
    },
    inboxWorkQueueUri: {
      maxLength: maxLength(maximumLength),
    },
  };
});

const validation = useValidation(rules, state);

const register = async () => {
  await schedulingApi.post("v1/schedules", {
    id: state.id?.trim() || undefined,
    name: state.name.trim(),
    cronExpression: state.cronExpression.trim(),
    inboxWorkQueueUri: state.inboxWorkQueueUri?.trim() || null,
  });
};

// Each value has its own endpoint; a value is marked as registered once saved so that a retry does not send it again.
const update = async (schedule: Schedule) => {
  const url = `v1/schedules/${schedule.id}`;
  const name = state.name.trim();
  const cronExpression = state.cronExpression.trim();
  const inboxWorkQueueUri = state.inboxWorkQueueUri?.trim() || null;

  if (name !== schedule.name) {
    await schedulingApi.patch(`${url}/name`, { name });
    schedule.name = name;
  }

  if (cronExpression !== schedule.cronExpression) {
    await schedulingApi.patch(`${url}/cron-expression`, { cronExpression });
    schedule.cronExpression = cronExpression;
  }

  if (inboxWorkQueueUri !== (schedule.inboxWorkQueueUri || null)) {
    await schedulingApi.patch(`${url}/inbox-work-queue-uri`, { inboxWorkQueueUri });
    schedule.inboxWorkQueueUri = inboxWorkQueueUri;
  }
};

const submit = async () => {
  const errors = await validation.errors();

  if (errors.length) {
    return;
  }

  busy.value = true;

  try {
    if (registered.value) {
      await update(registered.value);
    } else {
      await register();
    }

    drawerStore.close();
  } catch {
    // The error has been reported by the API client.  Some of the values may have been saved.
    if (registered.value) {
      await drawerStore.refresh();
    }
  } finally {
    busy.value = false;
  }
};

onMounted(async () => {
  if (!props.id) {
    return;
  }

  busy.value = true;

  try {
    const response = await schedulingApi.get<Schedule>(`v1/schedules/${props.id}`);

    if (!response?.data) {
      return;
    }

    registered.value = response.data;

    Object.assign(state, {
      id: response.data.id,
      name: response.data.name,
      cronExpression: response.data.cronExpression,
      inboxWorkQueueUri: response.data.inboxWorkQueueUri ?? "",
    });
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    busy.value = false;
  }
});
</script>
