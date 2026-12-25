import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@rebots/ui/components/dialog";
import { CheckIcon } from "lucide-react";

import { Connected, ConnectSteps } from "@/components/connect/connect-flow";
import { useConnection } from "@/components/connect/use-connection";
import { createDialogStore } from "@/lib/dialog-store";
import { useTrackModal } from "@/lib/modal-open";

const { setOpen, useOpen } = createDialogStore();

export const openConnect = () => setOpen(true);

/** Mounted with the dialog, so each opening waits for a new connection. */
const ConnectContent = () => {
  const { state, source } = useConnection();
  const isConnected = state === "connected";
  return (
    <>
      <DialogHeader>
        {isConnected ? (
          <div className="flex gap-2">
            <CheckIcon aria-hidden className="text-success size-5 flex-none" />
            <DialogTitle className="min-w-0 wrap-anywhere">
              {source.name} is connected
            </DialogTitle>
          </div>
        ) : (
          <DialogTitle>Connect a bot</DialogTitle>
        )}
      </DialogHeader>
      {isConnected ? (
        <Connected name={source.name} />
      ) : (
        <ConnectSteps allowed={state === "allowed"} />
      )}
      {/* The owner is often in another window by then: said aloud, since nothing here has the focus. */}
      <output className="sr-only">
        {isConnected ? `${source.name} is connected` : null}
      </output>
    </>
  );
};

export const ConnectDialog = () => {
  const open = useOpen();
  useTrackModal(open);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg">
        <ConnectContent />
      </DialogContent>
    </Dialog>
  );
};
