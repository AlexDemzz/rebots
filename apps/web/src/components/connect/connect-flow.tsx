import { mcpResource } from "@rebots/auth/mcp-grant";
import { FINISH_MESSAGE, installMessage } from "@rebots/client/install";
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
}: {
  value: string;
  label: string;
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

const Status = ({ allowed }: { allowed: boolean }) => (
  <output className="text-muted-foreground flex gap-2 text-sm">
    <Spinner aria-hidden className="h-lh flex-none" />
    {allowed
      ? "Almost there. Now send your bot the last message."
      : "Waiting for your bot…"}
  </output>
);

/** After its first question. */
export const Connected = () => (
  <p className="text-sm text-pretty">
    Its questions now arrive in your inbox. You can answer there or in its chat.
  </p>
);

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
