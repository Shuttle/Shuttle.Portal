export enum Api {
  Abacus = "ABACUS",
  Access = "ACCESS",
  Recall = "RECALL",
  Scheduling = "SCHEDULING",
  Workflow = "WORKFLOW",
}

/**
 * The `IdentitySignInMethods` flags of an identity (and the method of an external login).
 */
export enum SignInMethod {
  Password = 1,
  OAuth = 2,
  OpenId = 4,
  /**
   * The methods of an identity registered before the methods existed: Password has to be allowed explicitly.
   */
  Existing = 6,
  All = 7,
}

export enum PermissionStatus {
  Active = 1,
  Deactivated = 2,
  Removed = 3,
}

export enum ClientStatus {
  Active = 1,
  Deactivated = 2,
}

export enum TenantStatus {
  Active = 1,
  Disabled = 2,
}

export enum TenantAccessGrantStatus {
  Requested = 1,
  Active = 4,
}

export enum TenantAccessGrantType {
  Emergency = 2,
}
