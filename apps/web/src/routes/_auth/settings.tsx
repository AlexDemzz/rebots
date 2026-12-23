import type { AppRouter } from "@rebots/api/routers/index";
import { Button } from "@rebots/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@rebots/ui/components/field";
import { Input } from "@rebots/ui/components/input";
import { Separator } from "@rebots/ui/components/separator";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { inferRouterOutputs } from "@trpc/server";
import { useState } from "react";
import { z } from "zod";

import { DeleteAccount } from "@/components/delete-account";
import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import { PageHeader, PageTitle } from "@/components/page-header";
import { GUTTERS, PaneScroller } from "@/components/pane";
import { SignInMethods } from "@/components/sign-in-methods";
import { getSignInMethods } from "@/functions/get-sign-in-methods";
import { getDesktopBridge } from "@/lib/desktop";
import { toast } from "@/lib/toast";
import { useDraft } from "@/lib/use-draft";
import { useNotificationAccess } from "@/lib/use-notification-access";
import type { NotificationAccess } from "@/lib/use-notification-access";
import { useOptimisticSave } from "@/lib/use-optimistic-save";
import { useTRPC } from "@/utils/trpc";

const ntfySchema = z.object({
  ntfyServer: z.url({
    protocol: /^https?$/u,
    error: "Enter the server's https:// URL",
  }),
  ntfyTopic: z
    .string()
    .trim()
    .regex(/^[\w-]{0,64}$/u, "Letters, digits, '_' and '-' only"),
});

type NtfySettings = inferRouterOutputs<AppRouter>["settings"]["get"];

const NTFY_SCOPE = "ntfy-settings";

/** Each field saves itself when it is left. */
const NtfyForm = ({ saved }: { saved: NtfySettings }) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const settingsKey = trpc.settings.get.queryKey();
  const [server, setServer] = useDraft(saved.ntfyServer);
  const [topic, setTopic] = useDraft(saved.ntfyTopic ?? "");
  const [errors, setErrors] = useState<{
    ntfyServer?: string[];
    ntfyTopic?: string[];
  }>({});

  const save = useMutation(
    trpc.settings.update.mutationOptions(
      useOptimisticSave<NtfySettings>({
        mutationKey: trpc.settings.update.mutationKey(),
        scope: NTFY_SCOPE,
        queryKeys: [settingsKey],
        read: () => queryClient.getQueryData(settingsKey),
        show: (values) => queryClient.setQueryData(settingsKey, values),
        retry: (values) => save.mutate(values),
      })
    )
  );
  const test = useMutation(
    trpc.settings.testNotification.mutationOptions({
      // After a save that leaving a field for this button has just started.
      scope: { id: NTFY_SCOPE },
      onSuccess: () => {
        toast.success("Sent. Check your phone.");
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );

  const commit = () => {
    const parsed = ntfySchema.safeParse({
      ntfyServer: server,
      ntfyTopic: topic,
    });
    setErrors(parsed.success ? {} : z.flattenError(parsed.error).fieldErrors);
    if (!parsed.success) {
      return;
    }
    const next = {
      ntfyServer: parsed.data.ntfyServer,
      ntfyTopic: parsed.data.ntfyTopic || null,
    };
    setTopic(next.ntfyTopic ?? "");
    if (
      next.ntfyServer !== saved.ntfyServer ||
      next.ntfyTopic !== saved.ntfyTopic
    ) {
      save.mutate(next);
    }
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        commit();
      }}
      className="flex flex-col gap-4"
    >
      <FieldGroup>
        <Field data-invalid={errors.ntfyServer ? true : undefined}>
          <FieldLabel htmlFor="ntfyServer">Server</FieldLabel>
          <Input
            id="ntfyServer"
            type="url"
            value={server}
            aria-invalid={errors.ntfyServer ? true : undefined}
            onBlur={commit}
            onChange={(event) => setServer(event.target.value)}
          />
          <FieldError
            errors={errors.ntfyServer?.map((message) => ({ message }))}
          />
        </Field>
        <Field data-invalid={errors.ntfyTopic ? true : undefined}>
          <FieldLabel htmlFor="ntfyTopic">Topic</FieldLabel>
          <Input
            id="ntfyTopic"
            autoComplete="off"
            spellCheck={false}
            placeholder="rebots-7f3k2q9x"
            value={topic}
            aria-invalid={errors.ntfyTopic ? true : undefined}
            onBlur={commit}
            onChange={(event) => setTopic(event.target.value)}
          />
          <FieldDescription>
            Leave empty to turn phone notifications off.
          </FieldDescription>
          <FieldError
            errors={errors.ntfyTopic?.map((message) => ({ message }))}
          />
        </Field>
      </FieldGroup>
      {/* With two fields, Enter only submits a form that has a button for it. */}
      <button type="submit" hidden>
        Save
      </button>
      <Button
        type="button"
        variant="secondary"
        className="self-start"
        disabled={test.isPending || !saved.ntfyTopic}
        onClick={() => test.mutate()}
      >
        Send a test
      </Button>
    </form>
  );
};

const PermissionStatus = ({
  permission,
  onRequest,
  onTestDesktop,
}: {
  permission: NotificationAccess;
  onRequest: () => void;
  onTestDesktop: () => void;
}) => {
  switch (permission) {
    case "desktop-app": {
      return (
        <div className="flex items-center gap-3">
          <p className="text-success text-sm">
            Active in the Re:bots desktop app.
          </p>
          <Button variant="secondary" size="sm" onClick={onTestDesktop}>
            Send test
          </Button>
        </div>
      );
    }
    case "granted": {
      return <p className="text-success text-sm">Enabled in this browser.</p>;
    }
    case "denied": {
      return (
        <p className="text-muted-foreground text-xs">
          Blocked in this browser&apos;s site settings.
        </p>
      );
    }
    case "unsupported": {
      return (
        <p className="text-muted-foreground text-sm">
          This browser has no notifications.
        </p>
      );
    }
    default: {
      return (
        <Button variant="secondary" className="self-start" onClick={onRequest}>
          Turn on
        </Button>
      );
    }
  }
};

const DesktopNotifications = () => {
  const permission = useNotificationAccess();
  return (
    <section className="flex flex-col gap-3">
      <Heading>
        <HeadingTitle>Desktop notifications</HeadingTitle>
        <HeadingDescription>
          New items raise a system notification while Re:bots runs in the
          background or in a tab.
        </HeadingDescription>
      </Heading>
      <PermissionStatus
        permission={permission}
        onRequest={() => Notification.requestPermission()}
        onTestDesktop={async () => {
          const ok = await getDesktopBridge()?.notify({
            title: "Re:bots",
            body: "Native desktop notifications work.",
          });
          if (!ok) {
            toast.error("Check system notification permissions for Re:bots.");
          }
        }}
      />
    </section>
  );
};

const SettingsPage = () => {
  const trpc = useTRPC();
  const settings = useSuspenseQuery(trpc.settings.get.queryOptions());
  const signInMethods = Route.useLoaderData();

  return (
    <>
      <PageHeader>
        <PageTitle>Settings</PageTitle>
      </PageHeader>
      <PaneScroller className={GUTTERS}>
        <div className="mx-auto flex max-w-2xl flex-col gap-8 px-6 pt-3 pb-12">
          <section className="flex flex-col gap-4">
            <Heading>
              <HeadingTitle>Phone notifications</HeadingTitle>
              <HeadingDescription>
                New items are pushed through ntfy. Install the ntfy app,
                subscribe to a hard-to-guess topic, and enter it here. Anyone
                who knows the topic can read the titles, so don&apos;t use a
                short word.
              </HeadingDescription>
            </Heading>
            <NtfyForm saved={settings.data} />
          </section>
          <Separator />
          <DesktopNotifications />
          <Separator />
          {signInMethods.length > 0 && (
            <>
              <SignInMethods methods={signInMethods} />
              <Separator />
            </>
          )}
          <DeleteAccount />
        </div>
      </PaneScroller>
    </>
  );
};

export const Route = createFileRoute("/_auth/settings")({
  loader: async ({ context: { queryClient, trpc } }) => {
    const [signInMethods] = await Promise.all([
      getSignInMethods(),
      queryClient.query({
        ...trpc.settings.get.queryOptions(),
        staleTime: "static",
      }),
    ]);
    return signInMethods;
  },
  component: SettingsPage,
});
