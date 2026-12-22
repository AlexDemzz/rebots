import { Button } from "@rebots/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@rebots/ui/components/dialog";

import { createDialogStore } from "@/lib/dialog-store";
import { useTrackModal } from "@/lib/modal-open";

import { AgentLine, McpServerUrl } from "./mcp-setup";

const { setOpen, useOpen } = createDialogStore();

export const openConnect = () => setOpen(true);

export const ConnectDialog = () => {
  const open = useOpen();
  useTrackModal(open);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Connect a platform</DialogTitle>
          <DialogDescription>
            Add the Re:bots MCP server to the platform where your agents run. On
            first use it opens a page where you sign in and name the platform.
          </DialogDescription>
        </DialogHeader>
        <div className="flex min-w-0 flex-col gap-4">
          <McpServerUrl />
          <AgentLine />
        </div>
        <DialogFooter>
          <DialogClose render={<Button />}>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
