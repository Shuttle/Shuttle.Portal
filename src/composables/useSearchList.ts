import type { AxiosInstance } from "axios";
import { ref, type Ref } from "vue";
import { useFindInResults } from "@/composables/useFindInResults";
import { useListFilters } from "@/composables/useListFilters";
import { useSecureTableHeaders } from "@/composables/useSecureTableHeaders";

type Options<T> = {
  // The API that has the endpoint, e.g. `accessApi`.
  api: AxiosInstance;
  // The path of the endpoint, e.g. `v1/identities/search`.
  path: string;
  // Only contains the values that are filters, since all of them are removed when the filters are cleared.
  specification: Record<string, any>;
  headers: any[];
  // Values that are always part of the request, without being shown as a filter.
  fixed?: Record<string, unknown>;
  // The name of the property of the specification that limits the rows, when the endpoint has one, e.g. `maximumRows`.
  maximumRowsKey?: string;
  // Returns the items of a response that is not a list.
  getItems?: (data: any) => T[];
};

// The state of a page that lists the results of a search.
export function useSearchList<T extends Record<string, any>>({
  api,
  path,
  specification,
  headers: fields,
  fixed,
  maximumRowsKey,
  getItems = (data) => data ?? [],
}: Options<T>) {
  const busy = ref(false);
  const items = ref([]) as Ref<T[]>;
  const headers = useSecureTableHeaders(fields);

  const { search, displayedItems } = useFindInResults(items, headers);
  const { hasFilters, clearFilters } = useListFilters(
    specification,
    maximumRowsKey ? [maximumRowsKey] : [],
  );

  let latestRequest = 0;

  const refresh = async () => {
    const request = ++latestRequest;

    busy.value = true;

    try {
      const response = await api.post(path, { ...specification, ...fixed });

      // Filters are applied as they change, so a slower, earlier response should not replace a later one.
      if (request === latestRequest) {
        items.value = getItems(response?.data);
      }
    } catch {
      // the failure has already been reported by the api interceptor
    } finally {
      if (request === latestRequest) {
        busy.value = false;
      }
    }
  };

  return {
    specification,
    maximumRowsKey,
    busy,
    items,
    search,
    headers,
    displayedItems,
    hasFilters,
    clearFilters,
    refresh,
  };
}

export type SearchList = ReturnType<typeof useSearchList<any>>;
