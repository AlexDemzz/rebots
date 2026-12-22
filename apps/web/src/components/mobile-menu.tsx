import { Button } from "@rebots/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@rebots/ui/components/dropdown-menu";
import { Link } from "@tanstack/react-router";
import { MenuIcon } from "lucide-react";

import { AccountMenuItems } from "./account-menu";
import { openGoTo } from "./go-to";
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
      <MenuIcon />
    </DropdownMenuTrigger>
    <DropdownMenuContent className="w-56">
      <DropdownMenuGroup>
        <UpdateMenuItem />
        <DropdownMenuItem
          render={<Link to="/inbox" search={{ view: "needs" }} />}
        >
          Inbox
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => openGoTo()}>
          Pick an inbox…
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/sources" />}>
          Sources
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => openConnect()}>
          Connect a platform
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
