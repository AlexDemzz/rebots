import { countdown, dueUrgency, shortTime } from "@rebots/client/format";
import { recentlyAdvanced, unsentReplies } from "@rebots/client/triage";
import type { ItemDetailData } from "@rebots/client/types";
import { useRef, useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { useKeyboardState } from "react-native-keyboard-controller";

import {
  Ballot,
  BallotChoice,
  BallotChoices,
  BallotReply,
} from "@/components/ui/ballot";
import { useNow } from "@/lib/use-now";

const REPLY_MAX = 4000;
/** Lower than this, Android's bars and keyboard leave two or three lines between them. */
const SIDEWAYS_HEIGHT = 480;

const CHOICE_VARIANT = {
  primary: "suggested",
  danger: "danger",
  default: "default",
} as const;

const DUE_CLASS = {
  overdue: "text-danger",
  soon: "text-warning",
  later: "text-muted",
} as const;

type AnsweredItem = Pick<
  ItemDetailData,
  | "id"
  | "bot"
  | "series"
  | "actions"
  | "allowText"
  | "defaultAction"
  | "expiresAt"
>;

interface Reply {
  draft: string;
  isWritten: boolean;
  error?: string;
}

const Deadline = ({
  item,
  applies,
}: {
  item: AnsweredItem;
  /** The deadline picks an answer, and this is shown on that answer's row. */
  applies: boolean;
}) => {
  const now = useNow(30_000);
  if (!item.expiresAt) {
    return null;
  }
  const left = item.expiresAt.getTime() - now;
  const when = left > 0 ? `in ${countdown(left)}` : "now";
  return (
    <Text
      className={`text-sm font-normal tabular-nums ${DUE_CLASS[dueUrgency(item.expiresAt, now)]}`}
    >
      {applies
        ? `Applies ${when}`
        : `Expires ${when}, at ${shortTime(item.expiresAt)}. ${item.bot} is told there was no answer.`}
    </Text>
  );
};

const useHasRoomForChoices = () => {
  const { height } = useWindowDimensions();
  const isKeyboardOpen = useKeyboardState(({ isVisible }) => isVisible);
  return (
    process.env.EXPO_OS === "ios" || height > SIDEWAYS_HEIGHT || !isKeyboardOpen
  );
};

/**
 * Every way to answer an ask, as one list. Writing back is its last line, and stays in view when the
 * choices have to scroll. Give it the item's id as key: a reply belongs to one ask.
 */
export const Answers = ({
  item,
  isWriting = false,
  onAnswer,
}: {
  item: AnsweredItem;
  /** Opened to write a reply. */
  isWriting?: boolean;
  onAnswer: (action: string | null, text: string | null) => void;
}) => {
  // What the field starts with. Read once: it keeps its own text from there.
  const [reply, setReply] = useState<Reply>(() => {
    const draft = unsentReplies.get(item.id) ?? "";
    return { draft, isWritten: draft.trim().length > 0 };
  });
  const text = useRef(reply.draft);
  // While a reply is written on a phone on its side, only the reply is there.
  const hasRoom = useHasRoomForChoices();
  const choices = hasRoom || !item.allowText ? item.actions : [];
  const hasDefault = item.actions.some(({ id }) => id === item.defaultAction);

  const answer = (action: string | null, words: string | null) => {
    // The end of a double tap must not answer the ask that came instead.
    if (!recentlyAdvanced()) {
      onAnswer(action, words);
    }
  };

  const write = (next: string) => {
    text.current = next;
    // Kept, so leaving the ask to check something doesn't cost the reply.
    unsentReplies.set(item.id, next);
    const isWritten = next.trim().length > 0;
    // Most letters change nothing here, and then nothing renders.
    setReply((last) =>
      last.isWritten === isWritten && !last.error
        ? last
        : { draft: last.draft, isWritten }
    );
  };

  const send = () => {
    const words = text.current.trim();
    if (words.length > REPLY_MAX) {
      setReply((last) => ({
        ...last,
        error: "Keep it under 4,000 characters",
      }));
      return;
    }
    answer(null, words);
  };

  return (
    <View accessibilityLabel="Your answer" className="shrink gap-2">
      {hasDefault || !hasRoom ? null : <Deadline item={item} applies={false} />}
      {choices.length > 0 || item.allowText ? (
        <Ballot className="shrink">
          <BallotChoices>
            {choices.map(({ id, label, style = "default" }) => (
              <BallotChoice
                key={id}
                label={label}
                // Nobody suggests having read an update.
                variant={item.series ? "default" : CHOICE_VARIANT[style]}
                isOutdone={reply.isWritten}
                hint={
                  id === item.defaultAction ? (
                    <Deadline item={item} applies />
                  ) : null
                }
                onPress={() => answer(id, null)}
              />
            ))}
          </BallotChoices>
          {item.allowText ? (
            <BallotReply
              label={`Reply to ${item.bot}`}
              defaultText={reply.draft}
              autoFocus={isWriting}
              error={reply.error}
              isWritten={reply.isWritten}
              onChangeText={write}
              onSend={send}
            />
          ) : null}
        </Ballot>
      ) : null}
    </View>
  );
};
