import { ref } from "vue";

// Runs one action at a time, and keeps the message of an error so that it can be shown with the form.
export function useAction() {
  const busy = ref(false);
  const error = ref("");

  const run = async (action: () => Promise<void>) => {
    if (busy.value) {
      return;
    }

    busy.value = true;
    error.value = "";

    try {
      await action();
    } catch (exception) {
      error.value =
        exception instanceof Error ? exception.message : String(exception);
    } finally {
      busy.value = false;
    }
  };

  return { busy, error, run };
}
