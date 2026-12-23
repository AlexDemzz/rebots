import { personName } from "@rebots/client/format";
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@rebots/ui/components/dropdown-menu";
import { useRouteContext } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { authClient } from "@/lib/auth-client";

export const useAccount = () => {
  const { name, email } = useRouteContext({
    from: "/_auth",
    select: ({ user }) => user,
  });
  return { name: personName({ name, email }), email };
};

// A full load, so nothing of the account stays in memory.
const leave = () => window.location.assign("/login");

/** Whose account it is and the way out of it, with whatever else the menu offers in between. */
export const AccountMenuItems = ({ children }: { children?: ReactNode }) => {
  const { email } = useAccount();
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>
        <span className="block truncate">{email}</span>
      </DropdownMenuLabel>
      {children ? (
        <>
          {children}
          <DropdownMenuSeparator />
        </>
      ) : null}
      <DropdownMenuItem
        variant="destructive"
        onSelect={() =>
          authClient.signOut({ fetchOptions: { onSuccess: leave } })
        }
      >
        Sign out
      </DropdownMenuItem>
    </DropdownMenuGroup>
  );
};
