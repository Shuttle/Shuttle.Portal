import type { RouteRecordRaw } from "vue-router";
import { createRouter, createWebHistory } from "vue-router";
import { useSessionStore } from "@/stores/session";
import { useSnackbarStore } from "@/stores/snackbar";
import Permissions, { getRegisterPermission } from "../permissions";
import type { RequiredPermissions } from "@/portal";
import { i18n } from "@/i18n";
import { getRecordRoutes } from "./records";
import Dashboard from "../views/Dashboard.vue";

const routes: Array<RouteRecordRaw> = [
  {
    path: "",
    component: Dashboard,
  },
  {
    path: "/",
    component: Dashboard,
  },
  {
    path: "/dashboard",
    name: "dashboard",
    component: Dashboard,
  },
  {
    path: "/identities",
    name: "identities",
    component: () => import("../views/Access/Identities.vue"),
    meta: {
      permission: Permissions.Identities.View,
    },
    children: [
      {
        path: "identity",
        name: "identity",
        component: () => import("../views/Access/Identity.vue"),
        meta: {
          permission: getRegisterPermission(Permissions.Identities),
        },
      },
      ...getRecordRoutes({
        name: "identity",
        component: () => import("../views/Access/IdentityManagement.vue"),
        permissions: {
          View: Permissions.Identities.View,
          // roles can be assigned from within any tenant, whereas everything else requires the system tenant
          Manage: { tenantPermission: Permissions.Identities.Manage },
        },
        sections: [
          {
            path: "general",
            component: () => import("../views/Access/IdentityGeneral.vue"),
            permissions: { Manage: Permissions.Identities.Manage },
          },
          {
            path: "names",
            component: () => import("../views/Access/IdentityNames.vue"),
            permissions: { Manage: Permissions.Identities.Manage },
          },
          {
            path: "tenants",
            component: () => import("../views/Access/IdentityTenants.vue"),
            permissions: {
              View: Permissions.Tenants.View,
              Manage: [Permissions.Identities.Manage, Permissions.Tenants.View],
            },
          },
          {
            path: "roles",
            component: () => import("../views/Access/IdentityRoles.vue"),
            permissions: { Manage: Permissions.Roles.View },
          },
          {
            path: "sign-in-methods",
            component: () =>
              import("../views/Access/IdentitySignInMethods.vue"),
            permissions: { Manage: Permissions.Identities.Manage },
          },
          {
            path: "password",
            component: () => import("../views/Access/IdentityPassword.vue"),
            permissions: { Manage: Permissions.Identities.Manage },
            isManageOnly: true,
          },
        ],
      }),
    ],
  },
  {
    path: "/password/:id",
    name: "password",
    props: true,
    component: () => import("../views/Access/Password.vue"),
  },
  {
    path: "/permissions",
    name: "permissions",
    component: () => import("../views/Access/Permissions.vue"),
    meta: {
      permission: Permissions.Permissions.View,
    },
    children: [
      {
        path: "permission",
        name: "permission",
        component: () => import("../views/Access/Permission.vue"),
        meta: {
          permission: getRegisterPermission(Permissions.Permissions),
        },
      },
      {
        path: "permission/upload",
        name: "permission-upload",
        component: () => import("../views/Access/PermissionUpload.vue"),
        meta: {
          permission: getRegisterPermission(Permissions.Permissions),
        },
      },
      ...getRecordRoutes({
        name: "permission",
        component: () => import("../views/Access/PermissionManagement.vue"),
        permissions: {
          View: Permissions.Permissions.View,
          Manage: Permissions.Permissions.Manage,
        },
        sections: [
          {
            path: "general",
            component: () => import("../views/Access/PermissionGeneral.vue"),
          },
        ],
      }),
    ],
  },
  {
    path: "/roles",
    name: "roles",
    component: () => import("../views/Access/Roles.vue"),
    meta: {
      permission: Permissions.Roles.View,
    },
    children: [
      {
        path: "role",
        name: "role",
        component: () => import("../views/Access/Role.vue"),
        meta: {
          permission: getRegisterPermission(Permissions.Roles),
        },
      },
      {
        path: "role/upload",
        name: "role-upload",
        component: () => import("../views/Access/RoleUpload.vue"),
        meta: {
          permission: getRegisterPermission(Permissions.Roles),
        },
      },
      ...getRecordRoutes({
        name: "role",
        component: () => import("../views/Access/RoleManagement.vue"),
        permissions: {
          View: Permissions.Roles.View,
          Manage: Permissions.Roles.Manage,
        },
        // the role that is loaded has its permissions and identities, so viewing these requires nothing else
        sections: [
          {
            path: "general",
            component: () => import("../views/Access/RoleGeneral.vue"),
          },
          {
            path: "permissions",
            component: () => import("../views/Access/RolePermissions.vue"),
            permissions: { Manage: Permissions.Permissions.View },
          },
          {
            path: "identities",
            component: () => import("../views/Access/RoleIdentities.vue"),
            permissions: {
              Manage: [
                Permissions.Identities.View,
                // roles can be assigned from within any tenant
                { tenantPermission: Permissions.Identities.Manage },
              ],
            },
          },
        ],
      }),
    ],
  },
  {
    path: "/clients",
    name: "clients",
    component: () => import("../views/Access/Clients.vue"),
    meta: {
      permission: Permissions.Clients.View,
    },
    children: [
      {
        path: "client",
        name: "client",
        component: () => import("../views/Access/Client.vue"),
        meta: {
          permission: getRegisterPermission(Permissions.Clients),
        },
      },
      ...getRecordRoutes({
        name: "client",
        component: () => import("../views/Access/ClientManagement.vue"),
        permissions: {
          View: Permissions.Clients.View,
          Manage: Permissions.Clients.Manage,
        },
        sections: [
          {
            path: "general",
            component: () => import("../views/Access/ClientGeneral.vue"),
          },
          {
            path: "redirect-uris",
            component: () => import("../views/Access/ClientRedirectUris.vue"),
            props: { type: "redirect-uris" },
          },
          {
            path: "post-logout-redirect-uris",
            component: () => import("../views/Access/ClientRedirectUris.vue"),
            props: { type: "post-logout-redirect-uris" },
          },
          {
            path: "secret",
            component: () => import("../views/Access/ClientSecret.vue"),
            isManageOnly: true,
          },
        ],
      }),
    ],
  },
  {
    path: "/sessions",
    name: "sessions",
    component: () => import("../views/Access/Sessions.vue"),
    meta: {
      permission: Permissions.Sessions.View,
    },
    children: [
      ...getRecordRoutes({
        name: "session",
        component: () => import("../views/Access/SessionManagement.vue"),
        permissions: { View: Permissions.Sessions.View },
        sections: [
          {
            path: "permissions",
            component: () => import("../views/Access/SessionPermissions.vue"),
          },
          {
            path: "tokens",
            component: () => import("../views/Access/SessionTokens.vue"),
          },
        ],
      }),
    ],
  },
  {
    path: "/tenants",
    name: "tenants",
    component: () => import("../views/Access/Tenants.vue"),
    meta: {
      permission: Permissions.Tenants.View,
    },
    children: [
      {
        path: "tenant",
        name: "tenant",
        component: () => import("../views/Access/Tenant.vue"),
        meta: {
          permission: getRegisterPermission(Permissions.Tenants),
        },
      },
      ...getRecordRoutes({
        name: "tenant",
        component: () => import("../views/Access/TenantManagement.vue"),
        permissions: { View: Permissions.Tenants.View },
        sections: [
          {
            path: "general",
            component: () => import("../views/Access/TenantGeneral.vue"),
          },
        ],
      }),
    ],
  },
  {
    path: "/tenant-access-grants",
    name: "tenant-access-grants",
    component: () => import("../views/Access/TenantAccessGrants.vue"),
    meta: {
      permission: Permissions.TenantAccessGrants.View,
    },
    children: [
      ...getRecordRoutes({
        name: "tenant-access-grant",
        component: () => import("../views/Access/TenantAccessGrantManagement.vue"),
        permissions: { View: Permissions.TenantAccessGrants.View },
        sections: [
          {
            path: "general",
            component: () => import("../views/Access/TenantAccessGrantGeneral.vue"),
          },
        ],
      }),
    ],
  },
  {
    path: "/tenant-access-log",
    name: "tenant-access-log",
    component: () => import("../views/Access/TenantAccessLog.vue"),
    meta: {
      permission: Permissions.TenantAccessGrants.View,
    },
    children: [
      ...getRecordRoutes({
        name: "tenant-access-log-entry",
        component: () => import("../views/Access/TenantAccessLogEntryManagement.vue"),
        permissions: { View: Permissions.TenantAccessGrants.View },
        sections: [
          {
            path: "general",
            component: () => import("../views/Access/TenantAccessLogEntryGeneral.vue"),
          },
        ],
      }),
    ],
  },
  {
    path: "/tenant-selection",
    name: "tenant-selection",
    component: () => import("../views/Access/TenantSelection.vue"),
  },
  {
    path: "/event-store-selection",
    name: "event-store-selection",
    component: () => import("../views/Recall/EventStoreSelection.vue"),
  },
  {
    path: "/signin-callback",
    name: "signin-callback",
    component: () => import("../views/Access/SignInCallback.vue"),
  },
  {
    path: "/sign-in",
    name: "sign-in",
    props: true,
    component: () => import("../views/Access/SignIn.vue"),
  },
  {
    path: "/recall/events",
    name: "events",
    meta: { authenticated: true, permission: Permissions.Events.View },
    component: () => import("../views/Recall/Events.vue"),
  },
  {
    path: "/recall/projections",
    name: "projections",
    meta: { authenticated: true, permission: Permissions.Projections.View },
    component: () => import("../views/Recall/Projections.vue"),
  },
  {
    path: "/deadbolt/secrets",
    name: "deadbolt-secrets",
    component: () => import("../views/Deadbolt/Secrets.vue"),
    meta: { authenticated: true },
    children: [
      {
        path: "secret/:id?",
        name: "deadbolt-secret",
        component: () => import("../views/Deadbolt/Secret.vue"),
        props: true,
      },
      {
        path: "master-password",
        name: "deadbolt-master-password",
        component: () => import("../views/Deadbolt/MasterPassword.vue"),
      },
    ],
  },
  {
    path: "/scheduling/schedules",
    name: "schedules",
    component: () => import("../views/Scheduling/Schedules.vue"),
    meta: {
      permission: Permissions.Schedules.View,
    },
    children: [
      {
        path: "schedule/:id?",
        name: "schedule",
        component: () => import("../views/Scheduling/Schedule.vue"),
        props: true,
        meta: {
          permission: Permissions.Schedules.Manage,
        },
      },
    ],
  },
  {
    path: "/workflow/processes/:id/continue/:token",
    name: "workflow-process-continuation",
    component: () => import("../views/Workflow/ProcessContinuation.vue"),
    props: true,
  },
  {
    path: "/workflow/processes",
    name: "workflow-processes",
    component: () => import("../views/Workflow/Processes.vue"),
    meta: {
      permission: Permissions.Workflow.Processes.View,
    },
    children: [
      {
        path: "process/:id?",
        name: "workflow-process",
        component: () => import("../views/Workflow/Process.vue"),
        props: true,
        meta: {
          permission: Permissions.Workflow.Processes.Manage,
        },
      },
      {
        path: "abandon/:id?",
        name: "workflow-process-abandon",
        component: () => import("../views/Workflow/ProcessAbandon.vue"),
        props: true,
        meta: {
          permission: Permissions.Workflow.Processes.Manage,
        },
      },
      {
        path: "process/:processId/message",
        name: "workflow-process-message",
        component: () => import("../views/Workflow/ProcessMessage.vue"),
        props: true,
        meta: {
          permission: Permissions.Workflow.Processes.Manage,
        },
      },
      {
        path: "items/:id?",
        name: "workflow-process-state-items",
        component: () => import("../views/Workflow/StateItems.vue"),
        props: true,
        meta: {
          permission: Permissions.Workflow.States.Manage,
        },
      },
    ],
  },
  {
    path: "/arguments",
    name: "arguments",
    component: () => import("../views/Abacus/Arguments.vue"),
    meta: {
      permission: Permissions.Arguments.Manage,
    },
    children: [
      {
        path: "argument",
        name: "argument",
        component: () => import("../views/Abacus/Argument.vue"),
        meta: {
          permission: Permissions.Arguments.Manage,
        },
      },
      {
        path: "argument/:id/rename",
        name: "argument-rename",
        component: () => import("../views/Abacus/ArgumentRename.vue"),
        props: true,
        meta: {
          permission: Permissions.Arguments.Manage,
        },
      },
    ],
  },
  {
    path: "/arguments/:id/values",
    name: "argument-values",
    props: true,
    component: () => import("../views/Abacus/ArgumentValues.vue"),
    meta: {
      permission: Permissions.Arguments.Manage,
    },
  },
  {
    path: "/algorithms",
    name: "algorithms",
    component: () => import("../views/Abacus/Algorithms.vue"),
    meta: {
      permission: Permissions.Algorithms.Manage,
    },
    children: [
      {
        path: "algorithm",
        name: "algorithm",
        component: () => import("../views/Abacus/Algorithm.vue"),
        meta: {
          permission: Permissions.Algorithms.Manage,
        },
      },
      {
        path: "algorithm/:id/rename",
        name: "algorithm-rename",
        component: () => import("../views/Abacus/AlgorithmRename.vue"),
        props: true,
        meta: {
          permission: Permissions.Algorithms.Manage,
        },
      },
    ],
  },
  {
    path: "/workflow/states",
    name: "workflow-states",
    component: () => import("../views/Workflow/States.vue"),
    meta: {
      permission: Permissions.Workflow.States.View,
    },
    children: [
      {
        path: "state/:id?",
        name: "workflow-state",
        component: () => import("../views/Workflow/State.vue"),
        props: true,
        meta: {
          permission: Permissions.Workflow.States.Manage,
        },
      },
      {
        path: "items/:id?",
        name: "workflow-state-items",
        component: () => import("../views/Workflow/StateItems.vue"),
        props: true,
        meta: {
          permission: Permissions.Workflow.States.Manage,
        },
      },
    ],
  },
  {
    path: "/workflow/semaphores",
    name: "workflow-semaphores",
    component: () => import("../views/Workflow/Semaphores.vue"),
    meta: {
      permission: Permissions.Workflow.Semaphores.View,
    },
  },
  {
    path: "/algorithms/:id/operations",
    name: "algorithm-operations",
    props: true,
    component: () => import("../views/Abacus/AlgorithmOperations.vue"),
    meta: {
      permission: Permissions.Algorithms.Manage,
    },
  },
  {
    path: "/algorithms/:id/constraints",
    name: "algorithm-constraints",
    props: true,
    component: () => import("../views/Abacus/AlgorithmConstraints.vue"),
    meta: {
      permission: Permissions.Algorithms.Manage,
    },
  },
  {
    path: "/matrices",
    name: "matrices",
    component: () => import("../views/Abacus/Matrices.vue"),
    meta: {
      permission: Permissions.Matrices.Manage,
    },
    children: [
      {
        path: "matrix/:id?",
        name: "matrix",
        component: () => import("../views/Abacus/Matrix.vue"),
        props: true,
        meta: {
          permission: Permissions.Matrices.Manage,
        },
      },
    ],
  },
  {
    path: "/matrices/:id/grid",
    name: "matrix-grid",
    props: true,
    component: () => import("../views/Abacus/MatrixGrid.vue"),
    meta: {
      permission: Permissions.Matrices.Manage,
    },
  },
  {
    path: "/tests",
    name: "tests",
    component: () => import("../views/Abacus/Tests.vue"),
    meta: {
      permission: Permissions.Tests.Manage,
    },
    children: [
      {
        path: "test",
        name: "test",
        component: () => import("../views/Abacus/Test.vue"),
        meta: {
          permission: Permissions.Tests.Manage,
        },
      },
    ],
  },
  {
    path: "/tests/:id/arguments",
    name: "test-arguments",
    props: true,
    component: () => import("../views/Abacus/TestArguments.vue"),
    meta: {
      permission: Permissions.Tests.Manage,
    },
  },
];

// Only a path within the Portal is returned to (never another origin).
export const getReturnPath = (value: unknown): string | undefined => {
  const returnPath = Array.isArray(value) ? value[0]?.toString() : value?.toString();

  return returnPath?.startsWith("/") && !returnPath.startsWith("//")
    ? returnPath
    : undefined;
};

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

// The steps of signing in, which continue to the address that was asked for.
const signInRouteNames = ["sign-in", "signin-callback", "tenant-selection"];

router.beforeEach(async (to, from) => {
  const sessionStore = useSessionStore();

  if (!sessionStore.isInitialized) {
    try {
      await sessionStore.initialize();
    } catch (error: any) {
      useSnackbarStore().add({
        message: error.toString(),
        type: "error",
      });
      if (to.name !== "sign-in") {
        return { name: "sign-in", query: { returnPath: to.fullPath } };
      }
    }
  }

  // tokens are held in memory only, so a reload has no identity (or tenants) to select from until signed in again
  if (to.name === "tenant-selection" && !sessionStore.hasSession()) {
    return {
      name: "sign-in",
      query: { returnPath: getReturnPath(to.query.returnPath) },
    };
  }

  if (
    (!!to.meta.permission || !!to.meta.authenticated) &&
    !sessionStore.isAuthenticated &&
    to.name !== "sign-in"
  ) {
    // signed in, but no tenant selected yet
    if (sessionStore.hasSession()) {
      return { name: "tenant-selection", query: { returnPath: to.fullPath } };
    }

    // no session (never signed in, or it expired / was removed): returned to after signing in again (e.g. after a
    // reload when signing in through the authorization server, since its tokens are held in memory only)
    return { name: "sign-in", query: { returnPath: to.fullPath } };
  }

  if (
    !!to.meta.permission &&
    !sessionStore.hasPermissions(to.meta.permission as RequiredPermissions)
  ) {
    useSnackbarStore().add({
      message: i18n.global.t("exceptions.insufficient-permission"),
      type: "info",
    });

    // staying on a step that has been completed would leave the user there
    return signInRouteNames.includes(from.name as string) ? { name: "dashboard" } : false;
  }
});

export default router;
