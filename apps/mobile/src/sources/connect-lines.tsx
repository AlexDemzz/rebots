import { AGENT_LINE } from "@rebots/api/inbox/agent-rules";
import { Text } from "react-native";

import { CopyBlock } from "@/components/ui/copy-block";
import { API_URL } from "@/lib/env";

/** What an agent needs to file asks. `children` says where it goes. */
export const ConnectLines = ({ children }: { children: string }) => (
  <>
    <Text className="text-foreground px-4 text-base font-normal">
      {children}
    </Text>
    <CopyBlock
      label="MCP server URL"
      value={`${API_URL}/mcp`}
      help="Add it as a remote MCP server (Streamable HTTP). Its tools and rules load on their own."
    />
    <CopyBlock
      label="Add to the bots' standing instructions"
      value={AGENT_LINE}
      help="An MCP server can't make a bot call it. This line does."
    />
  </>
);
