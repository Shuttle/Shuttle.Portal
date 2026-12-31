import { computed } from "vue";

// A filter of a list view, which is shown as a chip with an editor in the `editor-{key}` slot.
export type ListFilter = {
  key: string;
  label: string;
  icon?: string;
  // The names of the properties of the specification that the filter sets.
  fields: string[];
  // Always shown, rather than only once it has been added.
  standard?: boolean;
  // Date range editors need a wider menu so that the presets and "Clear" fit on one line.
  wide?: boolean;
  describe?: (specification: Record<string, any>) => string | undefined;
};

export type ListFilterPreset = {
  key: string;
  label: string;
  icon?: string;
  active: (specification: Record<string, any>) => boolean;
  apply: (specification: Record<string, any>) => void;
};

export function isEmptyFilterValue(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    value === "" ||
    (Array.isArray(value) && value.length === 0)
  );
}

export function useListFilters(
  specification: Record<string, any>,
  // The names of the properties that are not filters, such as the maximum number of rows.
  keepKeys: string[] = [],
) {
  const getFilterKeys = () =>
    Object.keys(specification).filter((key) => !keepKeys.includes(key));

  const hasFilters = computed(() =>
    getFilterKeys().some((key) => !isEmptyFilterValue(specification[key])),
  );

  const clearFilters = () => {
    getFilterKeys().forEach((key) => {
      delete specification[key];
    });
  };

  return { hasFilters, clearFilters };
}
