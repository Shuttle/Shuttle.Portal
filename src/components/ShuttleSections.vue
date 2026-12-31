<template>
  <div class="flex gap-4" :class="mdAndUp ? 'flex-row items-start' : 'flex-col'">
    <v-list v-if="mdAndUp" nav density="compact" prepend-gap="16" color="primary" class="w-56 flex-none p-0"
      :aria-label="props.label">
      <v-list-item v-for="item in permittedItems" :key="item.title" :prepend-icon="item.icon" :title="item.title"
        :to="item.to" rounded="lg" />
    </v-list>
    <!-- there is no room for the list next to the section on a narrow screen -->
    <v-tabs v-else density="compact" color="primary" show-arrows :aria-label="props.label">
      <v-tab v-for="item in permittedItems" :key="item.title" :prepend-icon="item.icon" :to="item.to">{{ item.title }}
      </v-tab>
    </v-tabs>
    <div class="grow min-w-0 w-full">
      <slot></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRouter, type RouteLocationRaw } from "vue-router";
import { useDisplay } from "vuetify";
import type { RequiredPermissions } from "@/portal";
import { useSessionStore } from "@/stores/session";

export type SectionItem = {
  title: string;
  icon: string;
  to: RouteLocationRaw;
};

// The navigation between the sections of a single record, e.g. an identity, where each section is a route of its own that is
// shown in the slot.  A section is only listed when the session has the permissions that its route requires.
const props = defineProps<{
  items: SectionItem[];
  label?: string;
}>();

const router = useRouter();
const sessionStore = useSessionStore();
const { mdAndUp } = useDisplay();

const permittedItems = computed(() =>
  props.items.filter((item) =>
    sessionStore.hasPermissions(router.resolve(item.to).meta.permission as RequiredPermissions | undefined),
  ),
);
</script>
