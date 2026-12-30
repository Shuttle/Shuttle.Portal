<template>
  <s-title
    :title="t('change-master-password')"
    close-drawer
    type="borderless"
  />
  <VaultKeys mode="change" @completed="drawerStore.close(false)" />
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useDrawerStore } from "@/stores/drawer";
import VaultKeys from "./VaultKeys.vue";

const { t } = useI18n({ useScope: "global" });
const drawerStore = useDrawerStore();
</script>
