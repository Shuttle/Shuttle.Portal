import type { AnyPermission } from "@/portal";

const Permissions = {
  Clients: {
    Manage: "access://clients/manage",
    Register: "access://clients/register",
    View: "access://clients/view",
  },
  Identities: {
    Activate: "access://identities/activate",
    Manage: "access://identities/manage",
    Register: "access://identities/register",
    Remove: "access://identities/remove",
    View: "access://identities/view",
  },
  Permissions: {
    Manage: "access://permissions/manage",
    Register: "access://permissions/register",
    Remove: "access://permissions/remove",
    View: "access://permissions/view",
  },
  Roles: {
    Manage: "access://roles/manage",
    Register: "access://roles/register",
    Remove: "access://roles/remove",
    View: "access://roles/view",
  },
  Sessions: {
    Manage: "access://sessions/manage",
    Remove: "access://sessions/remove",
    View: "access://sessions/view",
  },
  TenantAccessGrants: {
    Manage: "access://tenant-access-grants/manage",
    View: "access://tenant-access-grants/view",
  },
  Tenants: {
    Manage: "access://tenants/manage",
    Register: "access://tenants/register",
    View: "access://tenants/view",
  },
  Events: {
    View: "recall://default/events",
  },
  Projections: {
    View: "recall://default/projections",
  },
  Schedules: {
    Manage: "scheduling://schedules/manage",
    View: "scheduling://schedules/view",
  },
  Workflow: {
    Processes: {
      Manage: "workflow://processes/manage",
      View: "workflow://processes/view",
    },
    ProcessDefinitions: {
      Manage: "workflow://process-definitions/manage",
      View: "workflow://process-definitions/view",
    },
    Semaphores: {
      Manage: "workflow://semaphores/manage",
      View: "workflow://semaphores/view",
    },
    States: {
      Manage: "workflow://states/manage",
      View: "workflow://states/view",
    },
  },
  Arguments: {
    Manage: "abacus://arguments/manage",
  },
  Algorithms: {
    Manage: "abacus://algorithms/manage",
  },
  Matrices: {
    Manage: "abacus://matrices/manage",
  },
  Tests: {
    Manage: "abacus://tests/manage",
  },
};

// A record may be registered with the permission to do only that, or with the permission to manage the records.
export const getRegisterPermission = (permissions: { Register: string; Manage: string }): AnyPermission => ({
  anyPermission: [permissions.Register, permissions.Manage],
});

export default Permissions;
