import type { Api } from "./enums";

export type SnackbarMessage = {
  message: string;
  type?: "error" | "success" | "warning" | "info" | undefined;
  // Milliseconds before the message is dismissed; -1 keeps it open until it is closed.
  timeout?: number;
};

export type Configuration = {
  isOk: () => boolean;
  getErrorMessage: () => string;
  getAbacusUrl: () => string;
  getAccessUrl: () => string;
  getDeadboltUrl: () => string;
  getRecallUrl: () => string;
  getSchedulingUrl: () => string;
  getWorkflowUrl: () => string;
  isAbacusAvailable: () => boolean;
  isAccessAvailable: () => boolean;
  isDeadboltAvailable: () => boolean;
  isRecallAvailable: () => boolean;
  isSchedulingAvailable: () => boolean;
  isWorkflowAvailable: () => boolean;
  isModuleEnabled: (name: string) => boolean;
  // the Shuttle.Access authorization server: the Portal signs in with the authorization code flow (with PKCE)
  getAuthorizationServerIssuer: () => string;
  getAccessClientId: () => string;
  isDebugging: () => boolean;
  getApiUrl: (api: Api, path: string) => string;
  accessSystemTenantId: string;
};

export type ChangePassword = {
  id: string;
  token: string;
  newPassword: string;
};

export type ConfirmationItem = {
  name: string;
  getConfirmationMessage: () => string;
  touched?: boolean;
  unwatch?: WatchHandle;
};

export type ConfirmationOptions = {
  item?: any;
  messageKey?: string;
  messageText?: string;
  titleKey?: string;
  titleText?: string;
};

export type ConfirmationResult = {
  confirmed: boolean;
  item?: any;
};

export type Authenticator = {
  available?: boolean;
  recoveryCodesRemaining: number;
  registeredAt?: Date | null;
};

export type AuthenticatorSetup = {
  accountName: string;
  issuer: string;
  qrCodeSvg: string;
  secret: string;
  setupToken: string;
  uri: string;
};

export type DashboardItem = {
  route: string;
  title: string;
  value: number;
  svg: string;
  permission: string;
};

export type DrawerOptions = {
  parentPath: string;
  refresh: () => Promise<void>;
};

export type DrawerSize = "compact" | "expanded" | "full" | undefined;

export type EnvelopeHeader = {
  key: string;
  value: string;
};

export type Env = {
  VITE_ABACUS_API_URL?: string;
  VITE_ACCESS_CLIENT_ID?: string;
  VITE_ACCESS_API_URL: string;
  VITE_DEADBOLT_API_URL?: string;
  VITE_RECALL_API_URL?: string;
  VITE_SCHEDULING_API_URL?: string;
  VITE_WORKFLOW_API_URL?: string;
};

export type Event = {
  primitiveEvent: PrimitiveEvent;
  eventEnvelope: EventEnvelope;
  domainEvent: string;
};

export type EventEnvelope = {
  assemblyQualifiedName: string;
  compressionAlgorithm: string;
  encryptionAlgorithm: string;
  event: Uint8Array;
  eventDate: Date;
  eventId: string;
  eventType: string;
  headers: EnvelopeHeader[];
  version: number;
};

export type EventStore = {
  name: string;
  hasAccess: boolean;
  projectionTables: string[];
};

export type EventStoreResponse<T> = {
  items: T[];
  exception?: string | null;
};

export type EventSpecification = {
  id?: string;
  eventTypes?: string[];
  maximumRows?: number;
  sequenceNumberStart?: number;
};

export type Rebuild = {
  sequenceNumberFromInclusive?: number | null;
  projectionTables: string[];
  projectionNames: string[];
};

export type RebuildResult = {
  eventsRemoved: number;
  idKeysRemoved: number;
  projectionTableRowsRemoved: Record<string, number>;
  projectionsReset: number;
};

export type EventType = {
  id: string;
  typeName: string;
};

export type Projection = {
  name: string;
  sequenceNumber: number;
  failureCount: number;
  deferredUntil?: Date | null;
  failureMessage?: string | null;
};

export type ProjectionSpecification = {
  nameMatch?: string;
  failureCountStart?: number;
  sequenceNumberStart?: number;
  deferred?: boolean;
  maximumRows?: number;
};

export type PrimitiveEvent = {
  recordedAt: Date;
  eventEnvelope: Uint8Array;
  eventId: string;
  eventType: string;
  id: string;
  correlationId?: string | null;
  sequenceNumber: number;
  version: number;
};

export type FormDrawer = {
  closePath: string;
};

export type FormTitle = {
  title: string;
  description?: string;
  closeDrawer?: boolean;
  closePath?: string;
  closeClick?: () => void;
  // A "page" title has neither a border nor a margin, since the page provides these.
  type?: "borderless" | "normal" | "page";
};

export type IdentifierAvailability = {
  id: string;
  active: boolean;
};

export type Identity = {
  alternateNames?: string[];
  authenticatorRegisteredAt?: Date | null;
  dateActivated?: Date | null;
  dateRegistered: Date;
  description?: string;
  id: string;
  name: string;
  registeredBy: string;
  roles: IdentityRole[] | undefined;
  tenants: IdentityTenant[] | undefined;
  signInMethods?: number;
  externalLogins?: IdentityExternalLogin[];
};

export type IdentityExternalLogin = {
  linkedAt: Date;
  method: number;
  provider: string;
  subject: string;
};

export type IdentityRole = {
  id: string;
  name: string;
  tenantId: string;
  tenantName: string;
};

export type IdentitySpecification = {
  ids: string[];
  nameMatch: string;
  shouldIncludeAlternateNames: boolean;
  shouldIncludeExternalLogins?: boolean;
  shouldIncludePermissions: boolean;
  shouldIncludeRoles: boolean;
  shouldIncludeTenants: boolean;
};

export type IdentityTenant = {
  id: string;
  name: string;
};

export type NavigationItem = {
  section?: string;
  permission?: string;
  title: string;
  to: string;
  icon?: string;
};

export type Permission = {
  id: string;
  name: string;
  description: string;
  status: number;
};

export type PermissionSpecification = {
  ids?: string[];
  nameMatch?: string;
};

// A permission that is checked against the tenant of the session, even when the same permission is otherwise only available
// to the system tenant; e.g. the roles of an identity may be assigned from within any tenant.
export type TenantPermission = {
  tenantPermission: string;
};

// At least one of the permissions is required; e.g. a record may be registered with either `Register` or `Manage`.
export type AnyPermission = {
  anyPermission: (string | TenantPermission)[];
};

export type RequiredPermission = string | TenantPermission | AnyPermission;

// Every one of the permissions is required.
export type RequiredPermissions = RequiredPermission | RequiredPermission[];

export type SelectItem = {
  value: string;
  title: string;
};

export type Status = {
  text: string;
  value: number;
};

export type Role = {
  id: string;
  name: string;
  tenantId?: string;
  tenantName?: string;
  permissions?: Permission[];
  identities?: RoleIdentity[];
};

export type RoleIdentity = {
  id: string;
  name: string;
  description?: string;
};

export type RegisterIdentity = {
  // Supplied by the caller in order to know the id of the identity, since it is registered later.
  id?: string;
  name: string;
  description: string;
  password: string;
  activated?: boolean;
  signInMethods?: number;
};

export type RegisterPermission = {
  name: string;
  description: string;
  status: number;
};

export type RegisterSchedule = {
  id?: string;
  name: string;
  cronExpression: string;
  inboxWorkQueueUri?: string | null;
};

export type RegisterTenant = {
  id?: string;
  name: string;
  status: number;
  administratorIdentityName?: string;
};

export type AccessServerConfiguration = {
  authorizationServerIssuer?: string | null;
  systemTenantId: string;
};

export type Session = {
  id: string;
  identityId: string;
  identityName: string;
  signInName?: string;
  identityDescription: string;
  permissions: SessionPermission[];
  tokens: SessionToken[];
  expiryDate?: Date;
  dateRegistered?: Date;
  tab?: string;
  permissionTenantFilter?: string;
};

export type SessionPermission = {
  id: string;
  name: string;
  tenantId: string;
};

export type SessionToken = {
  id: string;
  tokenHash: number[];
  application: string;
  expiryDate: Date;
  dateRegistered: Date;
};

export type SessionSpecification = {
  application?: string;
  identityId?: string;
  identityName?: string;
  identityNameMatch?: string;
  ids?: string[];
};

export type RecoveryCodes = {
  codes: string[];
};

export type Argument = {
  id: string;
  name: string;
  dataTypeName: string;
};

export type ArgumentValue = {
  value: string;
};

export type Algorithm = {
  id: string;
  name: string;
};

export type AlgorithmOperation = {
  id?: string;
  operation: string;
  valueProviderName: string;
  inputParameter: string;
};

export type AlgorithmConstraint = {
  id?: string;
  argumentId: string;
  comparison: string;
  value: string;
};

export type Matrix = {
  id?: string;
  name: string;
  rowArgumentId: string;
  columnArgumentId?: string | null;
  dataTypeName: string;
};

export type MatrixConstraint = {
  axis: string;
  index: number;
  comparison: string;
  value: string;
};

export type MatrixElement = {
  row: number;
  column: number;
  value: string;
};

export type AbacusTest = {
  id: string;
  name: string;
  algorithmId: string;
  expectedResult: string;
  expectedResultDataTypeName: string;
  comparison: string;
};

export type TestArgument = {
  argumentId: string;
  value: string;
};

export type TestRunResult = {
  passed: boolean;
  exception?: string | null;
  result: number;
  logLines: { indent: number; text: string }[];
  results: { algorithmName: string; value: number; depth: number }[];
};

export type Schedule = {
  id: string;
  name: string;
  cronExpression: string;
  // When there is no uri the notification is published to the subscribers.
  inboxWorkQueueUri?: string | null;
  nextNotificationAt: string;
};

export type ScheduleSpecification = {
  nameMatch?: string;
  nextNotificationAtFromInclusive?: string;
  nextNotificationAtToExclusive?: string;
};

export type Tenant = {
  id: string;
  name: string;
  status?: number;
  administratorIdentityName?: string;
};

export type TenantAccessGrant = {
  id: string;
  tenantId: string;
  tenantName: string;
  type: number;
  status: number;
  application: string;
  ticketReference: string;
  reason: string;
  scopes: string[];
  isWriteAllowed: boolean;
  durationHours: number;
  requestedAt?: string;
  requestedBy?: string;
  lapsesAt?: string;
  grantedAt?: string;
  grantedBy?: string;
  expiresAt?: string;
  declinedAt?: string;
  declinedBy?: string;
  revokedAt?: string;
  revokedBy?: string;
  category?: number;
  isUnapproved: boolean;
  internal?: TenantAccessGrantInternal;
};

// Only for the system tenant: the tenant itself may not see this.
export type TenantAccessGrantInternal = {
  isNotificationWithheld: boolean;
  legalBasis?: string;
  legalBasisConfirmedBy?: string;
  notificationReleasedAt?: string;
  notificationReleasedBy?: string;
  reviewDueAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewOutcome?: number;
  reviewNotes?: string;
};

export type TenantAccessGrantSpecification = {
  tenantId?: string;
  application: string;
  shouldIncludeInactive: boolean;
  shouldIncludeInternal: boolean;
  isOutstanding: boolean;
  maximumRows: number;
};

export type TenantAccessLog = {
  id: string;
  accessedAt: string;
  tenantId: string;
  tenantName: string;
  application: string;
  tenantAccessGrantId?: string;
  ticketReference?: string;
  identityId: string;
  identityName: string;
  operation: string;
  scope?: string;
  isWrite: boolean;
  outcome: number;
  filterNames: string[];
  recordIds: string[];
  recordCount?: number;
};

export type TenantAccessLogSpecification = {
  tenantId?: string;
  application: string;
  tenantAccessGrantId?: string;
  outcome?: number;
  accessedAtFromInclusive?: string;
  accessedAtToExclusive?: string;
  shouldIncludeInternal: boolean;
  pageSize: number;
};

export type TenantSpecification = {
  name?: string;
  nameMatch?: string;
};

export type WorkflowProcess = {
  tab?: string;
  id?: string;
  name?: string;
  key?: string;
  description?: string;
  dateRegistered?: Date;
  dateCompleted?: Date;
  deferredTill?: Date;
  overdueAt?: Date;
  status?: string;
  statusMessage?: string;
  continuationToken?: string;
  continuationMessageId?: string;
  continuationRegisteredAt?: Date;
  state?: WorkflowState;
  messages?: WorkflowProcessMessage[];
  commits?: WorkflowProcessCommit[];
};

export type WorkflowProcessCommit = {
  key: string;
  dateCommitted: Date;
};

export type WorkflowProcessMessage = {
  id?: string;
  processId?: string;
  typeName: string;
  sequenceNumber?: number;
  dateSent?: Date;
  dateCompleted?: Date;
};

export type WorkflowProcessSpecification = {
  ids?: string[];
  name?: string;
  activeOnly?: boolean;
  key?: string;
  shouldIncludeMessages?: boolean;
  shouldIncludeCommits?: boolean;
  nameMatch?: string;
  keyMatch?: string;
  includedStatuses?: string[];
  excludedStatuses?: string[];
  fromDateRegisteredInclusive?: string;
  toDateRegisteredExclusive?: string;
  fromDateCompletedInclusive?: string;
  toDateCompletedExclusive?: string;
  maximumRows: number;
};

export type WorkflowProcessStatus = {
  message: string;
};

export type WorkflowProcessContinuation = {
  token: string;
  messageId: string;
  registeredAt: Date;
};

export type WorkflowProcessDefinition = {
  id?: string;
  name: string;
  description?: string;
  stateItems?: WorkflowProcessDefinitionStateItem[];
  messages?: WorkflowProcessDefinitionMessage[];
};

export type WorkflowProcessDefinitionStateItem = {
  name: string;
  type: string;
};

export type WorkflowProcessDefinitionMessage = {
  typeName: string;
  sequenceNumber: number;
};

export type RegisterWorkflowProcess = {
  name: string;
  key?: string;
  deferredTill?: Date;
  stateItems?: WorkflowStateItem[];
  messages?: WorkflowProcessMessage[];
  description?: string;
  wait: boolean;
};

export type WorkflowSemaphore = {
  id: string;
  key: string;
  owner: string;
  dateRegistered: Date;
  expiresAt: Date;
};

export type WorkflowSemaphoreSpecification = {
  key?: string;
  keyMatch?: string;
  owner?: string;
  ownerMatch?: string;
  maximumRows: number;
};

export type WorkflowState = {
  tab?: string;
  id?: string;
  key?: string;
  items?: WorkflowStateItem[];
};

export type WorkflowStateItem = {
  id?: number;
  required?: boolean;
  name: string;
  type: string;
  value?: string;
  effectiveDate?: Date;
  effectiveDateEnd?: Date;
  dateRegistered?: Date;
  message?: string;
};

export type WorkflowStateExpiry = {
  name: string;
  effectiveDateEnd?: Date;
};

export type WorkflowStateItemMatch = {
  name: string;
  operator: string;
  type: string;
  value?: string;
};

export type WorkflowStateSpecification = {
  key?: string;
  id?: string;
  itemEffectiveDate?: string;
  itemStartEffectiveDate?: string;
  itemEndEffectiveDateExclusive?: string;
  itemMatches?: WorkflowStateItemMatch[];
  keyMatch?: string;
  maximumRows: number;
};

export type ClientConfiguration = {
  displayName: string;
  identityId?: string | null;
  grantTypes: string[];
  scopes: string[];
  jsonWebKeySet: string;
};

export type Client = ClientConfiguration & {
  id: string;
  clientId: string;
  clientType: number;
  clientTypeName: string;
  applicationType: number;
  applicationTypeName: string;
  consentType: number;
  consentTypeName: string;
  identityName: string;
  hasSecret: boolean;
  secretSetAt?: string | null;
  secretExpiresAt?: string | null;
  redirectUris: string[];
  postLogoutRedirectUris: string[];
  status: number;
  statusName: string;
  tab?: string;
};

export type ClientSpecification = {
  match?: string;
};

export type RegisterClient = ClientConfiguration & {
  clientId: string;
  clientType: number;
  applicationType: number;
  consentType: number;
  generateSecret: boolean;
  secretExpiresAt?: string | null;
};
