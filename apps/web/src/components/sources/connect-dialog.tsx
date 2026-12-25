import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@rebots/ui/components/dialog";
import { CheckIcon } from "lucide-react";
import { useState } from "react";

import { BOTS, calledName } from "@/components/connect/bots";
import type { Bot, BotId } from "@/components/connect/bots";
import {
  BotPicker,
  Connected,
  ConnectSteps,
} from "@/components/connect/connect-flow";
import { useConnection } from "@/components/connect/use-connection";
import { createDialogStore } from "@/lib/dialog-store";
import { useTrackModal } from "@/lib/modal-open";

const { setOpen, useOpen } = createDialogStore();

let startWith: BotId | undefined;

/** Opens on the list of bots, or on the steps of the one that was already picked. */
export const openConnect = (id?: BotId) => {
  startWith = id;
  setOpen(true);
};

const botOf = (id: BotId | undefined) => BOTS.find((bot) => bot.id === id);

const ConnectBot = ({ bot, onBack }: { bot: Bot; onBack: () => void }) => {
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
          <DialogTitle>Connect {calledName(bot)}</DialogTitle>
        )}
      </DialogHeader>
      {isConnected ? (
        <Connected name={source.name} />
      ) : (
        <ConnectSteps bot={bot} allowed={state === "allowed"} onBack={onBack} />
      )}
      {/* The owner is often in another window by then: said aloud, since nothing here has the focus. */}
      <output className="sr-only">
        {isConnected ? `${source.name} is connected` : null}
      </output>
    </>
  );
};

/** Mounted with the dialog, so each opening starts over. */
const ConnectContent = () => {
  const [bot, setBot] = useState<Bot | undefined>(() => botOf(startWith));
  if (!bot) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>Which bot do you use?</DialogTitle>
          <DialogDescription>
            Connect it once. Its questions then arrive in your inbox.
          </DialogDescription>
        </DialogHeader>
        <BotPicker onPick={(id) => setBot(botOf(id))} />
      </>
    );
  }
  return <ConnectBot key={bot.id} bot={bot} onBack={() => setBot(undefined)} />;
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
