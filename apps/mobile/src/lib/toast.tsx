import type { ToastManager } from "heroui-native/toast";

import { Notice } from "@/components/ui/notice";
import type { NoticeContent } from "@/components/ui/notice";

type ToastInput = NoticeContent & {
  /** How long it stays, in ms. */
  duration?: number;
};

let manager: ToastManager | undefined;
let shownId: string | undefined;
let count = 0;

/** Called once by the root, so what runs outside React can speak too. */
export const connectToasts = (toasts: ToastManager) => {
  manager = toasts;
};

const show = (
  isFailure: boolean,
  { duration = 4000, ...content }: ToastInput
) => {
  if (!manager) {
    return undefined;
  }
  // One at a time: no older notice offers an undo whose window has passed.
  if (shownId) {
    manager.hide(shownId);
  }
  count += 1;
  shownId = `notice-${count}`;
  manager.show({
    id: shownId,
    duration,
    component: (toast) => (
      <Notice toast={toast} isFailure={isFailure} {...content} />
    ),
  });
  return shownId;
};

export const toast = {
  info: (input: ToastInput) => show(false, input),
  error: (input: ToastInput) => show(true, input),
  /** Takes back a notice that no longer holds, unless another has replaced it. */
  dismiss: (id: string | undefined) => {
    if (id && id === shownId) {
      manager?.hide(id);
    }
  },
};
