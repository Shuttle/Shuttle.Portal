import { onMounted, ref, type Ref } from "vue";
import { accessApi } from "@/api";
import Permissions from "@/permissions";
import type { Tenant } from "@/portal";
import { useSessionStore } from "@/stores/session";

// All the tenants, to filter by; the tenants in the session are only those that the identity itself belongs to.
export function useTenantOptions() {
  const sessionStore = useSessionStore();
  const available = sessionStore.hasPermission(Permissions.Tenants.View);
  const tenants: Ref<Tenant[]> = ref([]);

  const getName = (id?: string) =>
    tenants.value.find((tenant) => tenant.id === id)?.name ?? "";

  onMounted(async () => {
    if (!available) {
      return;
    }

    try {
      const { data } = await accessApi.post<Tenant[]>("v1/tenants/search", {});

      tenants.value = data ?? [];
    } catch {
      // the failure has already been reported by the api interceptor
    }
  });

  return { available, tenants, getName };
}
