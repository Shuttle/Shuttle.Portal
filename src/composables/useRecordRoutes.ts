import { computed } from "vue";
import { useRoute, useRouter, type RouteLocationRaw } from "vue-router";
import type { RequiredPermissions } from "@/portal";
import { getRecordRouteName, getSectionRouteName } from "@/router/records";
import { useSessionStore } from "@/stores/session";

// The routes of a record, by its singular name, e.g. `identity`.
export function useRecordRoutes(name: string) {
  const route = useRoute();
  const router = useRouter();
  const sessionStore = useSessionStore();

  const isViewing = computed(() => !!route.meta.isViewing);

  // A section of a record; one that is being viewed only leads to others that are being viewed.
  const getSectionRoute = (section: string, id: string): RouteLocationRaw => ({
    name: getSectionRouteName(name, section, isViewing.value),
    params: { id },
  });

  // The first section that the session has the permissions for, to open a record from a list; `undefined` when there is none.
  const getRecordRoute = (
    id: string,
    isViewing: boolean,
  ): RouteLocationRaw | undefined => {
    const recordName = getRecordRouteName(name, isViewing);

    if (!router.hasRoute(recordName)) {
      return undefined;
    }

    const section = router
      .resolve({ name: recordName, params: { id } })
      .matched.at(-1)
      ?.children.find((item) =>
        sessionStore.hasPermissions(
          item.meta?.permission as RequiredPermissions | undefined,
        ),
      );

    return section && { name: section.name!, params: { id } };
  };

  return { isViewing, getSectionRoute, getRecordRoute };
}
