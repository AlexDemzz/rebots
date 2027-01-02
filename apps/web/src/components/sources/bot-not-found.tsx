import { Button } from "@rebots/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@rebots/ui/components/empty";
import { Link } from "@tanstack/react-router";

/** What an old link to a deleted bot, or to its part of the inbox, opens. */
export const BotNotFound = ({ as: Title }: { as: "h1" | "h2" }) => (
  <Empty>
    <EmptyHeader>
      <EmptyTitle>
        <Title>Bot not found</Title>
      </EmptyTitle>
      <EmptyDescription>It may have been deleted.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button
        variant="secondary"
        render={<Link to="/inbox" search={{ view: "needs" }} />}
      >
        Open inbox
      </Button>
    </EmptyContent>
  </Empty>
);
