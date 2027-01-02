import { Button } from "@rebots/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@rebots/ui/components/empty";
import { IconPlug } from "@tabler/icons-react";

import { openConnect } from "./connect-dialog";

/** What the inbox and the page of the bots show until there is one. */
export const NoBots = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <IconPlug />
      </EmptyMedia>
      <EmptyTitle>
        <h2>No bot connected yet</h2>
      </EmptyTitle>
      <EmptyDescription>
        Connect one, and its questions arrive in your inbox.
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button onClick={openConnect}>Connect a bot</Button>
    </EmptyContent>
  </Empty>
);
