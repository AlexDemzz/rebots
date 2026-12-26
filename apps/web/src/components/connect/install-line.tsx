import { installMessage } from "@rebots/client/install";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
} from "@rebots/ui/components/code-block";

import { useOrigin } from "@/lib/use-origin";

/** The message that has a bot connect itself, where connecting is not what the page is for. */
export const InstallLine = () => {
  const message = installMessage(useOrigin());
  return (
    <CodeBlock size="sm">
      <CodeBlockContent wrap variant="message">
        {message}
      </CodeBlockContent>
      <CodeBlockActions placement="line">
        <CodeBlockCopyButton value={message} aria-label="Copy the message" />
      </CodeBlockActions>
    </CodeBlock>
  );
};
