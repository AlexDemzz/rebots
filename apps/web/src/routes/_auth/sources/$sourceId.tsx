import {
  countOf,
  pickupLine,
  relativeTime,
  shortTime,
} from "@rebots/client/format";
import type { SourceDetail } from "@rebots/client/types";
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
import { ChevronLeftIcon, TriangleAlertIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import { PageHeader } from "@/components/page-header";
import { GUTTERS, PaneScroller } from "@/components/pane";
import { DisconnectDialog } from "@/components/sources/disconnect-dialog";
import { IdentityForm } from "@/components/sources/identity-form";
import { ANSWERS_ROUTINE_RULES } from "@/components/sources/instructions";
import { McpServerUrl } from "@/components/sources/mcp-setup";
import {
  ReplyWebhookForm,
  TestWebhookButton,
} from "@/components/sources/reply-webhook-form";
import { SourceTile } from "@/components/sources/source-tile";
import { redirectTarget } from "@/lib/redirect-target";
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

type Agent = SourceDetail["agents"][number];

const UNNAMED_AGENT = "Unnamed agent";

const NAMES = new Intl.ListFormat("en");

/** Where the access of an agent went, and when. */
const agentMeta = ({ redirectUris, connectedAt }: Agent) => {
  const targets = new Set(
    redirectUris.flatMap((uri) => redirectTarget(uri) ?? [])
  );
  return [
    targets.size > 0 ? NAMES.format(targets) : null,
    connectedAt ? `connected ${relativeTime(connectedAt)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
};

/** Who may file and read here. Each one can be cut without losing what it filed. */
const Agents = ({ source }: { source: SourceDetail }) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const disconnect = useMutation(
    trpc.sources.disconnectAgent.mutationOptions({
      onError: (error) => {
        toast.error(error.message);
      },
      onSettled: () =>
        queryClient.invalidateQueries({
          queryKey: trpc.sources.get.queryKey({ id: source.id }),
        }),
    })
  );
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)_auto] divide-y border-y text-sm">
      {source.agents.map((agent) => {
        const name = agent.name ?? UNNAMED_AGENT;
        return (
          <li
            key={agent.clientId}
            className="col-span-2 grid grid-cols-subgrid items-center gap-x-4 py-2"
          >
            <div className="flex min-w-0 flex-col">
              <p className="font-medium [overflow-wrap:anywhere]">{name}</p>
              <p className="text-muted-foreground [overflow-wrap:anywhere]">
                {agentMeta(agent)}
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              aria-label={`Disconnect the agent ${name}`}
              disabled={disconnect.isPending}
              onClick={() =>
                disconnect.mutate(
                  { id: source.id, clientId: agent.clientId },
                  {
                    onSuccess: () => {
                      toast.success(`${name} disconnected`);
                    },
                  }
                )
              }
            >
              Disconnect
            </Button>
          </li>
        );
      })}
    </ul>
  );
};

const describeAnswers = (source: SourceDetail) => {
  if (source.replyUrl && !source.replyDisabledAt) {
    return "Each answer is sent to your webhook.";
  }
  const pickup = pickupLine(source.answersCheckedAt);
  return source.replyUrl
    ? pickup
    : `${pickup} Add a webhook to send them each answer at once.`;
};

/** What came from this source, and when it last called. */
const activity = (source: SourceDetail) => {
  const filed = `${countOf(source.itemCount, "item", "items")} filed`;
  const by = source.bots.length
    ? ` by ${NAMES.format(source.bots.map((bot) => bot.name))}`
    : "";
  const call = source.lastSeenAt
    ? `Last call ${relativeTime(source.lastSeenAt)}.`
    : "No call yet.";
  return `${filed}${by}. ${call}`;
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

/** The way out of the page, on its column. The arrow stands on the edge, not the button around it. */
const BackBar = () => (
  <PageHeader>
    <Button
      size="sm"
      variant="ghost-muted"
      className="-ms-3.75 max-md:-ms-2"
      render={<Link to="/sources" />}
    >
      <ChevronLeftIcon data-icon="inline-start" className="rtl:rotate-180" />
      Back
    </Button>
  </PageHeader>
);

/** The page while there is no source to show. */
const Centered = ({ children }: { children: ReactNode }) => (
  <>
    <BackBar />
    <div className="grid min-h-0 flex-1 place-items-center">{children}</div>
  </>
);

const SourcePage = () => {
  const { sourceId } = Route.useParams();
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(
    trpc.sources.get.queryOptions({ id: sourceId })
  );

  return (
    <>
      <BackBar />
      <PaneScroller className={GUTTERS}>
        <div className="mx-auto flex max-w-2xl flex-col gap-8 px-6 pt-3 pb-12">
          <header className="flex flex-col gap-4">
            <SourceTile source={data} size="lg" />
            <div className="flex items-end gap-4">
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <h1 className="font-heading text-lg/tight font-medium [overflow-wrap:anywhere]">
                  {data.name}
                </h1>
                <p className="text-muted-foreground text-sm">
                  {activity(data)}
                </p>
              </div>
              <Button
                variant="secondary"
                className="flex-none"
                render={
                  <Link
                    to="/inbox"
                    search={{ view: "needs", source: data.id }}
                  />
                }
              >
                Open inbox
              </Button>
            </div>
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

          <IdentityForm key={data.id} source={data} />

          <Section
            title="Connect"
            description={`Add this MCP server to any agent that files under ${data.name}, then pick ${data.name} on the consent page.`}
          >
            <McpServerUrl />
          </Section>

          {data.agents.length > 0 ? (
            <Section
              title="Connected agents"
              description="Disconnect one and it is out at once. What it filed stays here."
            >
              <Agents source={data} />
            </Section>
          ) : null}

          <Section title="Answers" description={describeAnswers(data)}>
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
      </PaneScroller>
    </>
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
