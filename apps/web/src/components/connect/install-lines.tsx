import { FINISH_MESSAGE, installMessage } from "@rebots/client/install";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
} from "@rebots/ui/components/code-block";

import { useOrigin } from "@/lib/use-origin";

const MessageLine = ({
  value,
  copyLabel,
}: {
  value: string;
  copyLabel: string;
}) => (
  <CodeBlock size="sm">
    <CodeBlockContent wrap variant="message">
      {value}
    </CodeBlockContent>
    <CodeBlockActions placement="line">
      <CodeBlockCopyButton value={value} aria-label={copyLabel} />
    </CodeBlockActions>
  </CodeBlock>
);

/** The two messages that have a bot connect itself, where connecting is not what the page is for. */
export const InstallLines = () => (
  <>
    <MessageLine
      value={installMessage(useOrigin())}
      copyLabel="Copy the message"
    />
    <p className="text-muted-foreground text-sm">Then send it this one:</p>
    <MessageLine value={FINISH_MESSAGE} copyLabel="Copy the last message" />
  </>
);
