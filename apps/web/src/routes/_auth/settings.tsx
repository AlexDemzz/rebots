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
import { useForm } from "@tanstack/react-form";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState, useSyncExternalStore } from "react";
import { z } from "zod";

import { DeleteAccount } from "@/components/delete-account";
import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import { ShowSidebarBar } from "@/components/show-sidebar";
import { getDesktopBridge } from "@/lib/desktop";
import { toast } from "@/lib/toast";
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

const NtfyForm = ({
  initial,
}: {
  initial: { ntfyServer: string; ntfyTopic: string | null };
}) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const save = useMutation(trpc.settings.update.mutationOptions());
  const test = useMutation(
    trpc.settings.testNotification.mutationOptions({
      onSuccess: () => {
        toast.success("Sent. Check your phone.");
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );
  const form = useForm({
    defaultValues: {
      ntfyServer: initial.ntfyServer,
      ntfyTopic: initial.ntfyTopic ?? "",
    },
    validators: { onSubmit: ntfySchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({
        ntfyServer: value.ntfyServer,
        ntfyTopic: value.ntfyTopic.trim() || null,
      });
      await queryClient.invalidateQueries({
        queryKey: trpc.settings.get.queryKey(),
      });
      toast.success("Saved");
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSubmit();
      }}
      className="flex flex-col gap-4"
    >
      <FieldGroup>
        <form.Field name="ntfyServer">
          {(field) => (
            <Field
              data-invalid={field.state.meta.errors.length > 0 || undefined}
            >
              <FieldLabel htmlFor={field.name}>Server</FieldLabel>
              <Input
                id={field.name}
                type="url"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>
        <form.Field name="ntfyTopic">
          {(field) => (
            <Field
              data-invalid={field.state.meta.errors.length > 0 || undefined}
            >
              <FieldLabel htmlFor={field.name}>Topic</FieldLabel>
              <Input
                id={field.name}
                autoComplete="off"
                spellCheck={false}
                placeholder="rebots-7f3k2q9x"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
              <FieldDescription>
                Leave empty to turn phone notifications off.
              </FieldDescription>
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>
      </FieldGroup>
      <div className="flex gap-2">
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" disabled={isSubmitting}>
              Save
            </Button>
          )}
        </form.Subscribe>
        <Button
          type="button"
          variant="secondary"
          disabled={test.isPending || !initial.ntfyTopic}
          onClick={() => test.mutate()}
        >
          Send a test
        </Button>
      </div>
    </form>
  );
};

const subscribe = () => () => {
  // Changes made on this page go through state; others show on the next visit.
};

type NotificationAccess =
  | NotificationPermission
  | "unsupported"
  | "desktop-app";

const readPermission = (): NotificationAccess => {
  if (getDesktopBridge()) {
    return "desktop-app";
  }
  return "Notification" in window ? Notification.permission : "unsupported";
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
  const initial = useSyncExternalStore(
    subscribe,
    readPermission,
    (): NotificationAccess => "default"
  );
  const [requested, setRequested] = useState<NotificationPermission | null>(
    null
  );
  const permission = requested ?? initial;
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
        onRequest={async () => {
          setRequested(await Notification.requestPermission());
        }}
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

  return (
    <div className="h-full overflow-y-auto">
      <ShowSidebarBar />
      <div className="mx-auto flex max-w-2xl flex-col gap-8 px-6 py-8">
        <HeadingTitle as="h1">Settings</HeadingTitle>
        <section className="flex flex-col gap-4">
          <Heading>
            <HeadingTitle>Phone notifications</HeadingTitle>
            <HeadingDescription>
              New items are pushed through ntfy. Install the ntfy app, subscribe
              to a hard-to-guess topic, and enter it here. Anyone who knows the
              topic can read the titles, so don&apos;t use a short word.
            </HeadingDescription>
          </Heading>
          <NtfyForm initial={settings.data} />
        </section>
        <Separator />
        <DesktopNotifications />
        <Separator />
        <DeleteAccount />
      </div>
    </div>
  );
};

export const Route = createFileRoute("/_auth/settings")({
  loader: async ({ context: { queryClient, trpc } }) => {
    await queryClient.query({
      ...trpc.settings.get.queryOptions(),
      staleTime: "static",
    });
  },
  component: SettingsPage,
});
