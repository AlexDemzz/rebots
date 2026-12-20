import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@openloops/ui/components/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@openloops/ui/components/alert-dialog";
import { Button } from "@openloops/ui/components/button";
import { Separator } from "@openloops/ui/components/separator";
import { Spinner } from "@openloops/ui/components/spinner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { TriangleAlertIcon } from "lucide-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { CodeBlock } from "@/components/copy-button";
import type { SourceDetail } from "@/components/inbox/types";
import { openConnect } from "@/components/sources/connect-dialog";
import {
  ANSWERS_ROUTINE_RULES,
  restExample,
} from "@/components/sources/instructions";
import { KeyPanel } from "@/components/sources/key-panel";
import { AgentLine, McpServerUrl } from "@/components/sources/mcp-setup";
import { countOf } from "@/components/sources/plural";
import {
  ReplyWebhookForm,
  TestWebhookButton,
} from "@/components/sources/reply-webhook-form";
import {
  clearSetupKey,
  storeSetupKey,
  useSetupKey,
} from "@/components/sources/setup-key";
import { relativeTime, shortTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import { useOrigin } from "@/lib/use-origin";
import { useTRPC } from "@/utils/trpc";

type Delivery = SourceDetail["deliveries"][number];

const DELIVERY_STATUS = {
  delivered: "Delivered",
  pending: "Retrying",
  failed: "Failed",
  abandoned: "Gave up",
  cancelled: "Cancelled",
} as const;

const Section = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-4">
    <div className="flex flex-col gap-1">
      <h2 className="text-sm font-semibold">{title}</h2>
      {description ? (
        <p className="text-muted-foreground text-xs/relaxed">{description}</p>
      ) : null}
    </div>
    {children}
  </section>
);

const deliveryMeta = (delivery: Delivery) => {
  const parts = [
    shortTime(delivery.createdAt),
    countOf(delivery.attempts, "try", "tries"),
  ];
  if (delivery.lastStatusCode) {
    parts.push(`HTTP ${delivery.lastStatusCode}`);
  }
  return parts.join(" · ");
};

const deliveryError = (delivery: Delivery) => {
  if (!delivery.lastError || delivery.status === "delivered") {
    return null;
  }
  return delivery.lastError === `HTTP ${delivery.lastStatusCode}`
    ? null
    : delivery.lastError;
};

const Deliveries = ({ source }: { source: SourceDetail }) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const retry = useMutation(
    trpc.inbox.retryDelivery.mutationOptions({
      onSuccess: async (result) => {
        if (result.ok) {
          toast.success(result.message);
        } else {
          toast.error(result.message);
        }
        await queryClient.invalidateQueries({
          queryKey: trpc.sources.get.queryKey({ id: source.id }),
        });
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );

  if (source.deliveries.length === 0) {
    return <p className="text-muted-foreground text-xs">Nothing sent yet.</p>;
  }
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)_auto] divide-y border-y text-xs/relaxed">
      {source.deliveries.map((delivery) => {
        const error = deliveryError(delivery);
        const failed =
          delivery.status === "failed" || delivery.status === "abandoned";
        return (
          <li
            key={delivery.id}
            className="col-span-2 grid grid-cols-subgrid items-center gap-x-4 py-2"
          >
            <div className="flex min-w-0 flex-col">
              <p className="flex flex-wrap gap-x-2">
                <span
                  data-failed={failed || undefined}
                  className="data-failed:text-destructive font-medium"
                >
                  {DELIVERY_STATUS[delivery.status]}
                </span>
                <span className="font-mono">{delivery.eventType}</span>
                <span className="text-muted-foreground">
                  {deliveryMeta(delivery)}
                </span>
              </p>
              {error ? (
                <p className="text-muted-foreground [overflow-wrap:anywhere]">
                  {error}
                </p>
              ) : null}
            </div>
            {failed ? (
              <Button
                size="sm"
                variant="outline"
                disabled={retry.isPending}
                onClick={() => retry.mutate({ id: delivery.id })}
              >
                Retry
              </Button>
            ) : (
              <span />
            )}
          </li>
        );
      })}
    </ul>
  );
};

const summary = (source: SourceDetail) => {
  const filed = `${countOf(source.itemCount, "item", "items")} filed`;
  const by = source.bots.length
    ? ` by ${source.bots.map((bot) => bot.name).join(", ")}`
    : "";
  const call = source.lastSeenAt
    ? `last call ${relativeTime(source.lastSeenAt)}`
    : "no call yet";
  return `${filed}${by} · ${call}`;
};

const DisconnectSection = ({ source }: { source: SourceDetail }) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const remove = useMutation(
    trpc.sources.delete.mutationOptions({
      onSuccess: async () => {
        clearSetupKey(source.id);
        await queryClient.invalidateQueries();
        navigate({ to: "/sources" });
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );
  return (
    <Section
      title="Disconnect"
      description="Deletes the source, its items and its key. Bots using the key get 401."
    >
      <AlertDialog>
        <AlertDialogTrigger
          render={<Button variant="destructive" className="self-start" />}
        >
          Disconnect {source.name}
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect {source.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Its {countOf(source.itemCount, "item", "items")} and their history
              go too. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => remove.mutate({ id: source.id })}
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Section>
  );
};

const SourcePage = () => {
  const { sourceId } = Route.useParams();
  const trpc = useTRPC();
  const source = useQuery(trpc.sources.get.queryOptions({ id: sourceId }));
  const connected = Boolean(source.data?.lastSeenAt);
  const origin = useOrigin();
  const setupKey = useSetupKey(sourceId);
  // Once connected, a rotated key is shown only until the page is left.
  const [rotated, setRotated] = useState<{ id: string; key: string } | null>(
    null
  );
  if (rotated && rotated.id !== sourceId) {
    // The route keeps this component when only the source changes.
    setRotated(null);
  }
  useEffect(() => {
    if (connected) {
      clearSetupKey(sourceId);
    }
  }, [connected, sourceId]);
  const rotatedHere = rotated?.key ?? null;
  const revealedKey = connected ? rotatedHere : setupKey;

  if (!source.data) {
    return (
      <div className="grid h-full place-items-center">
        {source.isError ? (
          <p className="text-muted-foreground text-sm">Source not found.</p>
        ) : (
          <Spinner />
        )}
      </div>
    );
  }
  const { data } = source;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-2xl flex-col gap-8 px-6 py-8">
        <header className="flex flex-wrap items-start gap-x-4 gap-y-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h1 className="text-sm font-semibold">
              <Link
                to="/sources"
                className="text-muted-foreground focus-visible:ring-ring/40 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground rounded-sm outline-none focus-visible:ring-2"
              >
                Sources
              </Link>
              <span className="text-muted-foreground">{" / "}</span>
              {data.name}
            </h1>
            <p className="text-muted-foreground text-xs/relaxed">
              {summary(data)}
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            render={
              <Link to="/inbox" search={{ view: "needs", source: data.id }} />
            }
          >
            Open its items
          </Button>
        </header>

        {data.lastSeenAt ? null : (
          <Alert>
            <AlertTitle>Not connected yet</AlertTitle>
            <AlertDescription>
              No bot on {data.name} has used its key.
            </AlertDescription>
            <AlertAction>
              <Button size="sm" onClick={() => openConnect(data.id)}>
                Finish setup
              </Button>
            </AlertAction>
          </Alert>
        )}

        {data.replyDisabledAt ? (
          <Alert variant="destructive">
            <TriangleAlertIcon />
            <AlertTitle>Answers to {data.name} are paused</AlertTitle>
            <AlertDescription>
              {data.replyDisabledReason ?? "The webhook said it is gone."} Fix
              the webhook on {data.name}, check the URL below, then save it.
              Answers that didn&apos;t arrive are sent again.
            </AlertDescription>
          </Alert>
        ) : null}

        <Section
          title="Connect"
          description={`Add the OpenLoops MCP server to ${data.name}. Bots file asks with its tools and learn the rules from it.`}
        >
          <McpServerUrl />
          <KeyPanel
            sourceId={data.id}
            sourceName={data.name}
            keyPrefix={data.keyPrefix}
            revealedKey={revealedKey}
            onRotated={(key) =>
              connected
                ? setRotated({ id: data.id, key })
                : storeSetupKey(data.id, key)
            }
          />
          <AgentLine />
          <details className="text-xs/relaxed">
            <summary className="text-muted-foreground w-fit cursor-pointer">
              No MCP on {data.name}?
            </summary>
            <div className="flex flex-col gap-3 pt-3">
              <p className="text-muted-foreground">
                Call the same tools over HTTP with the key. whoami returns the
                rules and the route for each tool.
              </p>
              <CodeBlock
                label="Try it from a terminal"
                code={restExample(origin, revealedKey ?? undefined)}
              />
            </div>
          </details>
        </Section>

        <Separator />

        <Section
          title="Answers"
          description="Bots pick answers up when they run. Add a webhook to push each answer to them instead."
        >
          <ReplyWebhookForm
            key={data.updatedAt.getTime()}
            source={data}
            renderAfter={({ unsaved }) =>
              data.replyUrl ? (
                <TestWebhookButton sourceId={data.id} disabled={unsaved} />
              ) : null
            }
          />
          {data.replyUrl ? (
            <CodeBlock
              label="Instructions for the routine that receives the webhook"
              code={ANSWERS_ROUTINE_RULES}
            />
          ) : null}
        </Section>

        {data.replyUrl ? (
          <Section title="Recent deliveries">
            <Deliveries source={data} />
          </Section>
        ) : null}

        <Separator />

        <DisconnectSection source={data} />
      </div>
    </div>
  );
};

export const Route = createFileRoute("/_auth/sources/$sourceId")({
  component: SourcePage,
});
