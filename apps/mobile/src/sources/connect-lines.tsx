import {
  FINISH_MESSAGE,
  REBOTS_SKILL,
  installMessage,
} from "@rebots/client/install";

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
      help={`When it asks, ${allow(pick)}`}
    />
    <CopyBlock
      label="Then send it this one"
      name="last message"
      value={FINISH_MESSAGE}
      isMessage
      help="Its question arrives in your inbox. If it gives you a webhook URL and a key, paste both on its page here, under Webhook."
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

/** The way in for the others: the address, then the skill. */
export const ConnectByAddress = ({ pick }: { pick?: string }) => (
  <GroupedScreen>
    <CopyBlock
      label="Re:bots address"
      name="address"
      value={`${API_URL}/mcp`}
      help={`Add this address in your bot's settings. Then ${allow(pick)}`}
    />
    <CopyBlock
      label="Then add this skill"
      name="skill"
      value={REBOTS_SKILL}
      isLong
      help="It tells your bot when to use Re:bots."
    />
  </GroupedScreen>
);
