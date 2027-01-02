import { Button } from "@rebots/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@rebots/ui/components/dropdown-menu";
import { IconMenu2 } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";

import { AccountMenuItems } from "./account-menu";
import { openGoTo } from "./go-to";
import { VIEWS } from "./inbox/views";
import { openConnect } from "./sources/connect-dialog";
import { UpdateMenuItem } from "./update-button";

/** Everything the sidebar leads to, on a screen without room for it. */
export const MobileMenu = () => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Menu"
          className="md:hidden"
        />
      }
    >
      <IconMenu2 />
    </DropdownMenuTrigger>
    <DropdownMenuContent className="w-56">
      <DropdownMenuGroup>
        <UpdateMenuItem />
        {VIEWS.map(({ view, label }) => (
          <DropdownMenuItem
            key={view}
            render={<Link to="/inbox" search={{ view }} />}
          >
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem onSelect={() => openGoTo()}>Go to…</DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/sources" />}>
          All bots
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={openConnect}>
          Connect a bot
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/settings" />}>
          Settings
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <AccountMenuItems />
    </DropdownMenuContent>
  </DropdownMenu>
);
