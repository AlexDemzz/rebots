import { Group, GroupRow } from "@/components/ui/group";
import { GroupedScreen } from "@/components/ui/grouped-screen";
import {
  COLOR_THEMES,
  COLOR_THEME_NAME,
  setColorTheme,
  useColorTheme,
} from "@/theme/color-theme";

const ThemeSettingsScreen = () => {
  const selected = useColorTheme();
  return (
    <GroupedScreen>
      <Group footer="System follows the setting of this device.">
        {COLOR_THEMES.map((theme) => (
          <GroupRow
            key={theme}
            kind="radio"
            title={COLOR_THEME_NAME[theme]}
            isSelected={theme === selected}
            accessory={theme === selected ? "check" : undefined}
            onPress={() => setColorTheme(theme)}
          />
        ))}
      </Group>
    </GroupedScreen>
  );
};

export default ThemeSettingsScreen;
