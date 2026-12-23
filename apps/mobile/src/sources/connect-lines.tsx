import { AGENT_LINE } from "@rebots/api/inbox/agent-rules";
import { useQuery } from "@tanstack/react-query";
import { Text } from "react-native";

import { CopyBlock } from "@/components/ui/copy-block";
import { API_URL } from "@/lib/env";
import { useTRPC } from "@/lib/trpc";

/** What an agent needs to file asks. `children` says where it goes. */
export const ConnectLines = ({ children }: { children: string }) => {
  const trpc = useTRPC();
  // The app's own copy stands in until the server has answered, and offline.
  const { data: agentLine = AGENT_LINE } = useQuery(
    trpc.sources.agentLine.queryOptions()
  );
  return (
    <>
      <Text className="text-foreground text-base font-normal">{children}</Text>
      <CopyBlock
        label="MCP server URL"
        value={`${API_URL}/mcp`}
        help="Add it as a remote MCP server (Streamable HTTP). Its tools and rules load on their own."
      />
      <CopyBlock
        label="Add to the bots' standing instructions"
        value={agentLine}
        help="An MCP server can't make a bot call it. This line does."
      />
    </>
  );
};
