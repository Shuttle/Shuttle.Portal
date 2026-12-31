import type { AxiosInstance } from "axios";
import { onScopeDispose, reactive, ref, type Ref } from "vue";
import { waitUntil } from "@/composables/waitUntil";
import type { IdentifierAvailability } from "@/portal";
import { useSnackbarStore } from "@/stores/snackbar";

// Something that may be assigned to a record, e.g. a role to an identity.
export type AssignmentOption = {
  id: string;
  name: string;
  tenantId?: string;
  tenantName?: string;
};

export type Assignment = AssignmentOption & {
  active: boolean;
  // The change has been requested, but has not been processed yet.
  working: boolean;
};

type Options = {
  api: AxiosInstance;
  // The path of the endpoints, e.g. `v1/identities/{id}/roles`, which has `/{id}/status` and `/availability`.  It depends on
  // the item when the endpoints are those of the item, rather than of the record.
  path: string | ((item: Assignment) => string);
  // The id that is sent to the endpoints, when it is not that of the item.
  getId?: (item: Assignment) => string;
  // Called once the changes have been processed.
  changed: () => Promise<void>;
};

// The assigned items first, each group in alphabetical order of name (tenant name as a tie-breaker).
const compare = (a: Assignment, b: Assignment) =>
  Number(b.active) - Number(a.active) ||
  a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) ||
  (a.tenantName ?? "").localeCompare(b.tenantName ?? "", undefined, {
    sensitivity: "base",
  });

// Assigns items to a record, one at a time.  The items are only sorted when they are loaded, so that an item does not move
// when it is changed.
export function useAssignments({
  api,
  path,
  getId = (item) => item.id,
  changed,
}: Options) {
  const snackbarStore = useSnackbarStore();

  const assignments: Ref<Assignment[]> = ref([]);

  let isDisposed = false;

  const getPath = (item: Assignment) =>
    typeof path === "string" ? path : path(item);

  const setAssignments = (
    assigned: AssignmentOption[],
    available: AssignmentOption[] = [],
  ) => {
    assignments.value = [
      ...assigned.map((item) => ({ ...item, active: true })),
      ...available
        .filter((item) => !assigned.some((other) => other.id === item.id))
        .map((item) => ({ ...item, active: false })),
    ]
      .map((item) => reactive({ ...item, working: false }))
      .sort(compare);
  };

  const isProcessed = async (item: Assignment) => {
    const { data } = await api.post<IdentifierAvailability[]>(
      `${getPath(item)}/availability`,
      { values: [getId(item)] },
    );

    return data.some(
      (availability) =>
        availability.id === getId(item) && availability.active === item.active,
    );
  };

  const assign = async (item: Assignment, active: boolean) => {
    if (item.working) {
      snackbarStore.working();
      return;
    }

    item.active = active;
    item.working = true;

    try {
      await api.patch(`${getPath(item)}/${getId(item)}/status`, { active });
    } catch {
      // the failure has already been reported by the api interceptor
      item.active = !active;
      item.working = false;
      return;
    }

    try {
      const processed = await waitUntil(() => isProcessed(item), {
        attempts: 30,
        interval: 1000,
        isCancelled: () => isDisposed,
      });

      if (!processed && !isDisposed) {
        snackbarStore.requestSent();
      }
    } catch {
      // the failure has already been reported by the api interceptor
    } finally {
      item.working = false;
    }

    if (!assignments.value.some((other) => other.working)) {
      await changed();
    }
  };

  onScopeDispose(() => {
    isDisposed = true;
  });

  return { assignments, setAssignments, assign };
}
