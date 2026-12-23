import { Pressable, Switch, Text, View } from "react-native";
import { useCSSVariable } from "uniwind";

import { GroupItem } from "./group";

/** A row of a group that turns something on and off, with the system's own switch. */
export const GroupSwitch = ({
  title,
  description,
  isOn,
  onChange,
}: {
  title: string;
  description?: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}) => {
  const [on, off, thumb] = useCSSVariable([
    "--color-accent",
    "--color-default",
    "--color-surface",
  ]).map(String);
  const isAndroid = process.env.EXPO_OS === "android";
  return (
    <GroupItem>
      <Pressable
        accessible
        accessibilityRole="switch"
        accessibilityState={{ checked: isOn }}
        accessibilityLabel={[title, description].filter(Boolean).join(", ")}
        className="active:bg-pressed min-h-13.25 flex-row items-center gap-3 px-4 pt-3.25 pb-3"
        onPress={() => onChange(!isOn)}
      >
        <View className="flex-1 gap-0.5">
          <Text className="text-foreground text-base font-normal">{title}</Text>
          {description ? (
            <Text className="text-muted text-sm leading-5 font-normal">
              {description}
            </Text>
          ) : null}
        </View>
        {/* In a view of its own: on iOS a switch stays at the top of its row. */}
        <View>
          <Switch
            value={isOn}
            onValueChange={onChange}
            trackColor={{ true: on, false: isAndroid ? off : undefined }}
            thumbColor={isAndroid ? thumb : undefined}
          />
        </View>
      </Pressable>
    </GroupItem>
  );
};
