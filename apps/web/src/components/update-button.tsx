import { Button } from "@rebots/ui/components/button";
import { DropdownMenuItem } from "@rebots/ui/components/dropdown-menu";
import { IconRotateClockwise } from "@tabler/icons-react";

import { useDesktopUpdate } from "@/lib/use-desktop-update";

const LABEL = "Restart to update";

/** Only there once the desktop app has a new version to restart into. */
export const UpdateButton = () => {
  const restart = useDesktopUpdate();
  return restart ? (
    <div className="flex flex-none px-3 pb-2">
      <Button variant="secondary" className="flex-1" onClick={restart}>
        <IconRotateClockwise aria-hidden />
        {LABEL}
      </Button>
    </div>
  ) : null;
};

/** The same, where the sidebar has become a menu. */
export const UpdateMenuItem = () => {
  const restart = useDesktopUpdate();
  return restart ? (
    <DropdownMenuItem onSelect={restart}>{LABEL}</DropdownMenuItem>
  ) : null;
};
