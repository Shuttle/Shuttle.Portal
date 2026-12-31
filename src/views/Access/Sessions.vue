<template>
  <!-- the list is only hidden, so that its filters are still there once a session is closed -->
  <s-list-view v-show="!isManaging" name="sessions" :title="t('sessions')" :list="list" :views="views" :filters="filters">
    <template #actions>
      <v-btn v-if="canManage" :icon="mdiDeleteSweepOutline" size="x-small" :aria-label="t('remove-all')"
        v-tooltip="t('remove-all')" @click="remove()" />
    </template>
    <template #editor-identity="{ specification: spec, set }">
      <v-text-field :model-value="spec.identityNameMatch" :label="t('identity')" autocomplete="off" density="compact"
        variant="solo-filled" flat hide-details clearable autofocus @update:model-value="set('identityNameMatch', $event)" />
    </template>
    <template #editor-application="{ specification: spec, set }">
      <v-text-field :model-value="spec.application" :label="t('application')" autocomplete="off" density="compact"
        variant="solo-filled" flat hide-details clearable autofocus @update:model-value="set('application', $event)" />
    </template>
    <template #item-actions="{ item }">
      <s-strip>
        <s-btn-view :permission="Permissions.Sessions.View" @click="show(item)" />
        <v-btn v-if="canManage" :icon="mdiDelete" size="x-small" v-tooltip="t('remove')" @click.stop="remove(item)" />
      </s-strip>
    </template>
    <template #item.identityName="{ item, value }">
      <div class="flex flex-col py-1">
        <div>{{ value }}</div>
        <div v-if="item.identityDescription" class="text-sm font-normal text-neutral-600 dark:text-neutral-400">
          {{ item.identityDescription }}
        </div>
      </div>
    </template>
  </s-list-view>
  <router-view v-if="isManaging" />
</template>

<script setup lang="ts">
import { computed, onMounted, reactive } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import {
  mdiAccountOutline,
  mdiApplicationOutline,
  mdiCardAccountDetailsOutline,
  mdiDelete,
  mdiDeleteSweepOutline,
  mdiTable,
} from "@mdi/js";
import { accessApi } from "@/api";
import ListCards from "@/components/List/ListCards.vue";
import ListTable from "@/components/List/ListTable.vue";
import { useDateFormatter } from "@/composables/useDateFormatter";
import type { ListFilter } from "@/composables/useListFilters";
import type { ListViewDefinition } from "@/composables/useListView";
import { useRecordRoutes } from "@/composables/useRecordRoutes";
import { useSearchList } from "@/composables/useSearchList";
import Permissions from "@/permissions";
import type { Session, SessionSpecification } from "@/portal";
import { useConfirmationStore } from "@/stores/confirmation";
import { useDrawerStore } from "@/stores/drawer";
import { useSessionStore } from "@/stores/session";

const route = useRoute();
const router = useRouter();
const confirmationStore = useConfirmationStore();
const drawerStore = useDrawerStore();
const sessionStore = useSessionStore();
const { t } = useI18n({ useScope: "global" });
const { getRecordRoute } = useRecordRoutes("session");

const specification = reactive<SessionSpecification>({});

const filters: ListFilter[] = [
  {
    key: "identity",
    label: t("identity"),
    icon: mdiAccountOutline,
    fields: ["identityNameMatch"],
    describe: (spec) => spec.identityNameMatch,
  },
  {
    key: "application",
    label: t("application"),
    icon: mdiApplicationOutline,
    fields: ["application"],
    describe: (spec) => spec.application,
  },
];

const views: ListViewDefinition[] = [
  {
    key: "table",
    label: t("table"),
    icon: mdiTable,
    component: ListTable,
    hideOnMobile: true,
  },
  {
    key: "cards",
    label: t("cards"),
    icon: mdiCardAccountDetailsOutline,
    component: ListCards,
    options: { titleKey: "identityName" },
  },
];

const list = useSearchList<Session>({
  api: accessApi,
  path: "v1/sessions/search",
  specification,
  headers: [
    {
      title: t("identity"),
      value: "identityName",
      searchValues: ["identityDescription"],
    },
    {
      title: t("date-registered"),
      key: "dateRegistered",
      value: (item: Session) => useDateFormatter(item.dateRegistered).dateTimeMilliseconds(),
    },
    {
      title: t("expiry-date"),
      key: "expiryDate",
      value: (item: Session) => useDateFormatter(item.expiryDate).dateTimeMilliseconds(),
    },
  ],
});

const { busy, refresh } = list;

const isManaging = computed(() => !!route.params.id);

const canManage = computed(() => sessionStore.hasPermission(Permissions.Sessions.Manage));

const show = (item: Session) => {
  const to = getRecordRoute(item.id, true);

  if (to) {
    router.push(to);
  }
};

// removes every session when there is no item
const remove = async (item?: Session) => {
  if (!(await confirmationStore.show({ messageKey: "_confirmation.remove" })).confirmed) {
    return;
  }

  busy.value = true;

  try {
    await accessApi.delete(item ? `v1/sessions/${item.id}` : "v1/sessions");
  } catch {
    // the failure has already been reported by the api interceptor
  } finally {
    await refresh();
  }
};

onMounted(() => {
  drawerStore.initialize({
    refresh,
    parentPath: "/sessions",
  });

  refresh();
});
</script>
