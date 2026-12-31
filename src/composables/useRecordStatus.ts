import axios, { type AxiosInstance } from "axios";
import { waitUntil } from "@/composables/waitUntil";
import { useSnackbarStore } from "@/stores/snackbar";

type Options = {
  // The API that has the endpoints, e.g. `accessApi`.
  api: AxiosInstance;
  // The path of the endpoints, e.g. `v1/clients`, which has `/{id}` and `/{id}/status`.
  path: string;
};

// Changes the status of a record in a list, once the change has been processed.
export function useRecordStatus({ api, path }: Options) {
  const snackbarStore = useSnackbarStore();

  const setStatus = async (item: { id: string; status?: number }, status: number) => {
    const response = await api.patch(`${path}/${item.id}/status`, { status });

    // the api interceptor returns, rather than throws, the error of a session that has expired
    if (axios.isAxiosError(response)) {
      return;
    }

    const isProcessed = async () => (await api.get(`${path}/${item.id}`)).data?.status === status;

    if (await waitUntil(isProcessed)) {
      item.status = status;
    } else {
      snackbarStore.requestSent();
    }
  };

  return { setStatus };
}
