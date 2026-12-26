import { REBOTS_SKILL } from "@rebots/client/install";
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
import { ChevronDownIcon } from "lucide-react";
import { useId, useState } from "react";
import type { ComponentProps } from "react";

/** The skill to add by hand, cut to its first lines until someone wants to read it. */
export const SkillBlock = (
  props: Pick<
    ComponentProps<typeof CodeBlock>,
    "className" | "size" | "variant"
  >
) => {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return (
    <CodeBlock {...props}>
      <CodeBlockHeader>
        <CodeBlockTitle>SKILL.md</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton
            value={REBOTS_SKILL}
            aria-label="Copy the skill"
          />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent
        id={id}
        wrap
        className={expanded ? undefined : "max-h-24 overflow-y-hidden"}
      >
        {REBOTS_SKILL.trimEnd()}
      </CodeBlockContent>
      <CodeBlockFooter className="justify-center">
        <Button
          variant="ghost"
          size="xs"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded(!expanded)}
        >
          <ChevronDownIcon className="transition-transform in-aria-expanded:rotate-180" />
          {expanded ? "Show less" : "Show more"}
        </Button>
      </CodeBlockFooter>
    </CodeBlock>
  );
};
