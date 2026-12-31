<template>
  <div
    class="flex flex-row align-middle items-start font-semibold text-xl w-full cursor-default"
    :class="getClasses()"
  >
    <div class="grow">
      <div>{{ props.title }}</div>
      <div
        v-if="props.description"
        class="text-sm font-normal text-neutral-600 dark:text-neutral-400"
      >
        {{ props.description }}
      </div>
    </div>
    <v-btn
      v-if="canClose"
      :icon="mdiClose"
      @click.stop="click"
      size="x-small"
      flat
    ></v-btn>
  </div>
</template>

<script setup lang="ts">
import type { FormTitle } from "@/portal";
import { useRouter } from "vue-router";
import { useDrawerStore } from "@/stores/drawer";
import { mdiClose } from "@mdi/js";

const router = useRouter();
const props = defineProps<FormTitle>();

const canClose = props.closeDrawer || props.closePath || props.closeClick;

const getClasses = () => {
  switch (props.type) {
    case "page": {
      return "";
    }
    case "borderless": {
      return "pb-2 mb-4 border-0";
    }
    default: {
      return "pb-2 mb-4 border-b-1 border-b-solid border-b-neutral-200 dark:border-b-neutral-500";
    }
  }
};

const click = () => {
  if (props.closeDrawer) {
    useDrawerStore().close(false);
    return;
  }

  if (props.closePath) {
    router.push(props.closePath);
    return;
  }

  if (props.closeClick) {
    props.closeClick();
  }
};
</script>
