import { mcpResource } from "@rebots/auth/mcp-grant";
import { REBOTS_SKILL, installMessage } from "@rebots/client/install";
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
import { CheckIcon, ChevronDownIcon, CopyIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import { useAccount } from "@/components/account-menu";
import { toast } from "@/lib/toast";
import { useOrigin } from "@/lib/use-origin";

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

/** One thing to add by hand. A long one shows its name instead of its text. */
const CopyField = ({
  value,
  shows = value,
  label,
}: {
  value: string;
  shows?: string;
  label: string;
}) => (
  <CodeBlock size="sm">
    <CodeBlockContent wrap>{shows}</CodeBlockContent>
    <CodeBlockActions placement="line">
      <CodeBlockCopyButton value={value} aria-label={label} />
    </CodeBlockActions>
  </CodeBlock>
);

const Status = ({ allowed }: { allowed: boolean }) => (
  <output className="text-muted-foreground flex gap-2 text-sm">
    <Spinner aria-hidden className="h-lh flex-none" />
    {allowed
      ? "Almost there. Go back to your bot and let it finish."
      : "Waiting for your bot…"}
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

/** The same for every bot: `/install` tells the bot the rest, or what to tell its owner if it can't. */
export const ConnectSteps = ({ allowed }: { allowed: boolean }) => {
  const origin = useOrigin();
  const { email } = useAccount();
  return (
    <div className="flex flex-col gap-6 text-sm">
      <ol className="flex flex-col gap-6">
        <Step number={1} title="Send this message to your bot">
          <CopyText value={installMessage(origin)} label="Copy message" />
        </Step>
        <Step
          number={2}
          title={
            <>
              Open the link it gives you. Sign in as{" "}
              <span className="wrap-anywhere">{email}</span>, then choose
              “Allow”.
            </>
          }
        />
      </ol>
      <Status allowed={allowed} />
      <Collapsible>
        <CollapsibleTrigger render={<Button variant="secondary" />}>
          It didn&apos;t work?
          <ChevronDownIcon
            data-icon="inline-end"
            className="group-aria-expanded/button:rotate-180"
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="flex flex-col gap-2.5 pt-4 text-pretty">
            <p>Add this address in your bot&apos;s settings.</p>
            <CopyField value={mcpResource(origin)} label="Copy the address" />
            <p>If it asks: remote MCP server, Streamable HTTP, OAuth.</p>
            <p>Then add this skill. It tells your bot when to use Re:bots.</p>
            <CopyField
              value={REBOTS_SKILL}
              shows="Re:bots skill"
              label="Copy the skill"
            />
            <p>No place for skills? Paste it in its instructions.</p>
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
