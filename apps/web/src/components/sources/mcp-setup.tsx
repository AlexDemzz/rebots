import { mcpResource } from "@rebots/auth/mcp-grant";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
} from "@rebots/ui/components/code-block";

import { useOrigin } from "@/lib/use-origin";

export const McpServerUrl = () => {
  const url = mcpResource(useOrigin());
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <p className="text-sm font-medium">MCP server URL</p>
      <CodeBlock size="sm">
        <CodeBlockContent wrap>{url}</CodeBlockContent>
        <CodeBlockActions placement="line">
          <CodeBlockCopyButton value={url} aria-label="Copy MCP server URL" />
        </CodeBlockActions>
      </CodeBlock>
      <p className="text-muted-foreground text-sm">
        Add it as a remote MCP server (Streamable HTTP). Its tools and rules
        load on their own.
      </p>
    </div>
  );
};
