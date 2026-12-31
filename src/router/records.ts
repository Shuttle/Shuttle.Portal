import type { RouteComponent, RouteRecordRaw } from "vue-router";
import type { RequiredPermissions } from "@/portal";

type Component = () => Promise<RouteComponent | { default: RouteComponent }>;

type RecordSection = {
  // the path of the section, e.g. `sign-in-methods`
  path: string;
  component: Component;
  // required in addition to those of the record, e.g. when the endpoints of the section have permissions of their own
  permissions?: { View?: RequiredPermissions; Manage?: RequiredPermissions };
  // there is nothing to view, e.g. since the section only has an action
  isManageOnly?: boolean;
  // the props of the component, e.g. when it is used by more than one section
  props?: Record<string, unknown>;
};

type RecordRoutes = {
  // the singular name of the record, e.g. `identity`, which starts the names of the routes
  name: string;
  component: Component;
  // a record without `Manage` can only be viewed
  permissions: { View: RequiredPermissions; Manage?: RequiredPermissions };
  // the first section is the one that is opened when there is none in the address
  sections: RecordSection[];
};

export const getRecordRouteName = (name: string, isViewing: boolean) =>
  `${name}-${isViewing ? "view" : "manage"}`;

export const getSectionRouteName = (
  name: string,
  section: string,
  isViewing: boolean,
) => `${name}-${isViewing ? "view-" : ""}${section}`;

// The routes of the sections of a record, which is either changed (e.g. `/identities/{id}/general`) or only viewed
// (e.g. `/identities/{id}/view/general`) by using the same components.
export function getRecordRoutes({
  name,
  component,
  permissions,
  sections,
}: RecordRoutes): RouteRecordRaw[] {
  const getRoute = (isViewing: boolean): RouteRecordRaw => {
    const mode = isViewing ? "View" : "Manage";
    const available = sections.filter(
      (item) => !isViewing || !item.isManageOnly,
    );

    return {
      path: isViewing ? ":id/view" : ":id",
      name: getRecordRouteName(name, isViewing),
      props: true,
      component,
      redirect: (to) => ({
        name: getSectionRouteName(name, available[0]!.path, isViewing),
        params: to.params,
      }),
      meta: { permission: permissions[mode], isViewing },
      children: available.map((item) => ({
        path: item.path,
        name: getSectionRouteName(name, item.path, isViewing),
        component: item.component,
        props: item.props ?? false,
        // the permission of a route replaces that of its parent
        meta: {
          permission: [
            permissions[mode] ?? [],
            item.permissions?.[mode] ?? [],
          ].flat(),
        },
      })),
    };
  };

  return permissions.Manage ? [getRoute(true), getRoute(false)] : [getRoute(true)];
}
