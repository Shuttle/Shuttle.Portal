import { useI18n } from "vue-i18n";
import { SignInMethod } from "@/enums";

type SignInMethods = { signInMethods?: number };

// Identities that were registered before the sign-in methods existed allow all of them but `Password`.
export const getSignInMethodFlags = (identity: SignInMethods): number =>
  identity.signInMethods ?? SignInMethod.Existing;

export const allowsSignInMethod = (
  identity: SignInMethods,
  method: SignInMethod,
) => (getSignInMethodFlags(identity) & method) === method;

export function useSignInMethods() {
  const { t } = useI18n({ useScope: "global" });

  const methods = [
    {
      value: SignInMethod.Password,
      title: t("sign-in-method-password"),
      hint: t("sign-in-method-password-hint"),
    },
    {
      value: SignInMethod.OAuth,
      title: t("sign-in-method-oauth"),
      hint: "",
    },
    {
      value: SignInMethod.OpenId,
      title: t("sign-in-method-openid"),
      hint: "",
    },
  ];

  const getMethodTitle = (method: number) =>
    methods.find((item) => item.value === method)?.title ?? `${method}`;

  const getMethods = (identity: SignInMethods) =>
    methods.filter((item) => allowsSignInMethod(identity, item.value));

  return { methods, getMethods, getMethodTitle };
}
