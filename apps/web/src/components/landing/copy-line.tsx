import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
} from "@rebots/ui/components/code-block";

/** A literal value to paste elsewhere, with its copy button always in view. */
export const CopyLine = ({
  value,
  shows = value,
  copyLabel,
  kind = "code",
}: {
  value: string;
  /** The name of a value too long to show. */
  shows?: string;
  copyLabel: string;
  /** `message` for a sentence to send to a bot. */
  kind?: "code" | "message";
}) => (
  <CodeBlock variant="outline" className="w-auto max-w-full self-start">
    <CodeBlockContent wrap variant={kind}>
      {shows}
    </CodeBlockContent>
    <CodeBlockActions placement="line">
      <CodeBlockCopyButton value={value} aria-label={copyLabel} />
    </CodeBlockActions>
  </CodeBlock>
);
