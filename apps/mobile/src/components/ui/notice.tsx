import { Toast } from "heroui-native/toast";
import type { ToastComponentProps } from "heroui-native/toast";
import { View } from "react-native";

export interface NoticeContent {
  title: string;
  description?: string;
  action?: { label: string; onPress: () => void };
}

/** What just happened, in ink on the paper of the app. Only a failure takes a color. */
export const Notice = ({
  toast,
  isFailure,
  title,
  description,
  action,
}: NoticeContent & { toast: ToastComponentProps; isFailure: boolean }) => (
  <Toast
    {...toast}
    placement="top"
    variant={isFailure ? "danger" : "default"}
    className="border-edge flex-row items-center gap-3 border py-2 ps-4 pe-2.5"
  >
    <View className="flex-1">
      <Toast.Title numberOfLines={description ? 2 : 1}>{title}</Toast.Title>
      {description ? (
        <Toast.Description numberOfLines={2}>{description}</Toast.Description>
      ) : null}
    </View>
    {action ? (
      <Toast.Action
        size="sm"
        variant="secondary"
        onPress={() => {
          toast.hide(toast.id);
          action.onPress();
        }}
      >
        {action.label}
      </Toast.Action>
    ) : null}
  </Toast>
);
