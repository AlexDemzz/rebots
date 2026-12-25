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
import { CheckIcon, CopyIcon, ExternalLinkIcon, PlusIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import { useAccount } from "@/components/account-menu";
import { SourceTile } from "@/components/sources/source-tile";
import { useOrigin } from "@/lib/use-origin";

import {
  BOTS,
  calledName,
  claudeCodeCommand,
  claudeConnectorUrl,
} from "./bots";
import type { Bot, BotId } from "./bots";

const BotTile = ({ bot }: { bot: Bot }) =>
  bot.logo ? (
    <SourceTile source={bot} size="sm" />
  ) : (
    <Avatar aria-hidden variant="tile" size="sm">
      <AvatarFallback>
        <PlusIcon className="size-[64%]" />
      </AvatarFallback>
    </Avatar>
  );

export const BotPicker = ({ onPick }: { onPick: (id: BotId) => void }) => (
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
    className="grid w-full grid-cols-2 items-stretch sm:grid-cols-4"
  >
    {BOTS.map((bot) => (
      <ToggleGroupItem key={bot.id} value={bot.id}>
        <BotTile bot={bot} />
        {bot.name}
      </ToggleGroupItem>
    ))}
  </ToggleGroup>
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
  next,
  variant,
  kind = "message",
}: {
  value: string;
  label: string;
  /** What to do with it, once it is copied. */
  next: string;
  /** `secondary` where another button of the step comes first. */
  variant?: "secondary";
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
        variant={variant}
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
        }}
      >
        {copied ? (
          <CheckIcon data-icon="inline-start" />
        ) : (
          <CopyIcon data-icon="inline-start" />
        )}
        {copied ? next : label}
      </Button>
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

const OpenSite = ({ name, href }: { name: string; href: string }) => (
  <Button
    render={
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={`Open ${name}`}
      />
    }
  >
    Open {name}
    <ExternalLinkIcon data-icon="inline-end" />
  </Button>
);

const SignIn = ({ number, start }: { number: number; start: string }) => {
  const { email } = useAccount();
  return (
    <Step
      number={number}
      title={
        <>
          {start} Sign in as <span className="wrap-anywhere">{email}</span>,
          then choose Allow.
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
          title="Open Claude. A window called “Add custom connector” is there, already filled in. Press “Add”."
        >
          <OpenSite name={name} href={claudeConnectorUrl(origin)} />
        </Step>
        <SignIn
          number={2}
          start="Still in Claude, press “Connect” next to Re:bots. A Re:bots page opens."
        />
      </>
    );
  }
  if (bot.way === "paste") {
    return (
      <>
        <Step
          number={1}
          title="Open your ChatGPT plugins with this button. There, press + and choose “Add custom MCP server”."
        >
          <OpenSite name={name} href="https://chatgpt.com/plugins" />
        </Step>
        <Step
          number={2}
          title="Paste this address there, then press “Create as a plugin”."
        >
          <CopyText
            value={mcpResource(origin)}
            kind="code"
            label="Copy address"
            variant="secondary"
            next={`Copied. Paste it in ${name}`}
          />
        </Step>
        <SignIn number={3} start="Install the plugin. A Re:bots page opens." />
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
            next="Copied. Paste it in your terminal"
          />
        </Step>
        <SignIn
          number={2}
          start={`Start ${name}, type /mcp and pick rebots. A Re:bots page opens.`}
        />
      </>
    );
  }
  return (
    <>
      <Step number={1} title={`Send this message to ${name}`}>
        <CopyText
          value={installMessage(origin)}
          label="Copy message"
          next={`Copied. Paste it in your chat with ${name}`}
        />
      </Step>
      <SignIn number={2} start="Open the link it gives you." />
    </>
  );
};

const Status = ({ bot, allowed }: { bot: Bot; allowed: boolean }) => (
  <output className="text-muted-foreground flex items-center gap-2 text-sm">
    <Spinner aria-hidden className="flex-none" />
    {allowed
      ? "Almost there. Go back to your bot and let it finish."
      : `Waiting for ${calledName(bot)}. This page changes when it connects.`}
  </output>
);

/** After its first call: what happens next, and a way to see it happen now. */
export const Connected = ({ name }: { name: string }) => (
  <div className="flex flex-col items-start gap-6 text-sm">
    <p className="text-pretty">
      Next time it needs you, its question arrives in this inbox. You can answer
      here or in its chat.
    </p>
    <div className="flex w-full flex-col items-start gap-2.5">
      <p className="font-medium text-pretty">
        Try it: paste this message in your chat with {name}. Its question then
        appears here.
      </p>
      <CopyText
        value="Ask me a test question in Re:bots."
        label="Copy message"
        next={`Copied. Paste it in your chat with ${name}`}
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
      {bot.needs ? <p className="text-pretty">{bot.needs}</p> : null}
      <ol className="flex flex-col gap-6">
        <Steps bot={bot} />
      </ol>
      <Status bot={bot} allowed={allowed} />
      <Collapsible>
        <div className="flex w-full items-center justify-between">
          <CollapsibleTrigger render={<Button variant="link" />}>
            It didn&apos;t work?
          </CollapsibleTrigger>
          <Button variant="link" onClick={onBack}>
            Choose another bot
          </Button>
        </div>
        <CollapsibleContent>
          <div className="flex flex-col gap-2.5 pt-3 text-pretty">
            <p>
              {bot.byHand ??
                "Look for Connectors, Plugins or Connected apps in your bot's settings. Add one by its address, and paste this. If it asks for a type, pick remote MCP server (Streamable HTTP), with OAuth sign-in."}
            </p>
            <Address />
            <p>
              You allowed it, but nothing changes here? You may have signed in
              with another email. This inbox belongs to {email}.
            </p>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};
