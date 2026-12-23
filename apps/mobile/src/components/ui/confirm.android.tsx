import { Dialog } from "heroui-native/dialog";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { Button } from "./button";
import type { Question } from "./confirm";

let ask: ((question: Question) => void) | undefined;

/** Asks before something that can't be taken back. React Native's own alert is the one of Android 4. */
export const confirm = (question: Question) => ask?.(question);

/** Mounted once by the root, over every screen. */
export const ConfirmHost = () => {
  const [question, setQuestion] = useState<Question>();
  useEffect(() => {
    ask = setQuestion;
    return () => {
      ask = undefined;
    };
  }, []);
  // Never a closed dialog: HeroUI's takes the Back button as long as it is mounted.
  if (!question) {
    return null;
  }
  const close = () => setQuestion(undefined);
  return (
    <Dialog isOpen onOpenChange={close}>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content
          className="w-full max-w-md gap-5 self-center"
          isSwipeable={false}
        >
          <View className="gap-1.5">
            <Dialog.Title>{question.title}</Dialog.Title>
            <Dialog.Description>{question.message}</Dialog.Description>
          </View>
          <View className="flex-row flex-wrap justify-end gap-2.5">
            <Button variant="secondary" onPress={close}>
              {question.cancel}
            </Button>
            <Button
              variant={question.isDestructive ? "destructive" : "default"}
              onPress={() => {
                close();
                question.onConfirm();
              }}
            >
              {question.action}
            </Button>
          </View>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
};
