import { useI18n } from "vue-i18n";
import { TenantAccessGrantStatus, TenantAccessGrantType } from "@/enums";
import type { TenantAccessGrant } from "@/portal";

// The texts of a tenant access grant, which are used by both the list and the page of the grant.
export function useTenantAccessGrantText() {
  const { t } = useI18n({ useScope: "global" });

  const getStatus = (item: TenantAccessGrant) => t(`enums.tenant-access-grant-status.${item.status}`);

  const getStatusColor = (item: TenantAccessGrant) => {
    switch (item.status) {
      case TenantAccessGrantStatus.Requested: {
        return "info";
      }
      case TenantAccessGrantStatus.Active: {
        return "success";
      }
      default: {
        return undefined;
      }
    }
  };

  const getEmergency = (item: TenantAccessGrant) =>
    item.type === TenantAccessGrantType.Emergency
      ? t(item.isUnapproved ? "emergency-unapproved" : "emergency")
      : "";

  const getAccessType = (item: TenantAccessGrant) =>
    t(item.isWriteAllowed ? "access-type-write" : "access-type-read");

  return { getStatus, getStatusColor, getEmergency, getAccessType };
}
