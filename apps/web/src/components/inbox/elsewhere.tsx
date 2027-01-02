import { holds } from "@rebots/client/views";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@rebots/ui/components/item";
import { ItemInsetSeparator } from "@rebots/ui/components/item-inset-separator";
import { IconChevronRight } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { useTRPC } from "@/utils/trpc";

import { VIEWS } from "./views";

/** What an empty inbox still has in its other views, as in the phone app. */
export const Elsewhere = () => {
  const trpc = useTRPC();
  const { data: counts } = useQuery(trpc.inbox.counts.queryOptions());
  const others = VIEWS.flatMap(({ view, label }) => {
    const value = view === "needs" ? undefined : holds(counts, view);
    return value ? [{ view, label, value }] : [];
  });
  if (others.length === 0) {
    return null;
  }
  return (
    <ItemGroup variant="muted">
      {others.map(({ view, label, value }) => (
        <li key={view}>
          <Item
            size="sm"
            render={<Link to="/inbox" search={{ view, source: undefined }} />}
          >
            <ItemContent>
              <ItemTitle>{label}</ItemTitle>
            </ItemContent>
            <ItemActions>
              <span className="text-muted-foreground leading-snug tabular-nums">
                {value}
              </span>
              <IconChevronRight
                aria-hidden
                className="text-muted-foreground size-4 rtl:rotate-180"
              />
            </ItemActions>
            <ItemInsetSeparator aria-hidden />
          </Item>
        </li>
      ))}
    </ItemGroup>
  );
};
