import type { InboxView } from "@rebots/client/types";
import { useSearch } from "@tanstack/react-router";

import { VIEWS } from "./views";

/** The view and the source in the address, from anywhere in the app. Changing one keeps the other. */
export const useInboxPlace = (): {
  view: InboxView;
  source: string | undefined;
} => {
  const { view, source } = useSearch({ strict: false });
  return {
    view: VIEWS.find((entry) => entry.view === view)?.view ?? "needs",
    source: typeof source === "string" ? source : undefined,
  };
};
