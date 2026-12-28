import { recentlyAdvanced, targetOf } from "@rebots/client/triage";
import { useRouter } from "expo-router";

import { isAnswerable } from "@/deck/swipes";
import { useTriage } from "@/inbox/use-triage";
import { openUrl } from "@/lib/open-url";
import { useOpenItem } from "@/panes/use-open-item";

import { useItem } from "./use-item";

/** What the bar of an ask shows and does, whichever bar it is. Nothing until something is known of the ask. */
export const useItemTools = (id: string) => {
  const router = useRouter();
  const { detail, known } = useItem(id);
  const triage = useTriage({ reopen: useOpenItem() });
  if (!known) {
    return null;
  }
  const item = detail.data;
  const page = known.openUrl;
  return {
    item: known,
    /** An update is read or replied to, and never put off. */
    canPutOff: isAnswerable(known) && !known.series,
    /** Missing when the bot gave no page. */
    onOpen: page ? () => openUrl(page) : undefined,
    onSnooze: (until: Date | null) => {
      triage.snooze(known, until, known.snoozedUntil);
    },
    onPickTime: () => router.push({ pathname: "/snooze/[id]", params: { id } }),
    /** Missing until the version that is dismissed is known. */
    onDismiss: item
      ? () => {
          if (!recentlyAdvanced()) {
            triage.dismiss(targetOf(item));
          }
        }
      : undefined,
  };
};

export type ItemTools = NonNullable<ReturnType<typeof useItemTools>>;
