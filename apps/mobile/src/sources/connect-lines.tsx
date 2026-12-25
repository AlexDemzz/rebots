import { installMessage } from "@rebots/client/install";
import { Text } from "react-native";

import { CopyBlock } from "@/components/ui/copy-block";
import { API_URL } from "@/lib/env";

/** How to connect a bot from a phone: a message to send it, or the address for its settings. */
export const ConnectLines = ({ allow }: { allow: string }) => (
  <>
    <CopyBlock
      label="Send this message to your bot"
      value={installMessage(API_URL)}
      isMessage
      help={`It gives you a link. Open it, sign in with the same email as here, ${allow}`}
    />
    <Text className="text-foreground text-base font-normal">
      Your bot can&apos;t do it? Look for Connectors, Plugins or Connected apps
      in its settings, and add one by this address.
    </Text>
    <CopyBlock
      label="Re:bots address"
      value={`${API_URL}/mcp`}
      help="If it asks for a type, pick remote MCP server (Streamable HTTP), with OAuth sign-in."
    />
  </>
);
