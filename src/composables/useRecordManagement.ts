import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";
import {
  computed,
  inject,
  onScopeDispose,
  provide,
  ref,
  watch,
  type ComputedRef,
  type InjectionKey,
  type Ref,
} from "vue";
import { useI18n } from "vue-i18n";
import { useRoute } from "vue-router";
import { waitUntil } from "@/composables/waitUntil";
import { useDrawerStore } from "@/stores/drawer";
import { useSnackbarStore } from "@/stores/snackbar";

// A request to a path of the record, e.g. `/name`.
export type RecordRequest = {
  method: "delete" | "patch" | "post" | "put";
  path: string;
  data?: unknown;
  params?: AxiosRequestConfig["params"];
};

export type RecordChange<T> = {
  // Sent one after the other.
  requests: RecordRequest[];
  // Whether the record that has been loaded has the change.  An API that accepts a request (202) processes it later, so the
  // record is loaded until it does; without this the record is loaded once.
  isApplied?: (record: T) => boolean;
  // Shown instead of "saved".
  message?: string;
};

// `accepted` when the change has been requested, but is not part of the record yet.
export type RecordChangeResult = "applied" | "accepted" | "failed";

type RecordManagement<T> = {
  record: Ref<T | undefined>;
  busy: Ref<boolean>;
  // The record is only shown, and nothing can be changed.
  isViewing: ComputedRef<boolean>;
  isChangeable: ComputedRef<boolean>;
  // Loads the record, along with the list.
  refresh: () => Promise<void>;
  change: (change: RecordChange<T>) => Promise<RecordChangeResult>;
};

type Options<T> = {
  // The API that has the endpoints, e.g. `accessApi`.
  api: AxiosInstance;
  // The path of the endpoints, e.g. `v1/identities`.
  path: string;
  id: () => string;
  // Loads the record when there is no endpoint that returns a single record at the path, e.g. by using a search.
  find?: (id: string) => Promise<T | undefined>;
};

const recordKey: InjectionKey<RecordManagement<any>> = Symbol("record");

// Loads the record that is being managed, e.g. an identity, and shares it with the sections.
export function provideRecord<T>({
  api,
  path,
  id,
  find,
}: Options<T>): RecordManagement<T> {
  const route = useRoute();
  const drawerStore = useDrawerStore();
  const snackbarStore = useSnackbarStore();
  const { t } = useI18n({ useScope: "global" });

  const record = ref() as Ref<T | undefined>;
  const busy = ref(false);

  let isDisposed = false;

  const isViewing = computed(() => !!route.meta.isViewing);
  const isChangeable = computed(() => !isViewing.value);

  // another record may be selected while a request is busy
  const isCurrent = (recordId: string) => !isDisposed && recordId === id();

  // the api interceptor returns, rather than throws, the error of a session that has expired
  const send = async (request: AxiosRequestConfig) => {
    const response = await api.request(request);

    if (axios.isAxiosError(response)) {
      throw response;
    }

    return response;
  };

  const fetch = async (recordId: string) =>
    (find
      ? await find(recordId)
      : (await send({ method: "get", url: `${path}/${recordId}` })).data) as T;

  const load = async () => {
    const recordId = id();

    record.value = undefined;
    busy.value = true;

    try {
      const data = await fetch(recordId);

      if (isCurrent(recordId)) {
        record.value = data;
      }
    } catch {
      // the failure has already been reported by the api interceptor
    } finally {
      if (isCurrent(recordId)) {
        busy.value = false;
      }
    }
  };

  const refresh = async () => {
    const recordId = id();

    try {
      const data = await fetch(recordId);

      if (isCurrent(recordId)) {
        record.value = data;
      }
    } catch {
      // the failure has already been reported by the api interceptor
    }

    await drawerStore.refresh();
  };

  const change = async ({
    requests,
    isApplied = () => true,
    message,
  }: RecordChange<T>): Promise<RecordChangeResult> => {
    if (isViewing.value || busy.value) {
      return "failed";
    }

    const recordId = id();

    let sent = 0;

    busy.value = true;

    try {
      for (const request of requests) {
        await send({
          method: request.method,
          url: `${path}/${recordId}${request.path}`,
          data: request.data,
          params: request.params,
        });

        sent++;
      }

      const applied = await waitUntil(
        async () => {
          const data = await fetch(recordId);

          if (!isApplied(data)) {
            return false;
          }

          if (isCurrent(recordId)) {
            record.value = data;
          }

          return true;
        },
        { isCancelled: () => !isCurrent(recordId) },
      );

      if (applied) {
        snackbarStore.add({ message: message ?? t("saved"), type: "success", timeout: 3000 });
      } else {
        snackbarStore.requestSent();
      }

      return applied ? "applied" : "accepted";
    } catch {
      // the failure has already been reported by the api interceptor
      return "failed";
    } finally {
      if (isCurrent(recordId)) {
        busy.value = false;
      }

      if (sent > 0) {
        await drawerStore.refresh();
      }
    }
  };

  onScopeDispose(() => {
    isDisposed = true;
  });

  watch(id, load, { immediate: true });

  const management = { record, busy, isViewing, isChangeable, refresh, change };

  provide(recordKey, management);

  return management;
}

// The record that is being managed; a section is only shown once it has been loaded.
export function useRecord<T>() {
  const { record, ...management } = inject(recordKey)! as RecordManagement<T>;

  return { ...management, record: computed(() => record.value!) };
}
