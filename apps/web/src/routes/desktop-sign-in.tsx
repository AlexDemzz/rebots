import { DESKTOP_CLIENT_ID } from "@rebots/auth/desktop";
import { Button } from "@rebots/ui/components/button";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { Wordmark } from "@/components/brand/wordmark";
import { MatchingCode, StepHeading } from "@/components/sign-in-step";
import { SocialSignIn } from "@/components/social-sign-in";
import {
  SplitScreen,
  SplitScreenContent,
  SplitScreenPicture,
} from "@/components/split-screen";
import { getSocialProviders } from "@/functions/get-social-providers";
import { getUser } from "@/functions/get-user";
import { authClient } from "@/lib/auth-client";
import { toast } from "@/lib/toast";

type Answer = "allowed" | "denied" | "expired";

const useAnswer = (userCode: string) =>
  useMutation({
    mutationFn: async (isAllowed: boolean): Promise<Answer> => {
      const { error } = isAllowed
        ? await authClient.device.approve({ userCode })
        : await authClient.device.deny({ userCode });
      if (!error) {
        return isAllowed ? "allowed" : "denied";
      }
      // Only the server's own refusal has a code. Anything else may work on a second try.
      if ("error" in error) {
        return "expired";
      }
      throw new Error("Unable to answer. Check your connection and try again.");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

const Expired = () => (
  <StepHeading title="This request has expired">
    Go back to the Re:bots app and start again.
  </StepHeading>
);

const Denied = () => {
  const leave = useMutation({ mutationFn: () => authClient.signOut() });
  if (leave.isSuccess) {
    return (
      <StepHeading title="You're signed out">
        Start again in the Re:bots app to use another account.
      </StepHeading>
    );
  }
  return (
    <>
      <StepHeading title="The app stays signed out">
        You can close this page. If it was the wrong account, sign out of this
        browser first.
      </StepHeading>
      <Button
        variant="secondary"
        size="lg"
        disabled={leave.isPending}
        onClick={() => leave.mutate()}
      >
        Sign out of this browser
      </Button>
    </>
  );
};

const Approve = ({ userCode, email }: { userCode: string; email: string }) => {
  const answer = useAnswer(userCode);
  if (answer.data === "expired") {
    return <Expired />;
  }
  if (answer.data === "allowed") {
    return (
      <StepHeading title="The app is signed in">
        Go back to Re:bots. You can close this page.
      </StepHeading>
    );
  }
  if (answer.data === "denied") {
    return <Denied />;
  }
  return (
    <>
      <StepHeading title="Sign in to the desktop app?">
        It will open the inbox of{" "}
        <strong className="text-foreground font-medium wrap-anywhere">
          {email}
        </strong>
        . Only allow it if the app shows this code.
      </StepHeading>
      <MatchingCode code={userCode} />
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="secondary"
          size="lg"
          disabled={answer.isPending}
          onClick={() => answer.mutate(false)}
        >
          Deny
        </Button>
        <Button
          size="lg"
          disabled={answer.isPending}
          onClick={() => answer.mutate(true)}
        >
          Allow
        </Button>
      </div>
    </>
  );
};

const DesktopSignInPage = () => {
  const { user_code: userCode } = Route.useSearch();
  const { email, isOpen, providers } = Route.useLoaderData();

  const content = () => {
    if (!isOpen) {
      return <Expired />;
    }
    if (email) {
      return <Approve userCode={userCode} email={email} />;
    }
    return (
      <>
        <StepHeading title="Sign in to the desktop app">
          Check that the app shows this code, then choose how to sign in.
        </StepHeading>
        <MatchingCode code={userCode} />
        <SocialSignIn
          providers={providers}
          callbackURL={`/desktop-sign-in?user_code=${userCode}`}
        />
      </>
    );
  };

  return (
    <SplitScreen>
      <SplitScreenContent>
        <Wordmark className="self-start text-3xl" />
        {content()}
      </SplitScreenContent>
      <SplitScreenPicture
        slug="night-booth"
        alt="At night, a robot leans on the counter of a lit ticket booth and hands a ticket to a smaller robot."
        className="object-[60%_60%]"
      />
    </SplitScreen>
  );
};

export const Route = createFileRoute("/desktop-sign-in")({
  ssr: false,
  validateSearch: z.object({ user_code: z.coerce.string().catch("") }).loose(),
  loaderDeps: ({ search }) => ({ userCode: search.user_code }),
  // Reading the request while signed in is what ties it to this person.
  loader: async ({ deps: { userCode } }) => {
    const [user, { providers }, request] = await Promise.all([
      getUser(),
      getSocialProviders(),
      authClient.device({ query: { user_code: userCode } }),
    ]);
    const isMine = !user || request.data?.client_id === DESKTOP_CLIENT_ID;
    return {
      email: user?.email ?? null,
      isOpen: request.data?.status === "pending" && isMine,
      providers,
    };
  },
  component: DesktopSignInPage,
});
