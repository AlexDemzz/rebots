import { DESKTOP_CLIENT_ID } from "@rebots/auth/desktop";
import { Button } from "@rebots/ui/components/button";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { z } from "zod";

import { Wordmark } from "@/components/brand/wordmark";
import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import { SocialSignIn } from "@/components/social-sign-in";
import {
  SplitScreen,
  SplitScreenContent,
  SplitScreenPicture,
} from "@/components/split-screen";
import { getSocialProviders } from "@/functions/get-social-providers";
import { getUser } from "@/functions/get-user";
import { authClient } from "@/lib/auth-client";
import { spacedCode } from "@/lib/device-code";
import { toast } from "@/lib/toast";

const Message = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <Heading>
    <HeadingTitle as="h1">{title}</HeadingTitle>
    <HeadingDescription>{children}</HeadingDescription>
  </Heading>
);

const Code = ({ code }: { code: string }) => (
  <strong className="text-foreground font-medium tabular-nums">
    {spacedCode(code)}
  </strong>
);

const useAnswer = (userCode: string) =>
  useMutation({
    mutationFn: async (isAllowed: boolean) => {
      const { error } = isAllowed
        ? await authClient.device.approve({ userCode })
        : await authClient.device.deny({ userCode });
      if (error) {
        throw new Error("This request has expired. Start again in the app.");
      }
      return isAllowed;
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

const Approve = ({ userCode, email }: { userCode: string; email: string }) => {
  const answer = useAnswer(userCode);
  const leave = useMutation({ mutationFn: () => authClient.signOut() });
  if (leave.isSuccess) {
    // The request already belongs to the account that just left.
    return (
      <Message title="You're signed out">
        Go back to the Re:bots app and start again to use another account.
      </Message>
    );
  }
  if (answer.isSuccess) {
    return answer.data ? (
      <Message title="The app is signed in">
        Go back to Re:bots. You can close this page.
      </Message>
    ) : (
      <Message title="The app stays signed out">
        You can close this page.
      </Message>
    );
  }
  return (
    <>
      <Message title="Sign in to the desktop app?">
        It will open the inbox of {email}. Only allow it if you just asked for
        it in the app, and if the app shows the same code:{" "}
        <Code code={userCode} />
      </Message>
      <div className="flex justify-end gap-2">
        <Button
          variant="secondary"
          disabled={answer.isPending}
          onClick={() => answer.mutate(false)}
        >
          Deny
        </Button>
        <Button disabled={answer.isPending} onClick={() => answer.mutate(true)}>
          Allow
        </Button>
      </div>
      <Button
        variant="link"
        className="self-start"
        disabled={leave.isPending}
        onClick={() => leave.mutate()}
      >
        Use another account
      </Button>
    </>
  );
};

const DesktopSignInPage = () => {
  const { user_code: userCode } = Route.useSearch();
  const { email, isOpen, providers } = Route.useLoaderData();

  const content = () => {
    if (!isOpen) {
      return (
        <Message title="This request has expired">
          Go back to the Re:bots app and start again.
        </Message>
      );
    }
    if (email) {
      return <Approve userCode={userCode} email={email} />;
    }
    return (
      <>
        <Message title="Sign in to the desktop app">
          The app shows the same code: <Code code={userCode} />
        </Message>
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
        <Wordmark className="self-start text-2xl" />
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
