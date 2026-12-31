import { CONSENT_SOURCE_HEADER } from "@rebots/auth/mcp-grant";
import { SOURCE_NAME_MAX } from "@rebots/db/inbox-types";
import type { SourceIdentity } from "@rebots/db/inbox-types";
import { Button } from "@rebots/ui/components/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@rebots/ui/components/field";
import { RadioGroup, RadioGroupItem } from "@rebots/ui/components/radio-group";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";

import { count } from "@/analytics/posthog";
import { useCountSignUp } from "@/analytics/sign-up";
import { Wordmark } from "@/components/brand/wordmark";
import { recognizeBot } from "@/components/connect/recognize-bot";
import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import { IdentityFields } from "@/components/sources/identity-fields";
import { NewBotTile, SourceTile } from "@/components/sources/source-tile";
import {
  SplitScreen,
  SplitScreenContent,
  SplitScreenPicture,
} from "@/components/split-screen";
import { getUser } from "@/functions/get-user";
import { authClient, oauthRedirect } from "@/lib/auth-client";
import { redirectTarget } from "@/lib/redirect-target";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/utils/trpc";

const NEW_SOURCE = "new";
const UNNAMED_CLIENT = "This agent";

const publicClientSchema = z.object({ client_name: z.string().optional() });

const useClientName = (clientId: string) =>
  useQuery({
    queryKey: ["oauth-client", clientId],
    queryFn: async () => {
      const { data } = await authClient.$fetch("/oauth2/public-client", {
        query: { client_id: clientId },
      });
      return publicClientSchema.parse(data ?? {}).client_name ?? "";
    },
  });

// Better Auth signs the query it sends here; the consent call carries it back
// along with the chosen source in a per-request header.
const answerConsent = async (accept: boolean, sourceId?: string) => {
  const { data, error } = await authClient.$fetch("/oauth2/consent", {
    method: "POST",
    headers: sourceId ? { [CONSENT_SOURCE_HEADER]: sourceId } : undefined,
    body: { accept },
  });
  const next = oauthRedirect(data);
  if (error || !next) {
    throw new Error("Not connected. Start again from your bot.");
  }
  if (accept) {
    count("agent_connected", {});
  }
  window.location.assign(next);
};

/** The source an agent goes under: the one it had, or whichever the owner picks. */
const useSourceChoice = (clientId: string) => {
  const trpc = useTRPC();
  const [choice, setChoice] = useState<string | null>(null);
  const list = useQuery(trpc.sources.list.queryOptions());
  const last = useQuery(trpc.sources.lastOfAgent.queryOptions({ clientId }));
  const isLoading = list.isPending || last.isPending;
  const sources = isLoading ? [] : (list.data ?? []);
  // An agent that was never let in starts as a new source: one click must not hand it the asks and
  // answers of one that is already there.
  const picked = choice ?? (isLoading ? null : (last.data ?? NEW_SOURCE));
  return {
    sources,
    isLoading,
    picked,
    setChoice,
    /** A source whose earlier asks would open to an agent that has never seen them. */
    readsToo: sources.find(({ id }) => id === picked && id !== last.data),
  };
};

/** Where the access goes: the one thing on this page the agent can't make up. */
const Destination = ({ target }: { target: string | null }) => (
  <p className="text-sm text-pretty">
    {target ? (
      <>
        This request comes from{" "}
        <strong className="font-medium wrap-anywhere">{target}</strong>. If you
        didn&apos;t just start it there, choose “Deny”.
      </>
    ) : (
      "We can't tell which app is asking. Close this page and start again from your bot."
    )}
  </p>
);

const focusPicked = (fields: HTMLDivElement | null) =>
  fields?.querySelector<HTMLElement>("[aria-pressed=true]")?.focus();

/** How the bot will show in the inbox. Recognized most of the time, so the choice stays folded. */
const NewSource = ({
  value,
  onChange,
  fallbackName,
}: {
  value: SourceIdentity;
  onChange: (value: SourceIdentity) => void;
  fallbackName: string;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  if (isOpen) {
    return (
      <div ref={focusPicked}>
        <IdentityFields
          value={value}
          onChange={onChange}
          fallbackName={fallbackName}
        />
      </div>
    );
  }
  const name = value.name || fallbackName;
  return (
    <div className="flex items-center gap-2.5 text-sm">
      <SourceTile source={{ ...value, name }} size="sm" />
      <p className="min-w-0 flex-1 wrap-anywhere">
        Name in your inbox: <span className="font-medium">{name}</span>{" "}
        <Button
          type="button"
          variant="link"
          className="ms-1"
          onClick={() => setIsOpen(true)}
        >
          Change
        </Button>
      </p>
    </div>
  );
};

const ConsentPage = () => {
  const { client_id: clientId, redirect_uri: redirectUri } = Route.useSearch();
  const { signedUpAt } = Route.useRouteContext();
  useCountSignUp(signedUpAt);
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const givenName = useClientName(clientId).data?.trim();
  const clientName = (givenName || UNNAMED_CLIENT).slice(0, SOURCE_NAME_MAX);
  const target = redirectTarget(redirectUri);
  const { sources, picked, setChoice, isLoading, readsToo } =
    useSourceChoice(clientId);
  const [ownIdentity, setOwnIdentity] = useState<SourceIdentity>();
  const identity = ownIdentity ?? recognizeBot(clientName, redirectUri);

  const createSource = useMutation(trpc.sources.create.mutationOptions());
  const answer = useMutation({
    mutationFn: async (accept: boolean) => {
      if (!accept) {
        await answerConsent(false);
        return;
      }
      if (picked && picked !== NEW_SOURCE) {
        await answerConsent(true, picked);
        return;
      }
      const created = await createSource.mutateAsync({
        name: identity.name.trim() || clientName,
        logo: identity.logo,
      });
      try {
        await answerConsent(true, created.id);
      } catch (error) {
        // The source is there now: another try picks it instead of adding a second one.
        await queryClient.invalidateQueries({
          queryKey: trpc.sources.list.queryKey(),
        });
        setChoice(created.id);
        throw error;
      }
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Once answered, the page is on its way out: a second click must not answer again.
  const answered = answer.isPending || answer.isSuccess;

  return (
    <SplitScreen>
      <SplitScreenContent className="max-w-sm">
        <form
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault();
            answer.mutate(true);
          }}
        >
          <Wordmark className="self-start text-3xl" />
          <Heading>
            <HeadingTitle as="h1" className="wrap-anywhere">
              Let “{clientName}” send you questions?
            </HeadingTitle>
            <HeadingDescription>
              It files every question it has for you in your Re:bots inbox, even
              a yes or no, and reads your answers there.
            </HeadingDescription>
          </Heading>
          <Destination target={target} />
          {sources.length > 0 ? (
            <FieldSet>
              <FieldLegend variant="label">Which bot is it?</FieldLegend>
              <RadioGroup value={picked} onValueChange={setChoice}>
                {sources.map((source) => (
                  <FieldLabel key={source.id} htmlFor={`source-${source.id}`}>
                    <Field orientation="horizontal">
                      <RadioGroupItem
                        value={source.id}
                        id={`source-${source.id}`}
                      />
                      <FieldContent>
                        <FieldTitle>
                          <SourceTile source={source} size="xs" />
                          {source.name}
                        </FieldTitle>
                      </FieldContent>
                    </Field>
                  </FieldLabel>
                ))}
                <FieldLabel htmlFor="source-new">
                  <Field orientation="horizontal">
                    <RadioGroupItem value={NEW_SOURCE} id="source-new" />
                    <FieldContent>
                      <FieldTitle>
                        <NewBotTile />A new bot
                      </FieldTitle>
                    </FieldContent>
                  </Field>
                </FieldLabel>
              </RadioGroup>
              {readsToo ? (
                <FieldDescription>
                  It will also read every question and answer already in{" "}
                  {readsToo.name}.
                </FieldDescription>
              ) : null}
            </FieldSet>
          ) : null}
          {picked === NEW_SOURCE && !isLoading ? (
            <NewSource
              value={identity}
              onChange={setOwnIdentity}
              fallbackName={clientName}
            />
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              disabled={answered}
              onClick={() => answer.mutate(false)}
            >
              Deny
            </Button>
            <Button
              type="submit"
              size="lg"
              disabled={answered || isLoading || !picked || !target}
            >
              {answer.isPending && answer.variables ? "Connecting…" : "Allow"}
            </Button>
          </div>
        </form>
      </SplitScreenContent>
      <SplitScreenPicture
        slug="bots-arrive"
        alt="A line of small robots walks down a winding path from the setting sun, each carrying a ticket. The first one waves."
        className="object-[35%_60%]"
      />
    </SplitScreen>
  );
};

export const Route = createFileRoute("/oauth/consent")({
  ssr: false,
  validateSearch: z
    .object({
      client_id: z.string().catch(""),
      redirect_uri: z.string().catch(""),
    })
    .loose(),
  beforeLoad: async () => {
    const user = await getUser();
    if (!user) {
      throw redirect({ to: "/login" });
    }
    return { signedUpAt: user.signedUpAt };
  },
  component: ConsentPage,
});
