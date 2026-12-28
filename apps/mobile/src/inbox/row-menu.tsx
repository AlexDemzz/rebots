import type { BottomSheetRef } from "heroui-native/bottom-sheet";
import type { RefObject } from "react";

import { Icon } from "@/components/ui/icon";
import { MenuSheet, MenuSheetItem } from "@/components/ui/menu-sheet";

import type { RowData } from "./row-data";

/** What a long press on a row offers on Android. One for the whole list: a row holds no sheet. */
export const RowMenu = ({
  ref,
  row,
  onSnooze,
  onDismiss,
}: {
  ref: RefObject<BottomSheetRef | null>;
  row: RowData | undefined;
  onSnooze: (id: string) => void;
  onDismiss: (id: string) => void;
}) => {
  const choose = (act: (id: string) => void) => () => {
    ref.current?.dismiss();
    if (row) {
      act(row.id);
    }
  };
  return (
    <MenuSheet ref={ref} title={row?.title}>
      {row?.isUpdate ? null : (
        <MenuSheetItem
          icon={<Icon name="snooze" size={22} color="muted" />}
          onPress={choose(onSnooze)}
        >
          Snooze
        </MenuSheetItem>
      )}
      <MenuSheetItem
        icon={
          <Icon
            name={row?.isUpdate ? "check" : "dismiss"}
            size={22}
            color="muted"
          />
        }
        onPress={choose(onDismiss)}
      >
        {row?.isUpdate ? "Got it" : "Dismiss"}
      </MenuSheetItem>
    </MenuSheet>
  );
};
