import {
  InMemoryWebStorage,
  UserManager,
  WebStorageStateStore,
} from "oidc-client-ts";
import configuration from "@/configuration";

export type SignInState = {
  returnPath?: string;
};

let userManager: UserManager | undefined;

// The Shuttle.Access authorization server: authorization code flow with PKCE.  Tokens are kept in memory only (never
// in web storage), so a reload signs in again — silently, while the sign-in on the issuer's origin is remembered.
export const getUserManager = (): UserManager => {
  if (!configuration.getAuthorizationServerIssuer()) {
    throw new Error("The Shuttle.Access server does not have an authorization server issuer: enable 'AuthorizationServer' in its configuration.");
  }

  if (!userManager) {
    const origin = window.location.origin;

    userManager = new UserManager({
      authority: configuration.getAuthorizationServerIssuer(),
      client_id: configuration.getAccessClientId(),
      redirect_uri: `${origin}/signin-callback`,
      post_logout_redirect_uri: `${origin}/`,
      response_type: "code",
      scope: "openid profile offline_access access",
      userStore: new WebStorageStateStore({ store: new InMemoryWebStorage() }),
      // renewed with the (rotated) refresh token before the access token expires
      automaticSilentRenew: true,
      monitorSession: false,
      loadUserInfo: false,
    });
  }

  return userManager;
};
