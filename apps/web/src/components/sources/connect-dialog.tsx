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
let sourceName: string | null = null;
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

export const openConnect = (forSource: string | null = null) => {
  sourceName = forSource;
  setOpen(true);
};

export const useConnectOpen = () =>
  useSyncExternalStore(
    subscribe,
    () => open,
    () => false
  );

const useSourceName = () =>
  useSyncExternalStore(
    subscribe,
    () => sourceName,
    () => null
  );

export const ConnectDialog = () => {
  const name = useSourceName();
  return (
    <Dialog open={useConnectOpen()} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {name ? `Connect agents to ${name}` : "Connect a platform"}
          </DialogTitle>
          <DialogDescription>
            {name
              ? `Add the OpenLoops MCP server to the agent. On first use it opens a page where you sign in and pick ${name}.`
              : "Add the OpenLoops MCP server to the platform where your agents run. On first use it opens a page where you sign in and name the platform."}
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
