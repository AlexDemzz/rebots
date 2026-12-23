import type { ItemAction } from "@rebots/db/inbox-types";
import { BottomSheet } from "heroui-native/bottom-sheet";
import type { BottomSheetRef } from "heroui-native/bottom-sheet";
import { useRef } from "react";
import { useWindowDimensions, View } from "react-native";

import { Ballot, BallotChoice, BallotChoices } from "@/components/ui/ballot";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

import { arrangeAnswers } from "./arrange";

const BUTTON = {
  primary: "default",
  danger: "destructive",
  default: "secondary",
} as const;

const BALLOT = {
  primary: "suggested",
  danger: "danger",
  default: "default",
} as const;

/**
 * The answers as buttons: a swipe is only the short way to one of them. Past three, or when they
 * would take the card's room, the inbox's own list holds them all.
 */
export const DeckActions = ({
  question,
  choices,
  isDisabled,
  onChoose,
  onReply,
}: {
  question: string;
  choices: ItemAction[];
  isDisabled: boolean;
  onChoose: (id: string) => void;
  /** Missing when the bot takes no written answer. */
  onReply: (() => void) | undefined;
}) => {
  const sheet = useRef<BottomSheetRef>(null);
  const { rows, isFolded } = arrangeAnswers(choices, useWindowDimensions());
  // With nothing to choose from, writing is the answer.
  const isReplyOnly = choices.length === 0 && onReply !== undefined;
  const closeSheet = () => {
    sheet.current?.dismiss();
  };
  return (
    <>
      <View className="gap-2.5 pb-3">
        {rows.map((row) => (
          <View key={row[0]?.id} className="flex-row gap-2.5">
            {row.map(({ id, label, style = "default" }) => (
              <Button
                key={id}
                size="lg"
                variant={BUTTON[style]}
                className="flex-1"
                isDisabled={isDisabled}
                onPress={() => onChoose(id)}
              >
                {label}
              </Button>
            ))}
          </View>
        ))}
        {isFolded ? (
          <Button
            size="lg"
            variant="secondary"
            isDisabled={isDisabled}
            onPress={() => {
              sheet.current?.present();
            }}
          >
            <Button.Label>
              {rows.length > 0
                ? `All ${choices.length} answers`
                : `Choose from ${choices.length} answers`}
            </Button.Label>
            <Icon name="list" size={13} color="muted" />
          </Button>
        ) : null}
        {isReplyOnly ? (
          <Button size="lg" variant="secondary" onPress={onReply}>
            Reply…
          </Button>
        ) : null}
      </View>
      {isFolded ? (
        <BottomSheet ref={sheet}>
          <BottomSheet.Content>
            <BottomSheet.Header className="mb-4">
              <BottomSheet.Title>{question}</BottomSheet.Title>
            </BottomSheet.Header>
            <BottomSheet.Body>
              <Ballot>
                <BallotChoices>
                  {choices.map(({ id, label, style = "default" }) => (
                    <BallotChoice
                      key={id}
                      label={label}
                      variant={BALLOT[style]}
                      onPress={() => {
                        closeSheet();
                        onChoose(id);
                      }}
                    />
                  ))}
                  {onReply ? (
                    <BallotChoice
                      label="Reply in your own words…"
                      onPress={() => {
                        closeSheet();
                        onReply();
                      }}
                    />
                  ) : null}
                </BallotChoices>
              </Ballot>
            </BottomSheet.Body>
          </BottomSheet.Content>
        </BottomSheet>
      ) : null}
    </>
  );
};
