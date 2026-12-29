<template>
  <s-text-field
    :type="visible ? 'text' : 'password'"
    :append-inner-icon="`svg:${visible ? mdiEyeOutline : mdiEyeOffOutline}`"
    @click:append-inner="visible = !visible"
  />
</template>

<script setup lang="ts">
import { mdiEyeOffOutline, mdiEyeOutline } from "@mdi/js";
import { ref } from "vue";

const visible = ref(false);
</script>
