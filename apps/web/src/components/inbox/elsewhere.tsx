import type { InboxView } from "@rebots/client/types";
import { holds } from "@rebots/client/views";
import { Avatar, AvatarFallback } from "@rebots/ui/components/avatar";
import { EmptyContent } from "@rebots/ui/components/empty";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@rebots/ui/components/item";
import { ItemInsetSeparator } from "@rebots/ui/components/item-inset-separator";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { RowEnd } from "@/components/row-end";
import { useTRPC } from "@/utils/trpc";

import { VIEWS } from "./views";

const MEANING: Partial<Record<InboxView, string>> = {
  snoozed: "They come back on their own",
  waiting: "Answered, not acted on yet",
};

/** What an empty inbox still has in its other views, in the same rows as the list of bots. */
export const Elsewhere = () => {
  const trpc = useTRPC();
  const { data: counts } = useQuery(trpc.inbox.counts.queryOptions());
  const others = VIEWS.flatMap(({ view, label, icon }) => {
    const value = view === "needs" ? undefined : holds(counts, view);
    return value ? [{ view, label, Icon: icon, value }] : [];
  });
  if (others.length === 0) {
    return null;
  }
  return (
    <EmptyContent>
      <ItemGroup variant="muted">
        {others.map(({ view, label, Icon, value }) => (
          <li key={view}>
            <Item
              size="sm"
              render={<Link to="/inbox" search={{ view, source: undefined }} />}
            >
              <ItemMedia>
                <Avatar aria-hidden variant="tile">
                  <AvatarFallback>
                    <Icon className="size-4.5" />
                  </AvatarFallback>
                </Avatar>
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{label}</ItemTitle>
                <ItemDescription>{MEANING[view]}</ItemDescription>
              </ItemContent>
              <RowEnd count={counts?.[view] ?? 0} label={value} />
              <ItemInsetSeparator aria-hidden />
            </Item>
          </li>
        ))}
      </ItemGroup>
    </EmptyContent>
  );
};
