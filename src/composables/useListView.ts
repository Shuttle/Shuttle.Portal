import type { Component } from "vue";

// A value that may be shown by any of the views of a list; it has the same shape as a header of a `v-data-table`.
export type ListField = {
  // Required when the value is not the name of a property.
  key?: string;
  title?: string;
  value?: string | ((item: any) => unknown);
  // The names of other properties that the slot of the field shows, which are then also searched.
  searchValues?: string[];
  // Shown on a card even when there is no value, e.g. for a slot with a switch.
  showEmpty?: boolean;
  [option: string]: unknown;
};

// A way to show the items of a list.  The component receives the `items` and `fields` along with the `options` as its props,
// and may render the `item.{field key}` and `item-actions` slots.
export type ListViewDefinition = {
  key: string;
  label: string;
  icon: string;
  component: Component;
  // Not available on a phone, e.g. for a table, unless there is no other view.
  hideOnMobile?: boolean;
  options?: Record<string, unknown>;
};

export function getListFieldKey(field: ListField): string {
  return field.key ?? (typeof field.value === "string" ? field.value : "");
}

export function getListFieldValue(
  item: Record<string, any>,
  field: ListField,
): unknown {
  return typeof field.value === "function"
    ? field.value(item)
    : item[field.value ?? getListFieldKey(field)];
}
