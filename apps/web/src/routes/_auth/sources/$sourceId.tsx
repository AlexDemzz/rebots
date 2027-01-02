import { WEBHOOK_ID } from "@rebots/api/inbox/agent-rules";
import { countOf, relativeTime } from "@rebots/client/format";
import type { SourceDetail } from "@rebots/client/types";
import { Button } from "@rebots/ui/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@rebots/ui/components/collapsible";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@rebots/ui/components/empty";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@rebots/ui/components/item";
import { ItemInsetSeparator } from "@rebots/ui/components/item-inset-separator";
import { Spinner } from "@rebots/ui/components/spinner";
import { IconChevronDown, IconChevronLeft } from "@tabler/icons-react";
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
import { useState } from "react";
import type { ReactNode } from "react";

import {
  Heading,
  HeadingActions,
  HeadingDescription,
  HeadingMedia,
  HeadingTitle,
} from "@/components/heading";
import { Page, PageBar } from "@/components/page";
import { openConnect } from "@/components/sources/connect-dialog";
import { DisconnectDialog } from "@/components/sources/disconnect-dialog";
import { IdentityForm } from "@/components/sources/identity-form";
import { SourceTile } from "@/components/sources/source-tile";
import { Webhook } from "@/components/sources/webhook";
import { redirectTarget } from "@/lib/redirect-target";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/utils/trpc";
import { trpcErrorCode } from "@/utils/trpc-error";

const Section = ({
  id,
  title,
  description,
  children,
}: {
  id?: string;
  title: string;
  description?: string;
  children: ReactNode;
}) => (
  <section id={id} className="flex scroll-mt-6 flex-col gap-4">
    <Heading>
      <HeadingTitle>{title}</HeadingTitle>
      {description ? (
        <HeadingDescription>{description}</HeadingDescription>
      ) : null}
    </Heading>
    {children}
  </section>
);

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
    <ItemGroup variant="card">
      {source.agents.map((agent) => {
        const name = agent.name ?? UNNAMED_AGENT;
        return (
          <Item key={agent.clientId} render={<li />} size="sm">
            <ItemContent>
              <ItemTitle>{name}</ItemTitle>
              <ItemDescription>{agentMeta(agent)}</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button
                size="sm"
                variant="secondary"
                aria-label={`Disconnect ${name}`}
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
            </ItemActions>
            <ItemInsetSeparator aria-hidden />
          </Item>
        );
      })}
    </ItemGroup>
  );
};

/** More would push the line under the name to a second one. */
const MAX_NAMES = 3;

/** What came from this source, and when it last called. */
const activity = (source: SourceDetail) => {
  const filed = `${countOf(source.itemCount, "item", "items")} filed`;
  const names = source.bots.map((bot) => bot.name);
  const by = names.length
    ? ` by ${names.length > MAX_NAMES ? countOf(names.length, "bot", "bots") : NAMES.format(names)}`
    : "";
  const call = source.lastSeenAt
    ? `Last call ${relativeTime(source.lastSeenAt)}.`
    : "No call yet.";
  return `${filed}${by}. ${call}`;
};

const DeleteSection = ({ source }: { source: SourceDetail }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  return (
    <Section
      title="Delete"
      description="Its questions and answers go too, and its bots lose access to Re:bots."
    >
      <Button
        variant="destructive"
        className="self-start"
        onClick={() => setOpen(true)}
      >
        Delete {source.name}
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
const BackLink = () => (
  <Button
    size="sm"
    variant="ghost-muted"
    className="-ms-3.75 max-md:-ms-2"
    render={<Link to="/sources" />}
  >
    <IconChevronLeft data-icon="inline-start" className="rtl:rotate-180" />
    Back
  </Button>
);

/** The page while there is no source to show. */
const Centered = ({ children }: { children: ReactNode }) => (
  <>
    <PageBar>
      <BackLink />
    </PageBar>
    <div className="grid min-h-0 flex-1 place-items-center pb-12">
      {children}
    </div>
  </>
);

const SourcePage = () => {
  const { sourceId } = Route.useParams();
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(
    trpc.sources.get.queryOptions({ id: sourceId })
  );

  return (
    <Page bar={<BackLink />}>
      <Heading>
        <HeadingMedia>
          <SourceTile source={data} size="lg" />
        </HeadingMedia>
        <HeadingTitle as="h1" className="wrap-anywhere">
          {data.name}
        </HeadingTitle>
        <HeadingDescription>{activity(data)}</HeadingDescription>
        <HeadingActions>
          <Button
            variant="secondary"
            render={
              <Link to="/inbox" search={{ view: "needs", source: data.id }} />
            }
          >
            Open inbox
          </Button>
        </HeadingActions>
      </Heading>

      <Section id={WEBHOOK_ID} title="Webhook">
        <Webhook key={data.id} source={data} />
      </Section>

      <Section title="Connected bots">
        {data.agents.length > 0 ? <Agents source={data} /> : null}
        <Button
          variant="secondary"
          className="self-start"
          onClick={openConnect}
        >
          Connect {data.agents.length > 0 ? "another" : "a"} bot
        </Button>
      </Section>

      <Section title="Platform and name">
        <Collapsible>
          <CollapsibleTrigger render={<Button variant="secondary" />}>
            Change
            <IconChevronDown
              data-icon="inline-end"
              className="group-aria-expanded/button:rotate-180"
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="pt-4">
              <IdentityForm key={data.id} source={data} />
            </div>
          </CollapsibleContent>
        </Collapsible>
      </Section>

      <DeleteSection source={data} />
    </Page>
  );
};

export const Route = createFileRoute("/_auth/sources/$sourceId")({
  // The page tells how long ago things happened, by the clock of the browser.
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
      <Empty>
        <EmptyHeader>
          <EmptyTitle>
            <h1>Bot not found</h1>
          </EmptyTitle>
          <EmptyDescription>It may have been deleted.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </Centered>
  ),
  component: SourcePage,
});
