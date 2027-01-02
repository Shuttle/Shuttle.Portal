<template>
  <v-defaults-provider :defaults="isReadOnly ? readOnlyDefaults : undefined">
    <slot></slot>
  </v-defaults-provider>
</template>

<script lang="ts" setup>
import { computed, provide } from "vue";
import { readOnlyKey, useReadOnly } from "@/composables/useReadOnly";

// The fields that it contains cannot be edited, and `s-btn-alert` is hidden, when the data is only being viewed.
const props = defineProps<{
  viewOnly?: boolean;
}>();

// anything within data that is read-only is as well
const isParentReadOnly = useReadOnly();

const isReadOnly = computed(() => isParentReadOnly.value || props.viewOnly);

const readOnlyDefaults = Object.fromEntries(
  [
    "VAutocomplete",
    "VCheckbox",
    "VCombobox",
    "VDateInput",
    "VNumberInput",
    "VPasswordInput",
    "VSelect",
    "VSwitch",
    "VTextarea",
    "VTextField",
    "VTimePicker",
  ].map((name) => [
    name,
    // there is nothing to choose, so the fields with a menu do not have its icon
    ["VAutocomplete", "VCombobox", "VSelect"].includes(name)
      ? { readonly: true, menuIcon: "" }
      : { readonly: true },
  ]),
);

provide(readOnlyKey, isReadOnly);
</script>
