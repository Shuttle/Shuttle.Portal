import { accessApi } from "@/api";
import type { User } from "oidc-client-ts";
import { getUserManager, type SignInState } from "@/oidc";
import { defineStore } from "pinia";
import { ref, computed } from "vue";
import configuration from "@/configuration";
import { i18n } from "@/i18n";
import type {
  RequiredPermission,
  RequiredPermissions,
  SessionPermission,
  Session,
  Tenant,
} from "@/portal";

export const useSessionStore = defineStore("session", () => {
  const isInitialized = ref(false);
  const identityName = ref<string | null>();
  const signInName = ref<string | null>();
  const token = ref<string | null>();
  const tenantId = ref<string | null>();
  const sessionPermissions = ref<SessionPermission[]>([]);
  const tenants = ref<Tenant[]>([]);

  const isAuthenticated = computed(() => {
    return !!token.value && !!tenantId.value;
  });

  const authorizationHeader = computed(() => {
    return `Bearer ${token.value}`;
  });

  const status = computed(() => {
    return isAuthenticated.value ? "signed-in" : "not-signed-in";
  });

  // Tokens are held in memory only, so there is nothing to restore: the sign-in page redirects to the authorization
  // server, which signs in again at once while its own sign-in is remembered.
  const initialize = async () => {
    if (isInitialized.value) {
      return;
    }

    tenantId.value = localStorage.getItem("shuttle-access.tenant-id");

    // left behind by the former Portal sign-in, which kept its session token in web storage
    localStorage.removeItem("shuttle-access.identity-name");
    localStorage.removeItem("shuttle-access.token");

    isInitialized.value = true;
  };

  const selectTenantId = (id: string) => {
    tenantId.value = id;
    localStorage.setItem("shuttle-access.tenant-id", id);
  };

  let userManagerEventsAdded = false;

  const registerUser = async (user: User) => {
    const headers = { Authorization: `Bearer ${user.access_token}` };

    const [{ data: session }, { data: identityTenants }] = await Promise.all([
      accessApi.get<Session>("v1/sessions/self", { headers }),
      accessApi.get<Tenant[]>("v1/sessions/self/tenants", { headers }),
    ]);

    if (!session) {
      throw Error(i18n.global.t("_messages.invalid-session"));
    }

    token.value = user.access_token;
    identityName.value = session.identityName;
    signInName.value = session.signInName || null;
    sessionPermissions.value = session.permissions;
    tenants.value = identityTenants ?? [];

    if (!tenants.value.some((item) => item.id === tenantId.value)) {
      tenantId.value = undefined;
      localStorage.removeItem("shuttle-access.tenant-id");
    }

    if (tenants.value.length == 1) {
      selectTenantId(tenants.value[0].id);
    }

    if (!userManagerEventsAdded) {
      const userManager = getUserManager();

      userManager.events.addUserLoaded((renewed) => {
        token.value = renewed.access_token;
      });

      // the refresh token was refused (e.g. the session was deleted): signed out everywhere
      userManager.events.addSilentRenewError(() => {
        signOut();
      });

      userManagerEventsAdded = true;
    }
  };

  // Redirects to the authorization server, which shows its sign-in page unless the sign-in is remembered.
  const signInWithAuthorizationServer = async (returnPath?: string) => {
    const state: SignInState = { returnPath };

    await getUserManager().signinRedirect({ state });
  };

  // Always shows the sign-in page of the authorization server, even when a sign-in is remembered.  There is no return
  // path since another identity may not have access to it.
  const signInAsDifferentIdentity = async () => {
    await getUserManager().signinRedirect({
      state: {} satisfies SignInState,
      prompt: "login",
    });
  };

  // Completes the authorization code flow on the `/signin-callback` route.
  const completeAuthorizationServerSignIn = async (): Promise<SignInState> => {
    const user = await getUserManager().signinCallback();

    if (!user) {
      throw Error(i18n.global.t("_messages.invalid-session"));
    }

    await registerUser(user);

    isInitialized.value = true;

    return (user.state as SignInState | undefined) ?? {};
  };

  // Ends the session on the authorization server (which signs out everywhere) and returns to the Portal.
  const signOutOfAuthorizationServer = async () => {
    const userManager = getUserManager();
    const user = await userManager.getUser();

    signOut();

    await userManager.removeUser();
    await userManager.signoutRedirect({ id_token_hint: user?.id_token });
  };

  const signOut = () => {
    identityName.value = undefined;
    signInName.value = undefined;
    token.value = undefined;
    tenantId.value = undefined;
    sessionPermissions.value = [];
  };

  const hasSession = () => {
    return !!token.value;
  };

  const activePermissions = computed(() => {
    return sessionPermissions.value.filter(
      (item) => item.tenantId === tenantId.value,
    );
  });

  // Identities, tenants, clients, sessions, permissions and schedules are not owned by any one tenant, so managing them (unlike, say,
  // managing an identity's roles) is restricted to callers currently working in the system tenant.  Viewing
  // identities/sessions/permissions remains available from any tenant (permissions in particular must stay
  // viewable everywhere, since assigning them to a role happens from within that role's own tenant); tenants and
  // clients are only ever visible from the system tenant, as is the access that has been given to them.  This is checked against the permission being *asked for*, not
  // against how it happens to be granted (a wildcard such as "access://*" would otherwise slip straight past a
  // check keyed on the granted permission's own name).
  const systemTenantOnlyPrefixes = [
    "access://tenants/",
    "access://clients/",
    "access://identities/",
    "access://sessions/",
    "access://permissions/",
    "access://tenant-access-grants/",
    "scheduling://schedules/",
  ];
  const systemTenantViewablePermissions = [
    "access://identities/view",
    "access://sessions/view",
    "access://permissions/view",
  ];

  const requiresSystemTenant = (permission: string) => {
    const name = permission.toLowerCase();

    return (
      systemTenantOnlyPrefixes.some((prefix) => name.startsWith(prefix)) &&
      !systemTenantViewablePermissions.includes(name)
    );
  };

  const matchesActivePermission = (permission: string) => {
    const required = permission.toLowerCase();

    let result = false;

    activePermissions.value.forEach((item) => {
      if (result) {
        return;
      }

      if (item.name.toLowerCase() === required) {
        result = true;
        return;
      }

      if (item.name.includes("*")) {
        const escaped = item.name
          .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
          .replace(/\\\*/g, ".*");

        const regex = new RegExp(`^${escaped}$`, "i");

        if (regex.test(required)) {
          result = true;
        }
      }
    });

    return result;
  };

  const hasPermission = (permission: string) => {
    if (!tenantId.value) {
      return false;
    }

    if (
      requiresSystemTenant(permission) &&
      tenantId.value !== configuration.accessSystemTenantId
    ) {
      return false;
    }

    return matchesActivePermission(permission);
  };

  // Some identity actions (role assignment) are checked by the back end against the caller's
  // *current* tenant rather than the system tenant, even though the permission shares a name with other identity
  // actions that are system-tenant-only (see requiresSystemTenant above). This stays scoped to the current tenant
  // regardless of that forced system-tenant list, matching those back-end checks.
  const hasTenantPermission = (permission: string) => {
    if (!tenantId.value) {
      return false;
    }

    return matchesActivePermission(permission);
  };

  const isPermitted = (required: RequiredPermission): boolean => {
    if (typeof required === "string") {
      return hasPermission(required);
    }

    return "anyPermission" in required
      ? required.anyPermission.some(isPermitted)
      : hasTenantPermission(required.tenantPermission);
  };

  // Whether everything that a route (or one of its sections) requires has been granted.
  const hasPermissions = (required?: RequiredPermissions) => {
    return [required ?? []].flat().every(isPermitted);
  };

  const systemTenantActive = computed(() => {
    return tenantId.value === configuration.accessSystemTenantId;
  });

  const getTenantName = (id: string) => {
    return tenants.value.find((t) => t.id === id)?.name ?? null;
  };

  // The alternate name used to sign in, if any; null when the primary identity name was used.
  const alternateSignInName = computed(() => {
    if (!signInName.value || !identityName.value) {
      return null;
    }

    return signInName.value.toLowerCase() === identityName.value.toLowerCase()
      ? null
      : signInName.value;
  });

  const tenant = computed(() => {
    return tenants.value.find((t) => t.id === tenantId.value) ?? null;
  });

  return {
    isAuthenticated,
    isInitialized,
    identityName,
    signInName,
    alternateSignInName,
    token,
    authorizationHeader,
    tenant,
    tenantId,
    activePermissions,
    sessionPermissions,
    status,
    tenants,
    systemTenantActive,
    initialize,
    signOut,
    signInWithAuthorizationServer,
    signInAsDifferentIdentity,
    completeAuthorizationServerSignIn,
    signOutOfAuthorizationServer,
    hasSession,
    hasPermission,
    hasTenantPermission,
    hasPermissions,
    selectTenantId,
    getTenantName,
  };
});
