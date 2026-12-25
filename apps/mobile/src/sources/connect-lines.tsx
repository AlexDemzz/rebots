import { installMessage } from "@rebots/client/install";

import { CopyBlock } from "@/components/ui/copy-block";
import { Group, GroupRow } from "@/components/ui/group";
import { GroupedScreen } from "@/components/ui/grouped-screen";
import { API_URL } from "@/lib/env";

const allow = (pick?: string) =>
  `sign in with the same email as here,${pick ? ` pick ${pick},` : ""} then choose “Allow”.`;

/** Most bots connect themselves when they are told to. `pick` is the source the bot joins. */
export const ConnectByMessage = ({
  pick,
  onAddress,
}: {
  pick?: string;
  onAddress: () => void;
}) => (
  <GroupedScreen>
    <CopyBlock
      label="Send this message to your bot"
      name="message"
      value={installMessage(API_URL)}
      isMessage
      help={`It gives you a link. Open it, ${allow(pick)}`}
    />
    <Group>
      <GroupRow
        title="Add it in your bot's settings"
        description="For Claude, ChatGPT and other bots that can't connect from a message."
        accessory="chevron"
        onPress={onAddress}
      />
    </Group>
  </GroupedScreen>
);

/** The way in for the others: the address, and what their form may ask with it. */
export const ConnectByAddress = ({ pick }: { pick?: string }) => (
  <GroupedScreen>
    <CopyBlock
      label="Re:bots address"
      name="address"
      value={`${API_URL}/mcp`}
      help={`In your bot's settings, look for “Connectors”, “Plugins” or “Connected apps”, and add this address. Then ${allow(pick)}`}
    />
    <Group
      title="If it asks for more"
      footer="ChatGPT needs a Business, Enterprise or Edu plan, on the web."
    >
      <GroupRow title="Name" value="Re:bots" />
      <GroupRow title="Type" value="Remote MCP server" />
      <GroupRow title="Transport" value="Streamable HTTP" />
      <GroupRow title="Sign-in" value="OAuth" />
    </Group>
  </GroupedScreen>
);
