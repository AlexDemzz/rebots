import { installMessage } from "@rebots/client/install";
import * as WebBrowser from "expo-web-browser";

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
        description="If the message doesn't work."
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
      help={`Add this address in your bot's settings. Then ${allow(pick)}`}
    />
    <Group>
      <GroupRow
        kind="link"
        title="Where to add it"
        description="Guides for common bots."
        accessory="open"
        onPress={() => {
          WebBrowser.openBrowserAsync(`${API_URL}/connect#address`);
        }}
      />
    </Group>
    <Group title="If it asks for more">
      <GroupRow title="Name" value="Re:bots" />
      <GroupRow title="Type" value="Remote MCP server" />
      <GroupRow title="Transport" value="Streamable HTTP" />
      <GroupRow title="Sign-in" value="OAuth" />
    </Group>
  </GroupedScreen>
);
