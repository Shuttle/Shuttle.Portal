import { isAxiosError, type AxiosInstance } from "axios";

type Options = {
  api: AxiosInstance;
  // The path of the endpoint, e.g. `v1/roles/download`.
  path: string;
  fileName: string;
};

// Downloads a file with the records that have been selected in a list.
export function useJsonDownload({ api, path, fileName }: Options) {
  return async (ids: string[]) => {
    try {
      const response = await api.post(path, ids, { responseType: "blob" });

      // the api interceptor returns, rather than throws, the error of a session that has expired
      if (isAxiosError(response)) {
        return;
      }

      const url = URL.createObjectURL(new Blob([response.data], { type: "application/json" }));
      const link = document.createElement("a");

      link.href = url;
      link.download = fileName;
      link.click();

      URL.revokeObjectURL(url);
    } catch {
      // the failure has already been reported by the api interceptor
    }
  };
}
