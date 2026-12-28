import { webhookWorks } from "@rebots/client/webhook";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@rebots/ui/components/dialog";
import { CheckIcon } from "lucide-react";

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
  const { state, source, takesWebhook } = useConnection();
  const needsWebhook = takesWebhook === true && !webhookWorks(source);
  const isConnected = state === "connected" && !needsWebhook;

  const content = () => {
    if (source && needsWebhook) {
      return <WebhookStep key={source.id} source={source} />;
    }
    return isConnected ? (
      <Connected
        source={source}
        takesWebhook={takesWebhook}
        onLeave={() => setOpen(false)}
      />
    ) : (
      <ConnectSteps allowed={state === "allowed"} />
    );
  };
  const news = () => {
    if (needsWebhook) {
      return "Your bot is ready for its webhook";
    }
    return isConnected ? `${source.name} is connected` : null;
  };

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
          <DialogTitle>
            {needsWebhook ? "One last step" : "Connect a bot"}
          </DialogTitle>
        )}
      </DialogHeader>
      {content()}
      {/* The owner is often in another window by then: said aloud, since nothing here has the focus. */}
      <output className="sr-only">{news()}</output>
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
