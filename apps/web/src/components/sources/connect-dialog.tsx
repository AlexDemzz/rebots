import { Button } from "@openloops/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@openloops/ui/components/dialog";
import { useSyncExternalStore } from "react";

import { AgentLine, McpServerUrl } from "./mcp-setup";

let open = false;
const listeners = new Set<() => void>();

const setOpen = (next: boolean) => {
  open = next;
  for (const listener of listeners) {
    listener();
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const openConnect = () => setOpen(true);

export const useConnectOpen = () =>
  useSyncExternalStore(
    subscribe,
    () => open,
    () => false
  );

export const ConnectDialog = () => (
  <Dialog open={useConnectOpen()} onOpenChange={setOpen}>
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Connect a platform</DialogTitle>
        <DialogDescription>
          Add the OpenLoops MCP server to the platform where your agents run. On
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
