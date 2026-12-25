import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@rebots/ui/components/dialog";
import { CheckIcon } from "lucide-react";
import { useState } from "react";

import { BOTS } from "@/components/connect/bots";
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
  if (state === "connected") {
    return (
      <>
        <DialogHeader>
          <div className="flex items-center gap-2">
            <CheckIcon aria-hidden className="text-success size-5" />
            <DialogTitle>{source.name} is connected</DialogTitle>
          </div>
        </DialogHeader>
        <Connected name={source.name} />
      </>
    );
  }
  return (
    <>
      <DialogHeader>
        <DialogTitle>
          Connect {bot.id === "another" ? "your bot" : bot.name}
        </DialogTitle>
      </DialogHeader>
      <ConnectSteps bot={bot} allowed={state === "allowed"} onBack={onBack} />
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
