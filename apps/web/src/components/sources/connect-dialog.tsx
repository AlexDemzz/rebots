import { connectionNews } from "@rebots/client/connection";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@rebots/ui/components/dialog";
import { CheckIcon } from "lucide-react";
import { useEffect, useRef } from "react";

import {
  Connected,
  ConnectSteps,
  WebhookStep,
} from "@/components/connect/connect-flow";
import { useConnection } from "@/components/connect/use-connection";
import { createDialogStore } from "@/lib/dialog-store";
import { useTrackModal } from "@/lib/modal-open";

const { setOpen, useOpen } = createDialogStore();

export const openConnect = () => setOpen(true);

/** Mounted with the dialog, so each opening waits for a new connection. */
const ConnectContent = () => {
  const connection = useConnection();
  const { step } = connection;
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // What was pressed can be gone with the step it was in.
    if (step !== "message" && document.activeElement === document.body) {
      title.current?.focus();
    }
  }, [step]);

  const content = () => {
    switch (connection.step) {
      case "webhook": {
        return (
          <WebhookStep key={connection.source.id} source={connection.source} />
        );
      }
      case "connected": {
        return (
          <Connected
            source={connection.source}
            takesWebhook={connection.takesWebhook}
            onLeave={() => setOpen(false)}
          />
        );
      }
      default: {
        return <ConnectSteps allowed={step === "finish"} />;
      }
    }
  };

  return (
    <>
      <DialogHeader>
        {connection.step === "connected" ? (
          <div className="flex gap-2">
            <CheckIcon
              aria-hidden
              className="text-success motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-50 size-5 flex-none duration-200 ease-out"
            />
            <DialogTitle
              ref={title}
              tabIndex={-1}
              className="min-w-0 wrap-anywhere"
            >
              {connection.source.name} is connected
            </DialogTitle>
          </div>
        ) : (
          <DialogTitle ref={title} tabIndex={-1}>
            {step === "webhook" ? "One last step" : "Connect a bot"}
          </DialogTitle>
        )}
      </DialogHeader>
      {content()}
      {/* The owner is often in another window by then: said aloud, since nothing here has the focus. */}
      <output className="sr-only">{connectionNews(connection)}</output>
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
