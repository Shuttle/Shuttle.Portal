import { onMounted } from "vue";
import { onBeforeRouteLeave, onBeforeRouteUpdate } from "vue-router";
import {
  useRecord,
  type RecordChange,
} from "@/composables/useRecordManagement";
import type { ValidationComposable } from "@/composables/useValidation";
import { useConfirmationStore } from "@/stores/confirmation";

type Options<T> = {
  // Identifies the form, to confirm that it may be left when it has been changed.
  name: string;
  state: Record<string, any>;
  validation?: ValidationComposable;
  // The requests that save the state, and whether a record that has been loaded has it; nothing is saved without requests.
  getChange: () => RecordChange<T>;
  // Called once the record has the changes, to show its values.
  saved?: () => void;
};

// The state of a form, in a section of a record that is being managed.
export function useRecordForm<T>({
  name,
  state,
  validation,
  getChange,
  saved,
}: Options<T>) {
  const confirmationStore = useConfirmationStore();
  const { busy, change, isChangeable } = useRecord<T>();

  const watchChanges = () => {
    if (isChangeable.value) {
      confirmationStore.addConfirmationState(name, state);
    }
  };

  const submit = async () => {
    if ((await validation?.errors())?.length || busy.value) {
      return;
    }

    const request = getChange();

    if (!request.requests.length) {
      return;
    }

    const result = await change(request);

    if (result === "failed") {
      return;
    }

    // the values that were entered are kept while the record does not have them yet
    if (result === "applied") {
      saved?.();
    }

    watchChanges();
  };

  onMounted(watchChanges);

  // changes that have not been saved are only discarded once that has been confirmed
  onBeforeRouteLeave(() => confirmationStore.confirmClose());
  onBeforeRouteUpdate(() => confirmationStore.confirmClose());

  return { busy, submit };
}
