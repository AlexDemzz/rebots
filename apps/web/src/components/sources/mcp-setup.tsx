import { AGENT_LINE } from "@openloops/api/inbox/agent-rules";
import type { ReactNode } from "react";

import { CopyButton } from "@/components/copy-button";
import { useOrigin } from "@/lib/use-origin";

import { mcpUrl } from "./instructions";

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
    <div className="flex items-start gap-2">
      <code className="bg-muted/40 min-w-0 flex-1 rounded-md border px-2 py-1 font-mono text-xs/relaxed [overflow-wrap:anywhere]">
        {value}
      </code>
      <CopyButton value={value} aria-label={`Copy ${label}`} />
    </div>
    {help ? (
      <p className="text-muted-foreground text-xs/relaxed">{help}</p>
    ) : null}
  </div>
);

export const McpServerUrl = () => (
  <CopyField
    label="MCP server URL"
    value={mcpUrl(useOrigin())}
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

export const KeyField = ({ value }: { value: string }) => (
  <CopyField
    label="Key"
    value={value}
    help={
      <>
        Send it as{" "}
        <code className="text-foreground font-mono">
          Authorization: Bearer {"<key>"}
        </code>
        . The inbox keeps only a hash, so it can&apos;t show it again.
      </>
    }
  />
);
