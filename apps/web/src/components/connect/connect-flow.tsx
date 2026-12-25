import { mcpResource } from "@rebots/auth/mcp-grant";
import { installMessage } from "@rebots/client/install";
import { Avatar, AvatarFallback } from "@rebots/ui/components/avatar";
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
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@rebots/ui/components/toggle-group";
import {
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  ExternalLinkIcon,
  PlusIcon,
} from "lucide-react";
import { useState } from "react";
import type { ComponentProps, ReactNode } from "react";

import { useAccount } from "@/components/account-menu";
import { SourceTile } from "@/components/sources/source-tile";
import { toast } from "@/lib/toast";
import { useOrigin } from "@/lib/use-origin";

import {
  BOTS,
  calledName,
  claudeCodeCommand,
  claudeConnectorUrl,
} from "./bots";
import type { Bot, BotId } from "./bots";

/** Stands where a bot that has no name yet will show its logo. */
export const NewBotTile = ({
  size,
}: Pick<ComponentProps<typeof Avatar>, "size">) => (
  <Avatar aria-hidden variant="tile" size={size}>
    <AvatarFallback>
      <PlusIcon className="size-[64%]" />
    </AvatarFallback>
  </Avatar>
);

export const BotPicker = ({ onPick }: { onPick: (id: BotId) => void }) => (
  <div className="@container w-full">
    <ToggleGroup
      aria-label="Which bot do you use?"
      variant="outline"
      size="tile"
      value={[]}
      onValueChange={([id]) => {
        if (id) {
          onPick(id as BotId);
        }
      }}
      className="grid w-full grid-cols-2 items-stretch @md:grid-cols-4"
    >
      {BOTS.map((bot) => (
        <ToggleGroupItem key={bot.id} value={bot.id}>
          {bot.logo ? (
            <SourceTile source={bot} size="sm" />
          ) : (
            <NewBotTile size="sm" />
          )}
          {bot.name}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  </div>
);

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
  kind = "message",
}: {
  value: string;
  label: string;
  /** `code` for what a machine reads: a command, an address. */
  kind?: "code" | "message";
}) => {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <CodeBlock size="sm">
        <CodeBlockContent wrap variant={kind} tabIndex={-1}>
          {value}
        </CodeBlockContent>
      </CodeBlock>
      <Button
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

const Address = () => {
  const url = mcpResource(useOrigin());
  return (
    <CodeBlock size="sm">
      <CodeBlockContent wrap>{url}</CodeBlockContent>
      <CodeBlockActions placement="line">
        <CodeBlockCopyButton value={url} aria-label="Copy the address" />
      </CodeBlockActions>
    </CodeBlock>
  );
};

/** Their site, in a new tab. The first way in is the main button, a guide is not. */
const OpenSite = ({
  label,
  href,
  variant,
}: {
  label: string;
  href: string;
  variant?: "secondary";
}) => (
  <Button
    variant={variant}
    render={
      <a href={href} target="_blank" rel="noreferrer" aria-label={label} />
    }
  >
    {label}
    <ExternalLinkIcon data-icon="inline-end" />
  </Button>
);

const SignIn = ({ start }: { start: string }) => {
  const { email } = useAccount();
  return (
    <Step
      number={2}
      title={
        <>
          {start} Sign in as <span className="wrap-anywhere">{email}</span>,
          then choose “Allow”.
        </>
      }
    />
  );
};

const Steps = ({ bot }: { bot: Bot }) => {
  const origin = useOrigin();
  const name = calledName(bot);
  if (bot.way === "open") {
    return (
      <>
        <Step
          number={1}
          title={`Add Re:bots in ${name}. The form is already filled in.`}
        >
          <OpenSite label={`Open ${name}`} href={claudeConnectorUrl(origin)} />
        </Step>
        <SignIn start="Connect it there." />
      </>
    );
  }
  if (bot.way === "paste") {
    return (
      <>
        <Step number={1} title={`Add this address in ${name}`}>
          <CopyText
            value={mcpResource(origin)}
            kind="code"
            label="Copy address"
          />
          {bot.guide ? (
            <>
              <p>Its guide shows where, and on which plans.</p>
              <OpenSite
                label={`Open ${name}'s guide`}
                href={bot.guide}
                variant="secondary"
              />
            </>
          ) : null}
        </Step>
        <SignIn start="Connect it there." />
      </>
    );
  }
  if (bot.way === "run") {
    return (
      <>
        <Step number={1} title="Run this in your terminal">
          <CopyText
            value={claudeCodeCommand(origin)}
            kind="code"
            label="Copy command"
          />
        </Step>
        <SignIn start={`In ${name}, type /mcp and pick rebots.`} />
      </>
    );
  }
  return (
    <>
      <Step number={1} title={`Send this message to ${name}`}>
        <CopyText value={installMessage(origin)} label="Copy message" />
      </Step>
      <SignIn start="Open the link it gives you." />
    </>
  );
};

/** For a bot that could not do it the short way. */
const ByHand = ({ bot }: { bot: Bot }) => {
  const name = calledName(bot);
  return (
    <>
      <p>
        Add this address in {name}&apos;s settings.
        {bot.guide ? (
          <>
            {" "}
            <a
              href={bot.guide}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4"
            >
              {name}&apos;s guide
            </a>{" "}
            shows where.
          </>
        ) : null}
      </p>
      <Address />
      <p>If it asks: remote MCP server, Streamable HTTP, OAuth.</p>
    </>
  );
};

const Status = ({ bot, allowed }: { bot: Bot; allowed: boolean }) => (
  <output className="text-muted-foreground flex gap-2 text-sm">
    <Spinner aria-hidden className="h-lh flex-none" />
    {allowed
      ? "Almost there. Go back to your bot and let it finish."
      : `Waiting for ${calledName(bot)}…`}
  </output>
);

/** After its first call: what happens next, and a way to see it happen now. */
export const Connected = ({ name }: { name: string }) => (
  <div className="flex flex-col items-start gap-6 text-sm">
    <p className="text-pretty">
      Its questions now arrive here. You can answer here or in its chat.
    </p>
    <div className="flex w-full flex-col items-start gap-2.5">
      <p className="font-medium text-pretty">
        To try it, send this message to {name}
      </p>
      <CopyText
        value="Ask me a test question in Re:bots."
        label="Copy message"
      />
    </div>
  </div>
);

/** What is left to do for the bot that was picked. */
export const ConnectSteps = ({
  bot,
  allowed,
  onBack,
}: {
  bot: Bot;
  allowed: boolean;
  onBack: () => void;
}) => {
  const { email } = useAccount();
  return (
    <div className="flex flex-col gap-6 text-sm">
      <ol className="flex flex-col gap-6">
        <Steps bot={bot} />
      </ol>
      <Status bot={bot} allowed={allowed} />
      <Collapsible>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={onBack}>
            Back
          </Button>
          <CollapsibleTrigger render={<Button variant="secondary" />}>
            It didn&apos;t work?
            <ChevronDownIcon
              data-icon="inline-end"
              className="group-aria-expanded/button:rotate-180"
            />
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent>
          <div className="flex flex-col gap-2.5 pt-4 text-pretty">
            {bot.way === "paste" ? null : <ByHand bot={bot} />}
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
