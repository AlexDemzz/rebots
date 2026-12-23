import { CONSENT_SOURCE_HEADER } from "@rebots/auth/mcp-grant";
import { SOURCE_NAME_MAX } from "@rebots/db/inbox-types";
import type { SourceIdentity } from "@rebots/db/inbox-types";
import { Button } from "@rebots/ui/components/button";
import {
  Field,
  FieldContent,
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

import { Wordmark } from "@/components/brand/wordmark";
import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import { IdentityFields } from "@/components/sources/identity-fields";
import { SourceTile } from "@/components/sources/source-tile";
import {
  SplitScreen,
  SplitScreenContent,
  SplitScreenPicture,
} from "@/components/split-screen";
import { getUser } from "@/functions/get-user";
import { authClient, oauthRedirect } from "@/lib/auth-client";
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
      return publicClientSchema.parse(data ?? {}).client_name ?? UNNAMED_CLIENT;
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
    throw new Error(error?.message ?? "The authorization request expired.");
  }
  window.location.assign(next);
};

const ConsentPage = () => {
  const { client_id: clientId } = Route.useSearch();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const clientName = useClientName(clientId).data ?? UNNAMED_CLIENT;
  const sources = useQuery(trpc.sources.list.queryOptions());
  const [choice, setChoice] = useState<string | null>(null);
  const [identity, setIdentity] = useState<SourceIdentity>({
    name: "",
    logo: null,
  });
  const picked = choice ?? sources.data?.[0]?.id ?? NEW_SOURCE;
  const fallbackName = clientName.trim().slice(0, SOURCE_NAME_MAX);

  const createSource = useMutation(trpc.sources.create.mutationOptions());
  const answer = useMutation({
    mutationFn: async (accept: boolean) => {
      if (!accept) {
        await answerConsent(false);
        return;
      }
      if (picked !== NEW_SOURCE) {
        await answerConsent(true, picked);
        return;
      }
      const created = await createSource.mutateAsync({
        name: identity.name.trim() || fallbackName,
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
            <HeadingTitle as="h1">Connect {clientName} to Re:bots</HeadingTitle>
            <HeadingDescription>
              It will file asks to your inbox and read your answers. Its items
              show under the platform you pick.
            </HeadingDescription>
          </Heading>
          {sources.data?.length ? (
            <FieldSet>
              <FieldLegend variant="label">File its asks under</FieldLegend>
              <RadioGroup value={picked} onValueChange={setChoice}>
                {sources.data.map((source) => (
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
                      <FieldTitle>A new platform</FieldTitle>
                    </FieldContent>
                  </Field>
                </FieldLabel>
              </RadioGroup>
            </FieldSet>
          ) : null}
          {picked === NEW_SOURCE && !sources.isPending ? (
            <IdentityFields
              value={identity}
              onChange={setIdentity}
              fallbackName={fallbackName}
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
              disabled={answered || sources.isPending}
            >
              {answer.isPending ? "Connecting…" : "Allow"}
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
  validateSearch: z.object({ client_id: z.string().catch("") }).loose(),
  beforeLoad: async () => {
    if (!(await getUser())) {
      throw redirect({ to: "/login" });
    }
  },
  component: ConsentPage,
});
