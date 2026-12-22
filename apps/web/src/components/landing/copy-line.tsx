import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
} from "@rebots/ui/components/code-block";

/** A literal value to paste elsewhere, with its copy button always in view. */
export const CopyLine = ({
  value,
  copyLabel,
}: {
  value: string;
  copyLabel: string;
}) => (
  <CodeBlock variant="outline" className="w-auto max-w-full self-start">
    <CodeBlockContent wrap>{value}</CodeBlockContent>
    <CodeBlockActions placement="line">
      <CodeBlockCopyButton value={value} aria-label={copyLabel} />
    </CodeBlockActions>
  </CodeBlock>
);
