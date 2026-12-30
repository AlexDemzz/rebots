import { Button } from "@rebots/ui/components/button";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@rebots/ui/components/code-block";
import { IconChevronDown } from "@tabler/icons-react";
import { useId, useState } from "react";
import type { ComponentProps } from "react";

/** A long text to copy, cut to its first lines until someone wants to read it. */
export const FoldedBlock = ({
  title,
  value,
  copyLabel,
  ...props
}: Pick<ComponentProps<typeof CodeBlock>, "size" | "variant"> & {
  title: string;
  value: string;
  copyLabel: string;
}) => {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return (
    <CodeBlock {...props}>
      <CodeBlockHeader>
        <CodeBlockTitle>{title}</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={value} aria-label={copyLabel} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent
        id={id}
        wrap
        className={expanded ? undefined : "max-h-24 overflow-y-hidden"}
      >
        {value.trimEnd()}
      </CodeBlockContent>
      <CodeBlockFooter className="justify-center">
        <Button
          variant="ghost"
          size="xs"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded(!expanded)}
        >
          <IconChevronDown className="transition-transform in-aria-expanded:rotate-180" />
          {expanded ? "Show less" : "Show more"}
        </Button>
      </CodeBlockFooter>
    </CodeBlock>
  );
};
