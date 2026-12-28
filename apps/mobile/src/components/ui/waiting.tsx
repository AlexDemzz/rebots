import { Text, View } from "react-native";

import { Spinner } from "./spinner";

/** Something the app waits for, which happens elsewhere. */
export const Waiting = ({ children }: { children: string }) => (
  <View accessible accessibilityLabel={children} className="flex-row gap-3">
    {/* As high as a line of the text, to stand on its middle. */}
    <View className="h-6 justify-center">
      <Spinner />
    </View>
    <Text className="text-muted flex-1 text-base font-normal">{children}</Text>
  </View>
);
