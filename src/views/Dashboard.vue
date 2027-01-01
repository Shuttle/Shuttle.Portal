<template>
  <div>
    <div class="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2 p-2">
      <div v-for="item in items" :key="item.route"
        class="group flex flex-row items-center gap-3 border border-solid rounded-lg p-3"
        :class="canNavigate(item) ? 'cursor-pointer hover:bg-[rgb(var(--v-theme-primary--hover))] active:bg-[rgb(var(--v-theme-primary--active))]' : ''"
        @click="canNavigate(item) && click(item)">
        <div
          class="flex items-center justify-center shrink-0 w-10 h-10 rounded-lg bg-[rgba(var(--v-theme-primary--hover),0.15)]"
          :class="canNavigate(item) ? 'group-hover:bg-[rgba(var(--v-theme-primary-text--hover),0.2)]' : ''">
          <v-icon :icon="item.svg"
            class="text-[rgb(var(--v-theme-primary--hover))]"
            :class="canNavigate(item) ? 'group-hover:text-[rgb(var(--v-theme-primary-text--hover))]' : ''"></v-icon>
        </div>
        <div class="flex flex-col min-w-0">
          <div class="text-2xl font-bold leading-tight"
            :class="canNavigate(item) ? 'group-hover:text-[rgb(var(--v-theme-primary-text--hover))]' : ''">
            {{ item.value }}
          </div>
          <div class="text-sm opacity-70 truncate"
            :class="canNavigate(item) ? 'group-hover:text-[rgb(var(--v-theme-primary-text--hover))] group-hover:opacity-100' : ''">
            {{ item.title }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DashboardItem } from "@/portal";
import { accessApi } from "@/api";
import configuration from "@/configuration";
import Permissions from "@/permissions";
import { useSessionStore } from "@/stores/session";
import {
  mdiAccount,
  mdiAccountGroup,
  mdiBadgeAccount,
  mdiDomain,
  mdiShield,
} from "@mdi/js";
import { onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";

const { t } = useI18n({ useScope: "global" });
const router = useRouter();
const sessionStore = useSessionStore();

const items = ref<DashboardItem[]>([]);

const canNavigate = (item: DashboardItem) =>
  sessionStore.hasPermission(item.permission);

const click = (item: DashboardItem) => {
  router.push({ name: item.route });
};

const addItem = (
  title: string,
  value: number,
  route: string,
  svg: string,
  permission: string,
) => {
  items.value.push({
    title: title,
    value: value,
    route: route,
    svg: svg,
    permission: permission,
  });
};

const refresh = async () => {
  if (!configuration.isAccessAvailable()) {
    return;
  }

  try {
    const response = await accessApi.get("v1/statistics/dashboard");

    addItem(
      t("permissions"),
      response.data.permissionCount,
      "permissions",
      mdiShield,
      Permissions.Permissions.View,
    );
    addItem(
      t("identities"),
      response.data.identityCount,
      "identities",
      mdiAccount,
      Permissions.Identities.View,
    );
    addItem(
      t("roles"),
      response.data.roleCount,
      "roles",
      mdiAccountGroup,
      Permissions.Roles.View,
    );
    addItem(
      t("sessions"),
      response.data.sessionCount,
      "sessions",
      mdiBadgeAccount,
      Permissions.Sessions.View,
    );
    addItem(
      t("tenants"),
      response.data.tenantCount,
      "tenants",
      mdiDomain,
      Permissions.Tenants.View,
    );
  } catch {
    // the failure has already been reported by the api interceptor
  }
};

onMounted(() => {
  refresh();
});
</script>
