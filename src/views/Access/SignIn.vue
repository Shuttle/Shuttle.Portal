<template>
  <div class="flex flex-col items-center justify-center min-h-[calc(100vh-96px)] px-4 py-8">
    <v-card class="w-full max-w-md" rounded="xl" elevation="8">
      <div class="h-1 bg-linear-to-r from-orange-400 via-orange-500 to-orange-600"></div>
      <v-card-item class="pt-8 px-8 text-center">
        <div class="flex justify-center mb-4">
          <v-progress-circular v-if="busy" indeterminate color="primary" size="64" width="3">
            <v-icon :icon="`svg:${mdiShieldAccountOutline}`" color="primary" size="36"></v-icon>
          </v-progress-circular>
          <v-avatar v-else color="primary" variant="tonal" size="64">
            <v-icon :icon="`svg:${mdiShieldAccountOutline}`" size="36"></v-icon>
          </v-avatar>
        </div>
        <div class="text-2xl font-semibold">{{ $t("sign-in") }}</div>
        <div class="text-sm text-medium-emphasis mt-1">{{ $t("sign-in-subtitle") }}</div>
      </v-card-item>
      <v-card-text class="px-8 pb-8 pt-4">
        <v-alert v-if="failed" type="error" variant="tonal" density="compact" rounded="lg" class="mb-4 text-sm">
          {{ $t("sign-in-not-completed") }}
        </v-alert>
        <div v-else class="text-sm text-medium-emphasis text-center">{{ $t("sign-in-redirecting") }}</div>
        <v-btn v-if="failed" color="primary" size="large" rounded="lg" block :loading="busy" :disabled="busy"
          @click="signInWithAuthorizationServer">{{ $t("sign-in-try-again") }}</v-btn>
      </v-card-text>
    </v-card>
    <div class="mt-6 text-xs tracking-wider text-medium-emphasis">Shuttle Access</div>
  </div>
</template>

<script setup lang="ts">
import { mdiShieldAccountOutline } from "@mdi/js";
import { onMounted, ref } from "vue";
import { useSnackbarStore } from "@/stores/snackbar";
import { useSessionStore } from "@/stores/session";
import { useI18n } from "vue-i18n";
import { getReturnPath } from "@/router";
import { useRoute } from "vue-router";
import configuration from "@/configuration";
import { useDrawerStore } from "@/stores/drawer";

// The Portal does not collect credentials: signing in happens on the Shuttle.Access authorization server's own
// sign-in page (authorization code flow with PKCE), and `/signin-callback` completes it.
const { t } = useI18n({ useScope: "global" });
const snackbarStore = useSnackbarStore();
const drawerStore = useDrawerStore();
const sessionStore = useSessionStore();
const route = useRoute();

const busy = ref(false);

// set when coming back from a failed sign-in (`?error`), which is not retried at once since that would loop
const failed = ref(!!route.query.error);

const signInWithAuthorizationServer = async () => {
  busy.value = true;

  try {
    await sessionStore.signInWithAuthorizationServer(
      getReturnPath(route.query.returnPath),
    );
  } catch (error: any) {
    busy.value = false;
    failed.value = true;

    snackbarStore.add({
      message: t("exceptions.sign-in-failed", { reason: error.toString() }),
      type: "error",
    });
  }
};

onMounted(async () => {
  drawerStore.showNavigationDrawer = false;
  drawerStore.showProfileDrawer = false;

  if (!configuration.isOk()) {
    return;
  }

  sessionStore.signOut();

  // straight on to the authorization server, unless coming back from a failed sign-in (which would loop)
  if (!route.query.error) {
    await signInWithAuthorizationServer();
  }
});
</script>
