import type { InboxView } from "@rebots/client/types";
import {
  NavPills,
  NavPillsCount,
  NavPillsItem,
} from "@rebots/ui/components/nav-pills";
import type { RenderProp } from "@ui-sdk/react/primitive";

import { VIEWS, shownCount } from "./views";

/** The four views of a list. `renderTab` is what opens a view: a link in the app. */
export const ViewTabs = ({
  current,
  counts,
  renderTab,
}: {
  current: InboxView;
  counts: Record<InboxView, number> | undefined;
  renderTab: (view: InboxView) => RenderProp;
}) => (
  <NavPills aria-label="Inbox" className="min-w-0 flex-1">
    {VIEWS.map(({ view, short }) => {
      const count = shownCount(counts, view);
      return (
        <NavPillsItem
          key={view}
          current={view === current}
          render={renderTab(view)}
        >
          {short}
          {count ? (
            <NavPillsCount
              className={
                // Short of room, what needs the owner is the last count to go.
                view === "needs"
                  ? "@max-[19rem]:not-in-aria-[current=page]:hidden"
                  : "@max-[21.5rem]:not-in-aria-[current=page]:hidden"
              }
            >
              {count}
            </NavPillsCount>
          ) : null}
        </NavPillsItem>
      );
    })}
  </NavPills>
);
