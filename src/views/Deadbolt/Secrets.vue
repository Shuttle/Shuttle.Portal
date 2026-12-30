<template>
  <s-container
    v-if="deadboltStore.status !== 'unlocked'"
    size="medium"
    show-border
  >
    <s-title :title="title" />
    <v-alert
      v-if="error"
      type="error"
      variant="tonal"
      class="mb-4"
      :text="error"
    />
    <v-progress-linear v-if="busy" indeterminate />
    <v-btn v-else-if="!deadboltStore.status" variant="tonal" @click="refresh">{{
      t("refresh")
    }}</v-btn>
    <VaultKeys v-if="deadboltStore.status === 'uninitialized'" mode="setup" />
    <template v-if="deadboltStore.status === 'locked'">
      <VaultKeys v-if="recovering" mode="recover">
        <template #actions>
          <v-btn variant="text" @click="recovering = false">{{
            t("cancel")
          }}</v-btn>
        </template>
      </VaultKeys>
      <VaultUnlock v-else @forgotten="recovering = true" />
    </template>
  </s-container>
  <v-card v-else flat>
    <v-card-title class="sv-card-title">
      <s-title :title="t('secrets')" />
      <s-strip>
        <v-btn
          :prepend-icon="mdiLockOutline"
          variant="tonal"
          size="small"
          @click="deadboltStore.lock()"
          >{{ t("lock") }}</v-btn
        >
        <v-btn
          :prepend-icon="mdiKeyChange"
          variant="tonal"
          size="small"
          @click="router.push({ name: 'deadbolt-master-password' })"
          >{{ t("change-master-password") }}</v-btn
        >
      </s-strip>
    </v-card-title>
    <v-divider></v-divider>
    <v-alert
      v-if="error"
      type="error"
      variant="tonal"
      class="mb-4"
      :text="error"
    />
    <s-find-in-results
      v-model="search"
      :count="displayedItems.length"
      :total="secrets.length"
    />
    <s-data-table
      :items="displayedItems"
      :headers="headers"
      :sort-by="sortBy"
      :mobile="null"
      mobile-breakpoint="md"
      :loading="busy"
    >
      <template v-slot:header.action="">
        <s-strip>
          <s-btn-add @click="show()"></s-btn-add>
        </s-strip>
      </template>
      <template v-slot:item.action="{ item }">
        <s-strip>
          <s-btn-edit @click="show(item)" />
          <v-btn
            :icon="copiedId === item.id ? mdiCheck : mdiContentCopy"
            size="x-small"
            v-tooltip="t(copiedId === item.id ? 'copied' : 'copy-password')"
            :aria-label="t('copy-password')"
            @click.stop="copy(item)"
          />
          <v-btn
            :icon="mdiDelete"
            size="x-small"
            v-tooltip="t('remove')"
            :aria-label="t('remove')"
            @click.stop="remove(item)"
          />
        </s-strip>
      </template>
    </s-data-table>
  </v-card>
  <s-drawer></s-drawer>
</template>

<script setup lang="ts">
import {
  mdiCheck,
  mdiContentCopy,
  mdiDelete,
  mdiKeyChange,
  mdiLockOutline,
} from "@mdi/js";
import { storeToRefs } from "pinia";
import { computed, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import { useAction } from "@/composables/useAction";
import { useFindInResults } from "@/composables/useFindInResults";
import type { SecretSummary } from "@/deadbolt/core/vault";
import { useConfirmationStore } from "@/stores/confirmation";
import { useDrawerStore } from "@/stores/drawer";
import { useDeadboltStore } from "@/stores/deadbolt";
import VaultKeys from "./VaultKeys.vue";
import VaultUnlock from "./VaultUnlock.vue";

const { t } = useI18n({ useScope: "global" });
const route = useRoute();
const router = useRouter();
const confirmationStore = useConfirmationStore();
const drawerStore = useDrawerStore();
const deadboltStore = useDeadboltStore();
const { secrets } = storeToRefs(deadboltStore);
const { busy, error, run } = useAction();

const recovering = ref(false);
const copiedId = ref<string>();

const title = computed(() => {
  switch (deadboltStore.status) {
    case "uninitialized": {
      return t("set-up-vault");
    }
    case "locked": {
      return t(recovering.value ? "recover-vault" : "unlock-vault");
    }
    default: {
      return t("deadbolt");
    }
  }
});

const sortBy = [{ key: "name", order: "asc" as const }];

const headers = [
  {
    title: "",
    value: "action",
    sortable: false,
    filterable: false,
    headerProps: { class: "w-1" },
  },
  { title: t("name"), value: "name" },
  { title: t("site"), value: "origin" },
  { title: t("username"), value: "username" },
];

const { search, displayedItems } = useFindInResults(secrets, headers);

const refresh = () => run(deadboltStore.refresh);

const show = (item?: SecretSummary) => {
  router.push({ name: "deadbolt-secret", params: { id: item?.id } });
};

const copy = (item: SecretSummary) =>
  run(async () => {
    const { password } = await deadboltStore.getSecret(item.id);

    await navigator.clipboard.writeText(password);

    copiedId.value = item.id;
    setTimeout(() => (copiedId.value = undefined), 2000);
  });

const remove = async (item: SecretSummary) => {
  if (
    !(await confirmationStore.show({ messageKey: "_confirmation.remove" }))
      .confirmed
  ) {
    return;
  }

  await run(() => deadboltStore.removeSecret(item.id));
};

// the drawer shows a decrypted secret, so it closes when the vault locks
watch(
  () => deadboltStore.status,
  (status) => {
    recovering.value = false;

    if (status !== "unlocked") {
      search.value = "";

      if (
        route.name === "deadbolt-secret" ||
        route.name === "deadbolt-master-password"
      ) {
        router.replace({ name: "deadbolt-secrets" });
      }
    }
  },
  { immediate: true },
);

onMounted(() => {
  drawerStore.initialize({
    refresh: deadboltStore.refresh,
    parentPath: "/deadbolt/secrets",
  });

  refresh();
});
</script>
