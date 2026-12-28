import { mcpResource } from "@rebots/auth/mcp-grant";
import {
  CHECK_MESSAGE,
  FINISH_MESSAGE,
  READ_ANSWERS_MESSAGE,
  WEBHOOK_MESSAGE,
  installMessage,
} from "@rebots/client/install";
import { webhookWorks } from "@rebots/client/webhook";
import { Button } from "@rebots/ui/components/button";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
} from "@rebots/ui/components/code-block";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@rebots/ui/components/collapsible";
import { Spinner } from "@rebots/ui/components/spinner";
import { cn } from "@rebots/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import { CheckIcon, ChevronDownIcon, CopyIcon } from "lucide-react";
import { useState } from "react";
import type { ComponentProps, ReactNode } from "react";

import { useAccount } from "@/components/account-menu";
import { TurnOn, WebhookPaused } from "@/components/sources/webhook";
import type { WebhookSource } from "@/components/sources/webhook";
import { toast } from "@/lib/toast";
import { useOrigin } from "@/lib/use-origin";

import { MessageLine } from "./message-line";
import { SkillBlock } from "./skill-block";

const Step = ({
  number,
  title,
  children,
}: {
  number: number;
  title: ReactNode;
  children?: ReactNode;
}) => (
  <li className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-y-2.5">
    <span className="text-muted-foreground tabular-nums">{number}</span>
    <p className="font-medium text-pretty">{title}</p>
    {children ? (
      <div className="col-start-2 flex min-w-0 flex-col items-start gap-2.5">
        {children}
      </div>
    ) : null}
  </li>
);

/** A text to take somewhere else, and the one button that takes it. */
const CopyText = ({
  value,
  label,
  isNext,
  autoFocus,
}: {
  value: string;
  label: string;
  autoFocus?: boolean;
  /** Whether this is the one to copy now. */
  isNext: boolean;
}) => {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <CodeBlock size="sm">
        <CodeBlockContent wrap variant="message" tabIndex={-1}>
          {value}
        </CodeBlockContent>
      </CodeBlock>
      <Button
        variant={isNext ? "default" : "secondary"}
        autoFocus={autoFocus}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
          } catch {
            toast.error("Unable to copy. Select the text and copy it.");
          }
        }}
      >
        {copied ? (
          <CheckIcon data-icon="inline-start" />
        ) : (
          <CopyIcon data-icon="inline-start" />
        )}
        {copied ? "Copied" : label}
      </Button>
      <output className="sr-only">{copied ? "Copied" : null}</output>
    </>
  );
};

const Address = ({ url }: { url: string }) => (
  <CodeBlock size="sm">
    <CodeBlockContent wrap>{url}</CodeBlockContent>
    <CodeBlockActions placement="line">
      <CodeBlockCopyButton value={url} aria-label="Copy the address" />
    </CodeBlockActions>
  </CodeBlock>
);

/** What takes the place of the step before. */
const Next = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    className={cn(
      "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 flex flex-col gap-4 text-sm duration-200 ease-out",
      className
    )}
    {...props}
  />
);

const Status = ({ children }: { children: ReactNode }) => (
  <p className="text-muted-foreground flex gap-2 text-sm">
    <Spinner aria-hidden className="h-lh flex-none" />
    {children}
  </p>
);

/** For a bot that said a webhook can wake it. Told otherwise by its owner, it says so to Re:bots, and this step goes. */
export const WebhookStep = ({ source }: { source: WebhookSource }) => {
  const [hasNone, setHasNone] = useState<boolean>();
  if (hasNone) {
    return (
      <Next key="none" className="items-start">
        <p className="text-pretty">Send this message to your bot.</p>
        <CopyText value={CHECK_MESSAGE} label="Copy message" isNext autoFocus />
        <Status>Waiting for your bot…</Status>
        <Button variant="secondary" onClick={() => setHasNone(false)}>
          Back to the webhook
        </Button>
      </Next>
    );
  }
  return (
    <Next key="webhook">
      {source.replyDisabledAt ? (
        <WebhookPaused
          // Another failure is said again.
          key={source.replyDisabledAt.getTime()}
          title="The webhook didn't work"
          reason={source.replyDisabledReason}
          fix={null}
        />
      ) : (
        <p className="text-pretty">
          Your bot tells you where to find its webhook URL and key. Paste both
          here, so that each answer reaches it at once.
        </p>
      )}
      {/* Pressed to come back, the button is gone: the focus goes to what it brought. */}
      <TurnOn source={source} label="Turn on" autoFocus={hasNone === false}>
        <Button
          type="button"
          variant="secondary"
          onClick={() => setHasNone(true)}
        >
          My bot has no webhook
        </Button>
      </TurnOn>
    </Next>
  );
};

/** Its answers are settled, and its question is on its way: most often for a few seconds. */
export const QuestionStep = () => (
  <Next className="items-start">
    <Status>Waiting for its test question…</Status>
    <p className="text-pretty">If it doesn&apos;t come, send this message:</p>
    <CopyText value={FINISH_MESSAGE} label="Copy last message" isNext={false} />
  </Next>
);

/** After its first question. */
export const Connected = ({
  source,
  takesWebhook,
  onLeave,
}: {
  source: WebhookSource;
  /** What the bot said of its platform, or null when it said nothing. */
  takesWebhook: boolean | null;
  onLeave: () => void;
}) => {
  const works = webhookWorks(source);
  return (
    <Next className="items-start">
      <p className="text-pretty">
        Its test question is in your inbox.{" "}
        {works
          ? "Your answer reaches it at once."
          : `After you answer, tell your bot “${READ_ANSWERS_MESSAGE}”`}
      </p>
      <Button
        render={
          <Link to="/inbox" search={{ view: "needs", source: source.id }} />
        }
        onClick={onLeave}
      >
        Answer it
      </Button>
      {works ? null : (
        <Collapsible defaultOpen={takesWebhook === null} className="w-full">
          <CollapsibleTrigger render={<Button variant="secondary" />}>
            Set up a webhook{takesWebhook === null ? "" : " anyway"}
            <ChevronDownIcon
              data-icon="inline-end"
              className="group-aria-expanded/button:rotate-180 motion-safe:transition-transform"
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="flex flex-col gap-2.5 pt-4">
              <p className="text-pretty">
                {takesWebhook === null
                  ? "Your bot didn't say how your answers reach it. Send it this message:"
                  : "If a webhook can start a routine of your bot, each answer reaches it at once. Send it this message:"}
              </p>
              <MessageLine value={WEBHOOK_MESSAGE} />
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}
    </Next>
  );
};

/** The same for every bot: `/install` tells the bot the rest, or what to tell its owner if it can't. */
export const ConnectSteps = ({ allowed }: { allowed: boolean }) => {
  const origin = useOrigin();
  const { email } = useAccount();
  return (
    <div className="flex flex-col gap-6 text-sm">
      <ol className="flex flex-col gap-6">
        <Step number={1} title="Send this message to your bot">
          <CopyText
            value={installMessage(origin)}
            label="Copy message"
            isNext={!allowed}
          />
        </Step>
        <Step
          number={2}
          title={
            <>
              Sign in when your bot asks, as{" "}
              <span className="wrap-anywhere">{email}</span>, then choose
              “Allow”.
            </>
          }
        />
        <Step number={3} title="Then send it this message">
          <CopyText
            value={FINISH_MESSAGE}
            label="Copy last message"
            isNext={allowed}
          />
        </Step>
      </ol>
      <Status>
        {allowed
          ? "Almost there. Now send your bot the last message."
          : "Waiting for your bot…"}
      </Status>
      <Collapsible>
        <CollapsibleTrigger render={<Button variant="secondary" />}>
          It didn&apos;t work?
          <ChevronDownIcon
            data-icon="inline-end"
            className="group-aria-expanded/button:rotate-180 motion-safe:transition-transform"
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="flex flex-col gap-2.5 pt-4 text-pretty">
            <p>Add this address in your bot&apos;s settings.</p>
            <Address url={mcpResource(origin)} />
            <p>Then add this skill. It tells your bot when to use Re:bots.</p>
            <SkillBlock size="sm" />
            <p>
              Nothing changes here after “Allow”? Check that you signed in as{" "}
              <span className="wrap-anywhere">{email}</span>.
            </p>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};
