import { onMounted, onScopeDispose, ref } from "vue";
import type { ValidationComposable } from "@/composables/useValidation";
import { useConfirmationStore } from "@/stores/confirmation";
import { useDrawerStore } from "@/stores/drawer";
import { useSnackbarStore } from "@/stores/snackbar";

type Options = {
  // Identifies the form, to confirm that it may be closed when it has been changed.
  name: string;
  state: Record<string, any>;
  validation: ValidationComposable;
  // Sends the request.
  register: () => Promise<unknown>;
  // Continues with the new record; the drawer is closed when it returns `false`, or has been left out.
  registered?: (isCancelled: () => boolean) => Promise<boolean>;
};

// The state of a form, in the drawer of a list, that registers a new record.
export function useDrawerForm({
  name,
  state,
  validation,
  register,
  registered,
}: Options) {
  const confirmationStore = useConfirmationStore();
  const drawerStore = useDrawerStore();

  const busy = ref(false);

  let isDisposed = false;

  const submit = async () => {
    if ((await validation.errors()).length || busy.value) {
      return;
    }

    busy.value = true;

    try {
      await register();

      confirmationStore.removeConfirmationItem(name);
      useSnackbarStore().requestSent();

      if (await registered?.(() => isDisposed)) {
        await drawerStore.refresh();
      } else if (!isDisposed) {
        // the drawer may have been closed in the meantime
        await drawerStore.close();
      }
    } catch {
      // the failure has already been reported by the api interceptor
    } finally {
      busy.value = false;
    }
  };

  onScopeDispose(() => {
    isDisposed = true;
  });

  onMounted(() => confirmationStore.addConfirmationState(name, state));

  return { busy, submit };
}
