import axios, { type AxiosInstance } from "axios";
import { useSnackbarStore } from "@/stores/snackbar";
import { useSessionStore } from "@/stores/session";
import { useRecallStore } from "@/stores/recall";
import configuration from "./configuration";
import router from "./router";

const configure = (
  name: string,
  api: AxiosInstance,
  { attachTenantHeader }: { attachTenantHeader: boolean },
): AxiosInstance => {
  api.interceptors.request.use(function (config) {
    const sessionStore = useSessionStore();

    if (sessionStore.isAuthenticated) {
      config.headers["Authorization"] = sessionStore.authorizationHeader;

      if (attachTenantHeader) {
        config.headers["Shuttle-Access-Tenant-Id"] = `${sessionStore.tenantId}`;
      }
    }

    return config;
  });

  api.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        // the session has expired or was removed: sign in again and return to where the user was
        useSessionStore().signOut();

        const current = router.currentRoute.value;

        if (current.name !== "sign-in") {
          router.push({
            name: "sign-in",
            query: { returnPath: current.fullPath },
          });
        }

        return Promise.reject(error);
      }

      const snackbarStore = useSnackbarStore();

      snackbarStore.add({
        message:
          error.response?.data ||
          error.response?.statusText ||
          `${name}: (unknown communication/network error)`,
        type: "error",
      });

      return Promise.reject(error);
    },
  );

  return api;
};

const abacusApi = configure(
  "Abacus",
  axios.create({ baseURL: configuration.getAbacusUrl() }),
  { attachTenantHeader: false },
);

const accessApi = configure(
  "Access",
  axios.create({ baseURL: configuration.getAccessUrl() }),
  { attachTenantHeader: true },
);

const recallApi = configure(
  "Recall",
  axios.create({ baseURL: configuration.getRecallUrl() }),
  { attachTenantHeader: false },
);

recallApi.interceptors.request.use((config) => {
  const recallStore = useRecallStore();

  if (recallStore.name) {
    config.headers["Shuttle-Recall-Event-Store"] = recallStore.name;
  }

  return config;
});

const schedulingApi = configure(
  "Scheduling",
  axios.create({ baseURL: configuration.getSchedulingUrl() }),
  { attachTenantHeader: false },
);

const workflowApi = configure(
  "Workflow",
  axios.create({ baseURL: configuration.getWorkflowUrl() }),
  { attachTenantHeader: false },
);

export { abacusApi, accessApi, recallApi, schedulingApi, workflowApi };
