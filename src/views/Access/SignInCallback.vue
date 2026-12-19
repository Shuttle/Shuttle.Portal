<template>
  <div class="flex items-center justify-center min-h-[calc(100vh-96px)] px-4 py-8">
    <v-card class="w-full max-w-md" rounded="xl" elevation="8">
      <div class="h-1 bg-linear-to-r from-orange-400 via-orange-500 to-orange-600"></div>
      <v-card-text class="flex flex-col items-center text-center px-8 py-10">
        <v-progress-circular indeterminate color="primary" size="80" width="3">
          <v-icon :icon="`svg:${mdiShieldAccountOutline}`" color="primary" size="36"></v-icon>
        </v-progress-circular>
        <div class="text-2xl font-semibold mt-6">{{ $t("signing-in") }}</div>
        <div class="text-sm text-medium-emphasis mt-1">{{ $t("signing-in-subtitle") }}</div>
      </v-card-text>
    </v-card>
  </div>
</template>

<script setup lang="ts">
import { mdiShieldAccountOutline } from "@mdi/js";
import { onMounted } from "vue";
import { useI18n } from "vue-i18n";
import router, { getReturnPath } from "@/router";
import { useDrawerStore } from "@/stores/drawer";
import { useSessionStore } from "@/stores/session";
import { useSnackbarStore } from "@/stores/snackbar";

// The redirect URI of the authorization code flow: exchanges the code for tokens and loads the session.
const { t } = useI18n({ useScope: "global" });

onMounted(async () => {
  const drawerStore = useDrawerStore();
  const sessionStore = useSessionStore();

  drawerStore.showNavigationDrawer = false;
  drawerStore.showProfileDrawer = false;

  try {
    const state = await sessionStore.completeAuthorizationServerSignIn();

    if (!sessionStore.tenantId && sessionStore.tenants.length > 1) {
      router.replace({
        name: "tenant-selection",
        query: { returnPath: getReturnPath(state.returnPath) },
      });
      return;
    }

    router.replace(getReturnPath(state.returnPath) ?? { name: "dashboard" });
  } catch (error: any) {
    useSnackbarStore().add({
      message: t("exceptions.sign-in-failed", {
        reason: error.error_description ?? error.message ?? error.toString(),
      }),
      type: "error",
    });

    router.replace({ name: "sign-in", query: { error: "1" } });
  }
});
</script>
