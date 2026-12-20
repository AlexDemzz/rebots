import { Button } from "@openloops/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@openloops/ui/components/field";
import { Input } from "@openloops/ui/components/input";
import { Spinner } from "@openloops/ui/components/spinner";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckIcon, CircleDashedIcon } from "lucide-react";
import type { ReactNode } from "react";
import { z } from "zod";

import type { SourceDetail } from "@/components/inbox/types";
import { KeyPanel, KeyReveal } from "@/components/sources/key-panel";
import { countOf } from "@/components/sources/plural";
import {
  ReplyWebhookForm,
  TestWebhookButton,
} from "@/components/sources/reply-webhook-form";
import { TeachBots } from "@/components/sources/teach-bots";
import {
  clearWizardKey,
  storeWizardKey,
  useWizardKey,
} from "@/components/sources/wizard-key";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/utils/trpc";

const STEPS = ["Name it", "Route answers", "Teach the bots", "Check"] as const;

const LINK_CLASS =
  "rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground";

type GoTo = (next: number, id?: string) => unknown;

const StepSection = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-5">
    <div className="flex flex-col gap-1">
      <h2 className="text-sm font-semibold">{title}</h2>
      {description ? (
        <p className="text-muted-foreground text-xs/relaxed">{description}</p>
      ) : null}
    </div>
    {children}
  </section>
);

const StepList = ({
  step,
  sourceId,
}: {
  step: number;
  sourceId: string | undefined;
}) => {
  const stored = useWizardKey(sourceId);
  // Until the owner confirms the key is saved, the only way on is "I saved it".
  const open = Boolean(sourceId) && !(stored && !stored.saved);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Steps">
      {STEPS.map((label, index) => {
        const linked = open && index !== step;
        return (
          <li
            key={label}
            aria-current={index === step ? "step" : undefined}
            data-done={(sourceId && index < step) || undefined}
            className="border-muted text-muted-foreground aria-[current=step]:border-primary aria-[current=step]:text-foreground data-done:border-primary/40 border-t-2 pt-2 text-xs font-medium"
          >
            {linked ? (
              <Link
                to="/sources/new"
                search={{ source: sourceId, step: index }}
                className={LINK_CLASS}
              >
                {label}
              </Link>
            ) : (
              label
            )}
          </li>
        );
      })}
    </ol>
  );
};

const NameStep = ({ goTo }: { goTo: GoTo }) => {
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
      const result = await create.mutateAsync({ name: value.name.trim() });
      storeWizardKey(result.source.id, { key: result.key, saved: false });
      await queryClient.invalidateQueries({
        queryKey: trpc.sources.list.queryKey(),
      });
      goTo(0, result.source.id);
    },
  });

  return (
    <StepSection
      title="Name it"
      description="One source per platform, or per dispatcher routine if a platform routes for several bots."
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          form.handleSubmit();
        }}
        className="flex flex-col gap-4"
      >
        <form.Field name="name">
          {(field) => (
            <Field
              data-invalid={field.state.meta.errors.length > 0 || undefined}
            >
              <FieldLabel htmlFor={field.name}>Platform name</FieldLabel>
              <Input
                id={field.name}
                autoFocus
                autoComplete="off"
                placeholder="OpenBot"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                aria-invalid={field.state.meta.errors.length > 0 || undefined}
              />
              <FieldDescription>
                Shown next to every item its bots file.
              </FieldDescription>
              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button
              type="submit"
              className="self-start"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Creating…" : "Create and show the key"}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </StepSection>
  );
};

const KeyStep = ({ source, goTo }: { source: SourceDetail; goTo: GoTo }) => {
  const stored = useWizardKey(source.id);

  if (!stored) {
    return (
      <StepSection
        title="Save the key"
        description={`${source.name} is created. Its key was shown once. If you lost it, rotate it on the next step.`}
      >
        <Button className="self-start" onClick={() => goTo(1)}>
          Continue
        </Button>
      </StepSection>
    );
  }

  return (
    <StepSection
      title="Save the key"
      description={`Bots on ${source.name} send this key when they file items.`}
    >
      <KeyReveal value={stored.key}>
        <Button
          className="self-start"
          onClick={() => {
            storeWizardKey(source.id, { ...stored, saved: true });
            goTo(1);
          }}
        >
          {stored.saved ? "Continue" : "I saved it"}
        </Button>
      </KeyReveal>
    </StepSection>
  );
};

const RouteStep = ({ source, goTo }: { source: SourceDetail; goTo: GoTo }) => (
  <StepSection
    title="Route answers back"
    description="When you answer, the inbox sends the answer to the bot that asked. Pick how it gets there."
  >
    <ReplyWebhookForm
      key={source.updatedAt.getTime()}
      source={source}
      renderAfter={({ unsaved }) => (
        <>
          {source.replyUrl ? (
            <TestWebhookButton sourceId={source.id} disabled={unsaved} />
          ) : null}
          <div className="flex flex-wrap items-center gap-3 border-t pt-4">
            <Button type="button" disabled={unsaved} onClick={() => goTo(2)}>
              Continue
            </Button>
            {unsaved ? (
              <span className="text-muted-foreground text-xs">
                Save your changes first.
              </span>
            ) : null}
          </div>
        </>
      )}
    />
  </StepSection>
);

const TeachStep = ({ source, goTo }: { source: SourceDetail; goTo: GoTo }) => {
  const stored = useWizardKey(source.id);
  return (
    <StepSection
      title="Teach the bots"
      description="Give every bot on this platform the key and the rules. Paste the rules where the bots keep their standing instructions."
    >
      <KeyPanel
        sourceId={source.id}
        sourceName={source.name}
        keyPrefix={source.keyPrefix}
        revealedKey={stored && !stored.saved ? stored.key : null}
        onRotated={(key) => storeWizardKey(source.id, { key, saved: false })}
      />
      <TeachBots
        replyMode={source.replyUrl ? "webhook" : "pull"}
        apiKey={stored?.key}
      />
      <Button className="self-start" onClick={() => goTo(3)}>
        Continue
      </Button>
    </StepSection>
  );
};

const CheckLine = ({ done, children }: { done: boolean; children: string }) => (
  <li className="flex items-center gap-2">
    {done ? (
      <CheckIcon aria-hidden className="text-success size-3.5 flex-none" />
    ) : (
      <CircleDashedIcon
        aria-hidden
        className="text-muted-foreground size-3.5 flex-none"
      />
    )}
    <span className={done ? undefined : "text-muted-foreground"}>
      {children}
    </span>
  </li>
);

const botCallLine = (source: SourceDetail) => {
  if (source.lastSeenAt) {
    return "A bot called the inbox.";
  }
  return source.sampleFiled
    ? "Sample filed. No bot has called yet."
    : "No bot has called yet.";
};

const CheckStep = ({ initial }: { initial: SourceDetail }) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const live = useQuery({
    ...trpc.sources.get.queryOptions({ id: initial.id }),
    refetchInterval: 4000,
  });
  const source = live.data ?? initial;
  const sample = useMutation(
    trpc.sources.fileSample.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({
          queryKey: trpc.sources.get.queryKey({ id: source.id }),
        });
        await queryClient.invalidateQueries({ queryKey: trpc.inbox.pathKey() });
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );

  return (
    <StepSection
      title="Check the connection"
      description="Ask one bot to file an item, or run the curl command. This page checks every few seconds."
    >
      <ul className="flex flex-col gap-3 text-xs/relaxed">
        <CheckLine done={Boolean(source.lastSeenAt)}>
          {botCallLine(source)}
        </CheckLine>
        <CheckLine done={source.itemCount > 0}>
          {source.itemCount > 0
            ? `${countOf(source.itemCount, "item", "items")} filed.`
            : "No item filed yet."}
        </CheckLine>
        {source.replyUrl ? (
          <CheckLine done={Boolean(source.lastAnswerReachedAt)}>
            {source.lastAnswerReachedAt
              ? `An answer reached ${source.name}.`
              : `No answer has reached ${source.name} yet. Answer an item a bot filed to try it.`}
          </CheckLine>
        ) : null}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          disabled={sample.isPending || source.sampleFiled}
          onClick={() => sample.mutate({ id: source.id })}
        >
          File a sample item
        </Button>
        <Button
          render={
            <Link
              to="/inbox"
              search={{ view: "needs", source: source.id }}
              onClick={() => clearWizardKey(source.id)}
            />
          }
        >
          Open the inbox
        </Button>
      </div>
    </StepSection>
  );
};

const WizardStep = ({
  step,
  sourceId,
  source,
  goTo,
}: {
  step: number;
  sourceId: string | undefined;
  source: SourceDetail | undefined;
  goTo: GoTo;
}) => {
  if (!sourceId) {
    return <NameStep goTo={goTo} />;
  }
  if (!source) {
    return <Spinner />;
  }
  switch (step) {
    case 0: {
      return <KeyStep source={source} goTo={goTo} />;
    }
    case 1: {
      return <RouteStep source={source} goTo={goTo} />;
    }
    case 2: {
      return <TeachStep source={source} goTo={goTo} />;
    }
    default: {
      return <CheckStep initial={source} />;
    }
  }
};

const ConnectWizard = () => {
  const { source: sourceId, step } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const trpc = useTRPC();
  const source = useQuery({
    ...trpc.sources.get.queryOptions({ id: sourceId ?? "" }),
    enabled: Boolean(sourceId),
  });
  const goTo: GoTo = (next, id = sourceId) =>
    navigate({ search: { source: id, step: next } });
  const current = sourceId ? step : 0;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-2xl flex-col gap-8 px-6 py-8">
        <header className="flex flex-col gap-1">
          <h1 className="text-sm font-semibold">
            <Link
              to="/sources"
              className={`text-muted-foreground ${LINK_CLASS}`}
            >
              Sources
            </Link>
            <span className="text-muted-foreground">{" / "}</span>
            Connect a platform
          </h1>
          <p className="text-muted-foreground text-xs/relaxed">
            Any platform works if its bots can make an HTTP request.
          </p>
        </header>

        <StepList step={current} sourceId={sourceId} />

        <WizardStep
          step={current}
          sourceId={sourceId}
          source={source.data}
          goTo={goTo}
        />
      </div>
    </div>
  );
};

export const Route = createFileRoute("/_auth/sources/new")({
  validateSearch: z.object({
    source: z.string().optional().catch(undefined),
    step: z.number().int().min(0).max(3).default(0).catch(0),
  }),
  component: ConnectWizard,
});
