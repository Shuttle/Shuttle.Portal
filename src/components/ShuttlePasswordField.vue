<template>
  <v-password-input
    :masked-icon="`svg:${mdiEyeOffOutline}`"
    :unmasked-icon="`svg:${mdiEyeOutline}`"
  />
</template>

<script setup lang="ts">
import { mdiEyeOffOutline, mdiEyeOutline } from "@mdi/js";
</script>
