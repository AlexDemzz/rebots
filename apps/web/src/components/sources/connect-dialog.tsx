import { Button } from "@openloops/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@openloops/ui/components/dialog";
import { Field, FieldError, FieldLabel } from "@openloops/ui/components/field";
import { Input } from "@openloops/ui/components/input";
import { Spinner } from "@openloops/ui/components/spinner";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { z } from "zod";

import { CopyButton } from "@/components/copy-button";
import type { SourceDetail } from "@/components/inbox/types";
import { toast } from "@/lib/toast";
import { useOrigin } from "@/lib/use-origin";
import { useTRPC } from "@/utils/trpc";

import { setupPrompt } from "./instructions";
import { clearSetupKey, storeSetupKey, useSetupKey } from "./setup-key";

// The step comes from the server (no source, no item yet, connected), so
// closing the dialog never loses progress: "Finish setup" reopens it.

interface ConnectState {
  open: boolean;
  sourceId: string | null;
}

let state: ConnectState = { open: false, sourceId: null };
const listeners = new Set<() => void>();

const setState = (next: ConnectState) => {
  state = next;
  for (const listener of listeners) {
    listener();
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const openConnect = (sourceId?: string) =>
  setState({ open: true, sourceId: sourceId ?? null });

// Keeps the source id so the content doesn't jump during the close animation.
const closeConnect = () => setState({ ...state, open: false });

export const useConnectOpen = () =>
  useSyncExternalStore(
    subscribe,
    () => state.open,
    () => false
  );

const NameStep = () => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const create = useMutation(
    trpc.sources.create.mutationOptions({
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );
  const form = useForm({
    defaultValues: { name: "" },
    validators: {
      onSubmit: z.object({
        name: z
          .string()
          .trim()
          .min(1, "Give it a name")
          .max(60, "60 characters at most"),
      }),
    },
    onSubmit: async ({ value }) => {
      // The mutation's onError already shows the failure.
      const result = await create
        .mutateAsync({ name: value.name.trim() })
        .catch(() => null);
      if (!result) {
        return;
      }
      storeSetupKey(result.source.id, result.key);
      await queryClient.invalidateQueries({
        queryKey: trpc.sources.list.queryKey(),
      });
      // The owner may have closed the dialog while the source was created.
      if (state.open && state.sourceId === null) {
        openConnect(result.source.id);
      }
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSubmit();
      }}
      className="grid gap-4"
    >
      <DialogHeader>
        <DialogTitle>Connect a platform</DialogTitle>
        <DialogDescription>
          A platform is where your bots run. Its name shows on every item they
          file.
        </DialogDescription>
      </DialogHeader>
      <form.Field name="name">
        {(field) => (
          <Field data-invalid={field.state.meta.errors.length > 0 || undefined}>
            <FieldLabel htmlFor={field.name}>Name</FieldLabel>
            <Input
              id={field.name}
              autoFocus
              autoComplete="off"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
              aria-invalid={field.state.meta.errors.length > 0 || undefined}
            />
            <FieldError errors={field.state.meta.errors} />
          </Field>
        )}
      </form.Field>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>
          Cancel
        </DialogClose>
        <form.Subscribe selector={(formState) => formState.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating…" : "Continue"}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
};

const PromptBlock = ({
  source,
  setupKey,
}: {
  source: SourceDetail;
  setupKey: string;
}) => {
  const origin = useOrigin();
  const prompt = setupPrompt({
    apiBase: origin,
    key: setupKey,
    name: source.name,
    replyMode: source.replyUrl ? "webhook" : "pull",
  });
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <pre className="bg-muted/40 max-h-48 overflow-auto rounded-lg border p-3 font-mono text-xs/relaxed [overflow-wrap:anywhere] whitespace-pre-wrap">
        {prompt}
      </pre>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <CopyButton
          autoFocus
          value={prompt}
          label="Copy prompt"
          variant="default"
          size="default"
        />
        <p className="text-muted-foreground">
          It contains the key. Paste it only into {source.name}.
        </p>
      </div>
    </div>
  );
};

// Only offered before any bot used the key, so rotating breaks nothing.
const NewKey = ({ source }: { source: SourceDetail }) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const rotate = useMutation(
    trpc.sources.rotateKey.mutationOptions({
      onSuccess: async (result) => {
        storeSetupKey(source.id, result.key);
        await queryClient.invalidateQueries({
          queryKey: trpc.sources.get.queryKey({ id: source.id }),
        });
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );
  return (
    <Button
      autoFocus
      className="self-start"
      disabled={rotate.isPending}
      onClick={() => rotate.mutate({ id: source.id })}
    >
      {rotate.isPending ? "Making…" : "Make a new key"}
    </Button>
  );
};

const waitingDescription = (source: SourceDetail, hasKey: boolean) => {
  if (hasKey) {
    return `Copy this prompt and send it to an agent on ${source.name}. It saves the key, learns the rules and files a test item.`;
  }
  return source.lastSeenAt
    ? `A bot on ${source.name} already has the key.`
    : "The key is shown only once. Make a new one to get the setup prompt again.";
};

const WaitingStatus = ({ source }: { source: SourceDetail }) => (
  <output className="text-muted-foreground flex items-center gap-2">
    <Spinner aria-hidden className="size-3.5" />
    {source.lastSeenAt
      ? `${source.name} reached the inbox, but no item arrived yet. Check what it replied.`
      : `Waiting for ${source.name}…`}
  </output>
);

const Waiting = ({ source }: { source: SourceDetail }) => {
  const setupKey = useSetupKey(source.id);
  return (
    <>
      <DialogHeader>
        <DialogTitle>Connect {source.name}</DialogTitle>
        <DialogDescription>
          {waitingDescription(source, Boolean(setupKey))}
        </DialogDescription>
      </DialogHeader>
      {setupKey ? <PromptBlock source={source} setupKey={setupKey} /> : null}
      {setupKey || source.lastSeenAt ? null : <NewKey source={source} />}
      <WaitingStatus source={source} />
      <DialogFooter>
        <Button
          variant="ghost"
          className="sm:me-auto"
          render={
            <Link
              to="/sources/$sourceId"
              params={{ sourceId: source.id }}
              onClick={closeConnect}
            />
          }
        >
          Set up by hand
        </Button>
        <DialogClose render={<Button variant="outline" />}>
          Finish later
        </DialogClose>
      </DialogFooter>
    </>
  );
};

const Connected = ({ source }: { source: SourceDetail }) => {
  const openRef = useRef<HTMLAnchorElement>(null);
  // The waiting screen held focus; move it to the next step.
  useEffect(() => {
    openRef.current?.focus();
  }, []);
  return (
    <>
      <DialogHeader>
        <DialogTitle>{source.name} is connected</DialogTitle>
        <DialogDescription>
          Its test item is in your inbox. Answer it like any other.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Close</DialogClose>
        <Button
          render={
            <Link
              ref={openRef}
              to="/inbox"
              search={{ view: "needs", source: source.id }}
              onClick={closeConnect}
            />
          }
        >
          Open inbox
        </Button>
      </DialogFooter>
    </>
  );
};

const isGone = (error: { data?: { code?: string } | null } | null) =>
  error?.data?.code === "NOT_FOUND";

const LoadState = ({
  error,
}: {
  error: { data?: { code?: string } | null } | null;
}) => (
  <>
    <DialogHeader>
      <DialogTitle>Connect a platform</DialogTitle>
    </DialogHeader>
    {error ? (
      <p className="text-muted-foreground">
        {isGone(error)
          ? "This platform was disconnected."
          : "Couldn't reach the inbox. Close and try again."}
      </p>
    ) : (
      <Spinner />
    )}
    <DialogFooter>
      <DialogClose render={<Button variant="outline" />}>Close</DialogClose>
    </DialogFooter>
  </>
);

const POLL_MS = 3000;

const ConnectStep = ({ sourceId }: { sourceId: string }) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const source = useQuery({
    ...trpc.sources.get.queryOptions({ id: sourceId }),
    retry: (count, error) => !isGone(error) && count < 3,
    refetchInterval: (query) => {
      const done = query.state.data && query.state.data.itemCount > 0;
      return done || query.state.status === "error" ? false : POLL_MS;
    },
  });
  const called = Boolean(source.data?.lastSeenAt);
  const connected = Boolean(source.data && source.data.itemCount > 0);

  useEffect(() => {
    if (called || connected) {
      queryClient.invalidateQueries({ queryKey: trpc.sources.list.queryKey() });
    }
    if (connected) {
      clearSetupKey(sourceId);
      queryClient.invalidateQueries({ queryKey: trpc.inbox.pathKey() });
    }
  }, [called, connected, sourceId, queryClient, trpc]);

  // Polling stops on an error; the global toast's Retry resumes it.
  if (!source.data || source.isError) {
    return <LoadState error={source.error} />;
  }
  return connected ? (
    <Connected source={source.data} />
  ) : (
    <Waiting source={source.data} />
  );
};

export const ConnectDialog = () => {
  const current = useSyncExternalStore(
    subscribe,
    () => state,
    () => state
  );
  return (
    <Dialog
      open={current.open}
      onOpenChange={(open) => {
        if (!open) {
          closeConnect();
        }
      }}
    >
      <DialogContent className="sm:max-w-lg">
        {current.sourceId ? (
          <ConnectStep key={current.sourceId} sourceId={current.sourceId} />
        ) : (
          <NameStep />
        )}
      </DialogContent>
    </Dialog>
  );
};
