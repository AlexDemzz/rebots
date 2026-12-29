import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { Toast } from "heroui-native/toast";
import type { ToastComponentProps } from "heroui-native/toast";
import { cn } from "heroui-native/utils";
import { View } from "react-native";
import { useUniwind, withUniwind } from "uniwind";

import { Button } from "./button";
import { Icon } from "./icon";

export interface NoticeContent {
  title: string;
  description?: string;
  action?: { label: string; onPress: () => void };
}

const Glass = withUniwind(GlassView);
const hasGlass = process.env.EXPO_OS === "ios" && isLiquidGlassAvailable();

/**
 * The system's glass from iOS 26. Elsewhere the pill is opaque: without a blur, the header it
 * covers would show through its words.
 */
const Backdrop = ({ className }: { className: string }) => {
  const { theme } = useUniwind();
  return hasGlass ? (
    <Glass
      className={cn("absolute inset-0", className)}
      colorScheme={theme.endsWith("dark") ? "dark" : "light"}
    />
  ) : (
    <View
      className={cn("bg-raised shadow-overlay absolute inset-0", className)}
    />
  );
};

/** What just happened, on one line in a pill. Only a failure takes a color, and the lines it needs. */
export const Notice = ({
  toast,
  isFailure,
  title,
  description,
  action,
}: NoticeContent & { toast: ToastComponentProps; isFailure: boolean }) => {
  // Half the height of one line, so that a failure on several keeps the same corners.
  const shape = isFailure ? "rounded-[26px]" : "rounded-full";
  return (
    <Toast
      {...toast}
      placement="top"
      variant={isFailure ? "danger" : "default"}
      background={<Backdrop className={shape} />}
      className={cn(
        "min-h-13 flex-row items-center gap-2.5 overflow-visible bg-transparent py-1.5 ps-4 pe-2 shadow-none",
        shape
      )}
    >
      <Icon
        name={isFailure ? "warning" : "done"}
        size={20}
        color={isFailure ? "danger" : "foreground"}
      />
      <Toast.Title numberOfLines={isFailure ? 4 : 1} className="flex-1">
        {title}
        {description ? (
          <Toast.Description>{`  ${description}`}</Toast.Description>
        ) : null}
      </Toast.Title>
      {action ? (
        <Button
          size="sm"
          variant="secondary"
          isPill
          onPress={() => {
            toast.hide(toast.id);
            action.onPress();
          }}
        >
          {action.label}
        </Button>
      ) : null}
    </Toast>
  );
};
