import type { ToastManager } from "heroui-native/toast";

interface Notice {
  title: string;
  description?: string;
  /** How long it stays, in ms. */
  duration?: number;
  action?: { label: string; onPress: () => void };
}

let manager: ToastManager | undefined;
let shownId: string | undefined;
let count = 0;

/** Called once by the root, so what runs outside React can speak too. */
export const connectToasts = (toasts: ToastManager) => {
  manager = toasts;
};

const show = (
  variant: "default" | "success" | "danger",
  { title, description, duration = 4000, action }: Notice
) => {
  if (!manager) {
    return;
  }
  // One at a time: no older notice offers an undo whose window has passed.
  if (shownId) {
    manager.hide(shownId);
  }
  count += 1;
  shownId = `notice-${count}`;
  manager.show({
    id: shownId,
    variant,
    label: title,
    description,
    duration,
    actionLabel: action?.label,
    onActionPress: action
      ? ({ hide }) => {
          hide("all");
          action.onPress();
        }
      : undefined,
  });
};

export const toast = {
  info: (notice: Notice) => show("default", notice),
  success: (notice: Notice) => show("success", notice),
  error: (notice: Notice) => show("danger", notice),
};
