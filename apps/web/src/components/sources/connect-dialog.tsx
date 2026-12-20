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

import { useTrackModal } from "@/lib/modal-open";

import { AgentLine, McpServerUrl } from "./mcp-setup";

interface ConnectState {
  open: boolean;
  sourceName: string | null;
}

let state: ConnectState = { open: false, sourceName: null };
const listeners = new Set<() => void>();

const setState = (next: ConnectState) => {
  state = next;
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

const CLOSED: ConnectState = { open: false, sourceName: null };

export const openConnect = (sourceName: string | null = null) =>
  setState({ open: true, sourceName });

const copyFor = (sourceName: string | null) =>
  sourceName
    ? {
        title: `Connect agents to ${sourceName}`,
        description: `Add the OpenLoops MCP server to each agent. On first use it opens a page where you sign in and pick ${sourceName}.`,
      }
    : {
        title: "Connect a platform",
        description:
          "Add the OpenLoops MCP server to the platform where your agents run. On first use it opens a page where you sign in and name the platform.",
      };

export const ConnectDialog = () => {
  const { open, sourceName } = useSyncExternalStore(
    subscribe,
    () => state,
    () => CLOSED
  );
  useTrackModal(open);
  const copy = copyFor(sourceName);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => setState({ open: next, sourceName })}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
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
