import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

import type { ItemTools } from "./use-item-tools";

/** What can be done with an ask besides answering it, where the system draws no buttons of its own. */
export const ItemButtons = ({
  item,
  isAnswerable,
  onOpen,
  onPickTime,
  onDismiss,
}: Omit<ItemTools, "onSnooze">) => (
  <>
    {onOpen ? (
      <Button
        isIconOnly
        variant="ghost"
        accessibilityLabel={`Open in ${item.source.name}`}
        onPress={onOpen}
      >
        <Icon name="open" />
      </Button>
    ) : null}
    {isAnswerable ? (
      <>
        <Button
          isIconOnly
          variant="ghost"
          accessibilityLabel="Snooze"
          onPress={onPickTime}
        >
          <Icon name="snooze" />
        </Button>
        <Button
          isIconOnly
          variant="ghost"
          accessibilityLabel="Dismiss"
          isDisabled={!onDismiss}
          onPress={onDismiss}
        >
          <Icon name="dismiss" />
        </Button>
      </>
    ) : null}
  </>
);
