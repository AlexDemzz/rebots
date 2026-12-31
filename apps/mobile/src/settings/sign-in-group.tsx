import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { confirm } from "@/components/ui/confirm";
import { Group, GroupRow } from "@/components/ui/group";
import { SocialLogo } from "@/components/ui/social-logo";
import { authClient } from "@/lib/auth-client";
import {
  SOCIAL_NAME,
  SOCIAL_PROVIDERS,
  connectAccount,
} from "@/lib/social-sign-in";
import type { SocialProvider } from "@/lib/social-sign-in";
import { toast } from "@/lib/toast";

import { askToSignInAgain } from "./sign-in-again";

const STALE_SIGN_IN = "SESSION_NOT_FRESH";
const TAKEN = "SOCIAL_ACCOUNT_ALREADY_LINKED";
const FAILED = "Nothing changed. Try again.";
/** Addresses Apple makes up for people who hide theirs. Their codes go through Apple. */
const APPLE_RELAY = "@privaterelay.appleid.com";

const accountsQuery = queryOptions({
  queryKey: ["sign-in-accounts"],
  queryFn: async () => {
    const { data, error } = await authClient.listAccounts();
    if (error) {
      throw new Error(error.message);
    }
    return data;
  },
});

interface Method {
  provider: SocialProvider;
  accountId: string | undefined;
}

/** Google and Apple, connected or not. The emailed code always works beside them. */
export const SignInGroup = ({ email }: { email: string }) => {
  const queryClient = useQueryClient();
  const { data: accounts } = useQuery(accountsQuery);

  const change = useMutation({
    mutationFn: async ({ provider, accountId }: Method) => {
      const result = accountId
        ? await authClient.unlinkAccount({ accountId })
        : await connectAccount(provider);
      return result?.error;
    },
    onSuccess: async (error) => {
      if (error?.code === STALE_SIGN_IN) {
        askToSignInAgain("change how you sign in");
      } else if (error?.code === TAKEN) {
        toast.error({ title: "Account used by another inbox" });
      } else if (error) {
        toast.error({ title: error.message ?? FAILED });
      } else {
        await queryClient.invalidateQueries(accountsQuery);
      }
    },
    onError: () => {
      toast.error({ title: FAILED });
    },
  });

  const press = (method: Method) => {
    if (!method.accountId) {
      change.mutate(method);
      return;
    }
    confirm({
      title: `Disconnect ${SOCIAL_NAME[method.provider]}?`,
      message: `You can still sign in with a code sent to ${email}.`,
      cancel: "Cancel",
      action: "Disconnect",
      isDestructive: true,
      onConfirm: () => change.mutate(method),
    });
  };

  if (!accounts) {
    return null;
  }
  const methodOf = (provider: SocialProvider): Method => ({
    provider,
    accountId: accounts.find((account) => account.providerId === provider)?.id,
  });
  // Connected elsewhere, Apple still shows on Android: it can be disconnected there, not connected.
  const methods = (["apple", "google"] as const)
    .map(methodOf)
    .filter(
      ({ provider, accountId }) =>
        accountId || SOCIAL_PROVIDERS.includes(provider)
    );
  const isLocked = ({ provider, accountId }: Method) =>
    provider === "apple" &&
    accountId !== undefined &&
    email.toLowerCase().endsWith(APPLE_RELAY);

  const footer = () => {
    if (methods.some(isLocked)) {
      return "Apple hides your email and forwards your codes, so it stays connected.";
    }
    return methods.some(({ accountId }) => !accountId)
      ? "Connect an account to skip the emailed code."
      : undefined;
  };

  return (
    <Group title="Sign-in" footer={footer()}>
      {methods.map((method) => {
        const locked = isLocked(method);
        return (
          <GroupRow
            key={method.provider}
            title={SOCIAL_NAME[method.provider]}
            prefix={<SocialLogo provider={method.provider} />}
            value={method.accountId ? "Connected" : "Connect"}
            isDisabled={change.isPending}
            accessibilityHint={
              method.accountId && !locked ? "Disconnects it" : undefined
            }
            onPress={locked ? undefined : () => press(method)}
          />
        );
      })}
    </Group>
  );
};
