import { savedChoice } from "@/lib/saved-choice";

/** How the inbox shows what needs the owner. Chosen after signing in, then in the settings. */
export const LAYOUTS = ["list", "cards"] as const;
export type InboxLayout = (typeof LAYOUTS)[number];

export const LAYOUT_NAME: Record<InboxLayout, string> = {
  list: "List",
  cards: "Cards",
};

/** Null until the owner of this phone has chosen. */
export const { useChoice: useInboxLayout, set: setInboxLayout } = savedChoice(
  "rebots-inbox-layout",
  LAYOUTS
);
