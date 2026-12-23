import { Alert } from "react-native";

export interface Question {
  title: string;
  message: string;
  /** The way out, on the left. */
  cancel: string;
  action: string;
  isDestructive?: boolean;
  onConfirm: () => void;
}

/** Asks before something that can't be taken back, in the system's own alert. */
export const confirm = ({
  title,
  message,
  cancel,
  action,
  isDestructive,
  onConfirm,
}: Question) =>
  Alert.alert(title, message, [
    { text: cancel, style: "cancel" },
    {
      text: action,
      style: isDestructive ? "destructive" : undefined,
      onPress: onConfirm,
    },
  ]);

/** Where Android draws its question. */
export const ConfirmHost = () => null;
