import { computed, inject, type ComputedRef, type InjectionKey } from "vue";

// Provided by `s-read-only`.
export const readOnlyKey: InjectionKey<ComputedRef<boolean>> =
  Symbol("read-only");

// Whether the data that contains the component is only being viewed.
export function useReadOnly(): ComputedRef<boolean> {
  const isReadOnly = inject(readOnlyKey, undefined);

  return computed(() => !!isReadOnly?.value);
}
