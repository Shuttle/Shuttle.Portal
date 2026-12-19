import { accessApi } from "@/api";
import type { User } from "oidc-client-ts";
import { getUserManager, type SignInState } from "@/oidc";
import { defineStore } from "pinia";
import { ref, computed } from "vue";
import configuration from "@/configuration";
import { i18n } from "@/i18n";
import type {
  Credentials,
  OAuthData,
  SessionPermission,
  Session,
  SessionResponse,
  Tenant,
} from "@/portal";

type AuthenticationScheme = "Shuttle.Access" | "Bearer";

export const useSessionStore = defineStore("session", () => {
  const isInitialized = ref(false);
  const identityName = ref<string | null>();
  const signInName = ref<string | null>();
  const token = ref<string | null>();
  const authenticationScheme = ref<AuthenticationScheme>("Shuttle.Access");
  const tenantId = ref<string | null>();
  const sessionPermissions = ref<SessionPermission[]>([]);
  const tenants = ref<Tenant[]>([]);

  const isAuthenticated = computed(() => {
    return !!token.value && !!tenantId.value;
  });

  const authorizationHeader = computed(() => {
    return authenticationScheme.value === "Bearer"
      ? `Bearer ${token.value}`
      : `Shuttle.Access token=${token.value}`;
  });

  const status = computed(() => {
    return isAuthenticated.value ? "signed-in" : "not-signed-in";
  });

  const initialize = async () => {
    if (isInitialized.value) {
      return;
    }

    tenantId.value = localStorage.getItem("shuttle-access.tenant-id");

    if (configuration.isAuthorizationServerEnabled()) {
      // tokens are held in memory only, so there is nothing to restore: the sign-in page redirects to the
      // authorization server, which signs in again at once while its own sign-in is remembered
      isInitialized.value = true;
      return;
    }

    identityName.value = localStorage.getItem("shuttle-access.identity-name");
    token.value = localStorage.getItem("shuttle-access.token");

    try {
      if (identityName.value && token.value) {
        const sessionResponse = await signIn({
          identityName: identityName.value,
          token: token.value,
        });

        // the stored token was refused (the session expired or was removed): it is not a session any longer
        if (!sessionResponse.session) {
          signOut();
        }

        return sessionResponse;
      }
    } catch (error) {
      signOut();

      throw error;
    } finally {
      isInitialized.value = true;
    }
  };

  const register = (sessionResponse: SessionResponse) => {
    if (
      !sessionResponse ||
      !sessionResponse.session ||
      (!sessionResponse.token && sessionResponse.result !== "Renewed")
    ) {
      throw Error(i18n.global.t("_messages.invalid-session"));
    }

    localStorage.setItem(
      "shuttle-access.identity-name",
      sessionResponse.session.identityName,
    );

    if (sessionResponse.token) {
      localStorage.setItem("shuttle-access.token", sessionResponse.token);
      token.value = sessionResponse.token;
    }

    identityName.value = sessionResponse.session.identityName;
    signInName.value = sessionResponse.session.signInName || null;
    tenants.value = sessionResponse.tenants;

    if (tenants.value.length == 1) {
      selectTenantId(tenants.value[0].id);
    }

    sessionPermissions.value = sessionResponse.session.permissions;
  };

  const signIn = async (credentials: Credentials): Promise<SessionResponse> => {
    if (
      !credentials ||
      !credentials.identityName ||
      !(credentials.password || credentials.token)
    ) {
      throw new Error(i18n.global.t("_messages.missing-credentials"));
    }

    const { data: sessionResponse } = await accessApi.post<SessionResponse>(
      "v1/sessions",
      {
        identityName: credentials.identityName,
        password: credentials.password,
        oneTimeCode: credentials.oneTimeCode,
        token: credentials.token,
      },
    );

    if (!sessionResponse) {
      throw new Error("Invalid response data.");
    }

    if (sessionResponse.session) {
      register(sessionResponse);
    }

    return sessionResponse;
  };

  const selectTenantId = (id: string) => {
    tenantId.value = id;
    localStorage.setItem("shuttle-access.tenant-id", id);
  };

  const oauth = async (oauthData: OAuthData): Promise<SessionResponse> => {
    if (!oauthData || !oauthData.state || !oauthData.code) {
      throw new Error(i18n.global.t("_messages.oauth-missing-data"));
    }

    const { data: sessionResponse } = await accessApi.get<SessionResponse>(
      `v1/oauth/session/${oauthData.state}/${oauthData.code}`,
    );

    if (!sessionResponse) {
      throw new Error("Invalid response data.");
    }

    register(sessionResponse);

    isInitialized.value = true;

    return sessionResponse;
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

    authenticationScheme.value = "Bearer";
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
    authenticationScheme.value = "Shuttle.Access";

    localStorage.removeItem("shuttle-access.identity-name");
    localStorage.removeItem("shuttle-access.token");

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

  // Identities, tenants, sessions and permissions are not owned by any one tenant, so managing them (unlike, say,
  // managing an identity's roles) is restricted to callers currently working in the system tenant.  Viewing
  // identities/sessions/permissions remains available from any tenant (permissions in particular must stay
  // viewable everywhere, since assigning them to a role happens from within that role's own tenant); tenants are
  // only ever visible from the system tenant.  This is checked against the permission being *asked for*, not
  // against how it happens to be granted (a wildcard such as "access://*" would otherwise slip straight past a
  // check keyed on the granted permission's own name).
  const systemTenantOnlyPrefixes = [
    "access://tenants/",
    "access://identities/",
    "access://sessions/",
    "access://permissions/",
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
    register,
    signIn,
    signOut,
    signInWithAuthorizationServer,
    completeAuthorizationServerSignIn,
    signOutOfAuthorizationServer,
    oauth,
    hasSession,
    hasPermission,
    hasTenantPermission,
    selectTenantId,
    getTenantName,
  };
});
