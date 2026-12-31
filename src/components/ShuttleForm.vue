<template>
  <form
    @submit.prevent="submit"
    class="w-full mx-auto ease-in duration-300"
    :class="getClasses()"
  >
    <slot></slot>
  </form>
</template>

<script lang="ts" setup>
import { useReadOnly } from "@/composables/useReadOnly";

const props = withDefaults(
  defineProps<{
    size?: "small" | "medium" | "large" | "full";
    submit?: () => void;
    // without padding, to align the fields with the title and tables of the card that contains the form
    flush?: boolean;
  }>(),
  {
    submit: () => {},
    size: "full",
    flush: false,
  },
);

const isReadOnly = useReadOnly();

// the form can also be submitted with the keyboard
const submit = () => {
  if (!isReadOnly.value) {
    props.submit();
  }
};

const getClasses = () => {
  const classes: string[] = props.flush ? [] : ["p-2"];

  switch (props.size) {
    case "small": {
      classes.push("lg:w-1/4 md:w-2/4");
      break;
    }
    case "medium": {
      classes.push("lg:w-2/4 md:w-3/4");
      break;
    }
    case "large": {
      classes.push("lg:w-3/4");
      break;
    }
  }

  return classes;
};
</script>
