import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
} from "@rebots/ui/components/code-block";

/** A short message for the owner to send to a bot. */
export const MessageLine = ({ value }: { value: string }) => (
  <CodeBlock size="sm">
    <CodeBlockContent wrap variant="message">
      {value}
    </CodeBlockContent>
    <CodeBlockActions placement="line">
      <CodeBlockCopyButton value={value} aria-label="Copy the message" />
    </CodeBlockActions>
  </CodeBlock>
);
