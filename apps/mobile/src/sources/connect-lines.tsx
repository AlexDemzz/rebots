import {
  FINISH_MESSAGE,
  REBOTS_SKILL,
  installMessage,
} from "@rebots/client/install";

import { CopyBlock } from "@/components/ui/copy-block";
import { Group, GroupRow } from "@/components/ui/group";
import { GroupedScreen } from "@/components/ui/grouped-screen";
import { Waiting } from "@/components/ui/waiting";
import { authClient } from "@/lib/auth-client";
import { API_URL } from "@/lib/env";

/** What to do on the page the bot sends its owner to. `pick` is the source the bot joins. */
const useAllow = (pick?: string) => {
  const { data } = authClient.useSession();
  const as = data ? `as ${data.user.email}` : "with the same email as here";
  return `${as},${pick ? ` pick ${pick},` : ""} then choose “Allow”.`;
};

/** Most bots connect themselves when they are told to. */
export const ConnectByMessage = ({
  pick,
  isAllowed,
  onAddress,
}: {
  pick?: string;
  isAllowed: boolean;
  onAddress: () => void;
}) => {
  const allow = useAllow(pick);
  return (
    <GroupedScreen>
      <CopyBlock
        label="Send this message to your bot"
        name="message"
        value={installMessage(API_URL)}
        isMessage
        isNext={!isAllowed}
      />
      <Group>
        <GroupRow
          title="Sign in when your bot asks"
          description={`${allow.charAt(0).toUpperCase()}${allow.slice(1)}`}
        />
      </Group>
      <CopyBlock
        label="Then send it this message"
        name="last message"
        value={FINISH_MESSAGE}
        isMessage
        isNext={isAllowed}
      />
      <Waiting>
        {isAllowed
          ? "Almost there. Now send your bot the last message."
          : "Waiting for your bot…"}
      </Waiting>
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
};

/** The way in for the others: the address, then the skill. */
export const ConnectByAddress = ({ pick }: { pick?: string }) => {
  const allow = useAllow(pick);
  return (
    <GroupedScreen>
      <CopyBlock
        label="Re:bots address"
        name="address"
        value={`${API_URL}/mcp`}
        help={`Add this address in your bot's settings. Then sign in ${allow}`}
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
};
