import type { ReactNode } from "react";
import type { ScrollViewProps } from "react-native";
import { ScrollView } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

const CONTENT = "w-full max-w-2xl gap-6 self-center px-4 pt-2 pb-10";

/** The scrolling content of a settings screen: groups one under the other, on paper. */
export const GroupedScreen = ({
  children,
  refreshControl,
}: {
  children: ReactNode;
  refreshControl?: ScrollViewProps["refreshControl"];
}) => (
  <ScrollView
    contentInsetAdjustmentBehavior="automatic"
    contentContainerClassName={CONTENT}
    refreshControl={refreshControl}
  >
    {children}
  </ScrollView>
);

/** The same with text fields, which stay above the keyboard. */
export const GroupedForm = ({ children }: { children: ReactNode }) => (
  <KeyboardAwareScrollView
    contentInsetAdjustmentBehavior="automatic"
    contentContainerClassName={CONTENT}
    keyboardShouldPersistTaps="handled"
    keyboardDismissMode="interactive"
    bottomOffset={24}
  >
    {children}
  </KeyboardAwareScrollView>
);
