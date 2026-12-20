import { Button } from "@openloops/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@openloops/ui/components/field";
import { Input } from "@openloops/ui/components/input";
import { Separator } from "@openloops/ui/components/separator";
import { Spinner } from "@openloops/ui/components/spinner";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState, useSyncExternalStore } from "react";
import { z } from "zod";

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
                placeholder="openloops-7f3k2q9x"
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
          variant="outline"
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

const readPermission = () =>
  "Notification" in window ? Notification.permission : "unsupported";

const PermissionStatus = ({
  permission,
  onRequest,
}: {
  permission: string;
  onRequest: () => void;
}) => {
  switch (permission) {
    case "granted": {
      return <p className="text-success text-xs">Enabled in this browser.</p>;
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
        <p className="text-muted-foreground text-xs">
          This browser has no notifications.
        </p>
      );
    }
    default: {
      return (
        <Button variant="outline" className="self-start" onClick={onRequest}>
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
    () => "default"
  );
  const [requested, setRequested] = useState<NotificationPermission | null>(
    null
  );
  const permission = requested ?? initial;
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold">Desktop notifications</h2>
        <p className="text-muted-foreground text-xs/relaxed">
          While the inbox is open in a tab or in the desktop app, new items
          raise a system notification.
        </p>
      </div>
      <PermissionStatus
        permission={permission}
        onRequest={async () => {
          setRequested(await Notification.requestPermission());
        }}
      />
    </section>
  );
};

const SettingsPage = () => {
  const trpc = useTRPC();
  const settings = useQuery(trpc.settings.get.queryOptions());

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-2xl flex-col gap-8 px-6 py-8">
        <h1 className="text-sm font-semibold">Settings</h1>
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-sm font-semibold">Phone notifications</h2>
            <p className="text-muted-foreground text-xs/relaxed">
              New items are pushed through ntfy. Install the ntfy app, subscribe
              to a hard-to-guess topic, and enter it here. Anyone who knows the
              topic can read the titles, so don&apos;t use a short word.
            </p>
          </div>
          {settings.data ? <NtfyForm initial={settings.data} /> : <Spinner />}
        </section>
        <Separator />
        <DesktopNotifications />
      </div>
    </div>
  );
};

export const Route = createFileRoute("/_auth/settings")({
  component: SettingsPage,
});
