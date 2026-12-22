import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@rebots/ui/components/alert";
import { Button } from "@rebots/ui/components/button";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@rebots/ui/components/code-block";
import { Separator } from "@rebots/ui/components/separator";
import { Spinner } from "@rebots/ui/components/spinner";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import {
  Link,
  createFileRoute,
  notFound,
  useNavigate,
} from "@tanstack/react-router";
import { TriangleAlertIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import type { SourceDetail } from "@/components/inbox/types";
import { ShowSidebarBar } from "@/components/show-sidebar";
import { DisconnectDialog } from "@/components/sources/disconnect-dialog";
import { IdentityForm } from "@/components/sources/identity-form";
import { ANSWERS_ROUTINE_RULES } from "@/components/sources/instructions";
import { AgentLine, McpServerUrl } from "@/components/sources/mcp-setup";
import { countOf } from "@/components/sources/plural";
import {
  ReplyWebhookForm,
  TestWebhookButton,
} from "@/components/sources/reply-webhook-form";
import { SourceTile } from "@/components/sources/source-tile";
import { relativeTime, shortTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/utils/trpc";
import { trpcErrorCode } from "@/utils/trpc-error";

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
    <Heading>
      <HeadingTitle>{title}</HeadingTitle>
      {description ? (
        <HeadingDescription>{description}</HeadingDescription>
      ) : null}
    </Heading>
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
    return <p className="text-muted-foreground text-sm">Nothing sent yet.</p>;
  }
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)_auto] divide-y border-y text-sm">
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
                variant="secondary"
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
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  return (
    <Section
      title="Disconnect"
      description="Deletes the source and its items. Its agents lose access to the inbox."
    >
      <Button
        variant="destructive"
        className="self-start"
        onClick={() => setOpen(true)}
      >
        Disconnect {source.name}
      </Button>
      <DisconnectDialog
        source={source}
        open={open}
        onOpenChange={setOpen}
        onDisconnected={() => navigate({ to: "/sources" })}
      />
    </Section>
  );
};

const Centered = ({ children }: { children: ReactNode }) => (
  <div className="grid h-full place-items-center">{children}</div>
);

const SourcePage = () => {
  const { sourceId } = Route.useParams();
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(
    trpc.sources.get.queryOptions({ id: sourceId })
  );

  return (
    <div className="h-full overflow-y-auto">
      <ShowSidebarBar />
      <div className="mx-auto flex max-w-2xl flex-col gap-8 px-6 py-8">
        <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <SourceTile source={data} size="lg" />
          <Heading className="flex-1">
            <HeadingTitle as="h1">
              <Link
                to="/sources"
                className="text-muted-foreground focus-visible:ring-ring/50 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground rounded-lg outline-none focus-visible:ring-3"
              >
                Sources
              </Link>
              <span className="text-muted-foreground">{" / "}</span>
              {data.name}
            </HeadingTitle>
            <HeadingDescription>{summary(data)}</HeadingDescription>
          </Heading>
          <Button
            size="sm"
            variant="secondary"
            render={
              <Link to="/inbox" search={{ view: "needs", source: data.id }} />
            }
          >
            Open its items
          </Button>
        </header>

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
          title="Identity"
          description="How this source looks in your inbox."
        >
          <IdentityForm key={data.id} source={data} />
        </Section>

        <Section
          title="Connect"
          description={`Add this MCP server to any agent that files under ${data.name}, then pick ${data.name} on the consent page.`}
        >
          <McpServerUrl />
          <AgentLine />
        </Section>

        <Section
          title="Answers"
          description="Bots pick answers up when they run. Add a webhook to push each answer to them instead."
        >
          <ReplyWebhookForm
            key={`${data.id} ${data.replyUrl} ${data.replyAuth}`}
            source={data}
            renderAfter={({ unsaved, savedAt }) =>
              data.replyUrl ? (
                <TestWebhookButton
                  key={savedAt}
                  sourceId={data.id}
                  disabled={unsaved}
                />
              ) : null
            }
          />
          {data.replyUrl ? (
            <CodeBlock size="sm">
              <CodeBlockHeader>
                <CodeBlockTitle>
                  Instructions for the routine that receives the webhook
                </CodeBlockTitle>
                <CodeBlockActions>
                  <CodeBlockCopyButton
                    value={ANSWERS_ROUTINE_RULES}
                    aria-label="Copy the routine instructions"
                  />
                </CodeBlockActions>
              </CodeBlockHeader>
              <CodeBlockContent wrap className="max-h-96">
                {ANSWERS_ROUTINE_RULES}
              </CodeBlockContent>
            </CodeBlock>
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
  // Deliveries are dated in local time, which only the browser can write.
  ssr: "data-only",
  loader: async ({ context: { queryClient, trpc }, params: { sourceId } }) => {
    try {
      await queryClient.query({
        ...trpc.sources.get.queryOptions({ id: sourceId }),
        staleTime: "static",
      });
    } catch (error) {
      throw trpcErrorCode(error) === "NOT_FOUND" ? notFound() : error;
    }
  },
  pendingComponent: () => (
    <Centered>
      <Spinner />
    </Centered>
  ),
  notFoundComponent: () => (
    <Centered>
      <p className="text-muted-foreground text-sm">Source not found.</p>
    </Centered>
  ),
  component: SourcePage,
});
