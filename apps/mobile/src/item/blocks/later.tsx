import { useDeferredValue } from "react";
import type { ReactNode } from "react";
import { View } from "react-native";

/** Draws its children right after the first frame, which is for the question. */
export const Later = ({
  height,
  children,
}: {
  /** About what the children will take, so what follows them stays in place. */
  height: number;
  children: ReactNode;
}) => {
  const isReady = useDeferredValue(true, false);
  return isReady ? children : <View style={{ height }} />;
};
