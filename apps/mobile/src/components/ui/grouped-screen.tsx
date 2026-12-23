import { cn } from "heroui-native/utils";
import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { isTitleLeading } from "@/theme/page-width";

import type { PullToRefreshProps } from "./pull-to-refresh";

/** An iPhone Duo keeps its clock and its bars in a column at the side: the content stays clear of it. */
const PAGE = "px-safe";
const CONTENT = cn(
  "w-full gap-6 self-center px-4 pt-2 pb-10",
  !isTitleLeading && "max-w-2xl"
);

/**
 * The scrolling content of a settings screen: groups one under the other, on paper. What stands
 * outside a group starts on the edge of the cards. Only the label and the note of a group are set in,
 * on the text of its rows.
 */
export const GroupedScreen = ({
  children,
  pull,
}: {
  children: ReactNode;
  /** From `usePullToRefresh`. */
  pull?: PullToRefreshProps;
}) => (
  <ScrollView
    contentInsetAdjustmentBehavior="automatic"
    contentContainerClassName={PAGE}
    {...pull}
  >
    <View className={CONTENT}>{children}</View>
  </ScrollView>
);

/** The same with text fields, which stay above the keyboard. */
export const GroupedForm = ({ children }: { children: ReactNode }) => (
  <KeyboardAwareScrollView
    contentInsetAdjustmentBehavior="automatic"
    contentContainerClassName={PAGE}
    keyboardShouldPersistTaps="handled"
    keyboardDismissMode="interactive"
    bottomOffset={24}
  >
    <View className={CONTENT}>{children}</View>
  </KeyboardAwareScrollView>
);
