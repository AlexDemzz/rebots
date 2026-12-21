import { AGENT_LINE } from "@openloops/api/inbox/agent-rules";
import { mcpResource } from "@openloops/auth/mcp-grant";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
} from "@openloops/ui/components/code-block";
import type { ReactNode } from "react";

import { useOrigin } from "@/lib/use-origin";

const CopyField = ({
  label,
  value,
  help,
}: {
  label: string;
  value: string;
  help?: ReactNode;
}) => (
  <div className="flex min-w-0 flex-col gap-1.5">
    <p className="text-muted-foreground text-xs">{label}</p>
    <CodeBlock size="sm">
      <CodeBlockContent wrap>{value}</CodeBlockContent>
      <CodeBlockActions placement="line">
        <CodeBlockCopyButton value={value} aria-label={`Copy ${label}`} />
      </CodeBlockActions>
    </CodeBlock>
    {help ? (
      <p className="text-muted-foreground text-xs/relaxed">{help}</p>
    ) : null}
  </div>
);

export const McpServerUrl = () => (
  <CopyField
    label="MCP server URL"
    value={mcpResource(useOrigin())}
    help="Add it as a remote MCP server (Streamable HTTP). Its tools and rules load on their own."
  />
);

export const AgentLine = () => (
  <CopyField
    label="Add to the bots' standing instructions"
    value={AGENT_LINE}
    help="An MCP server can't make a bot call it. This line does."
  />
);
