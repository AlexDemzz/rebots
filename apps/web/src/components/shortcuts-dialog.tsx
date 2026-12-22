import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@rebots/ui/components/dialog";
import { Kbd, KbdGroup } from "@rebots/ui/components/kbd";
import { SidebarMenuButton } from "@rebots/ui/components/sidebar";
import { useHotkey } from "@tanstack/react-hotkeys";
import { KeyboardIcon } from "lucide-react";
import { useState } from "react";

import { useModalOpen, useTrackModal } from "@/lib/modal-open";
import { useModKey } from "@/lib/use-mod-key";

interface Shortcut {
  keys: readonly string[];
  joiner?: string;
  label: string;
}

// Stands for ⌘ or Ctrl, whichever the keyboard has.
const MOD = "Mod";

const GROUPS: { title: string; shortcuts: Shortcut[] }[] = [
  {
    title: "Move",
    shortcuts: [
      { keys: ["J", "K"], joiner: "/", label: "Next / previous item" },
      { keys: ["↓", "↑"], joiner: "/", label: "Next / previous item" },
      { keys: ["Esc"], label: "Close the item" },
    ],
  },
  {
    title: "Answer",
    shortcuts: [
      { keys: ["1", "6"], joiner: "–", label: "Pick the bot's action" },
      { keys: ["R"], label: "Write a reply" },
      { keys: [MOD, "Enter"], label: "Send the reply" },
      { keys: ["E"], label: "Mark done" },
      { keys: ["H"], label: "Snooze" },
      { keys: ["D"], label: "Dismiss" },
      { keys: ["O"], label: "Open where the bot asked" },
      { keys: ["Z"], label: "Undo the last answer" },
    ],
  },
  {
    title: "Go to",
    shortcuts: [
      { keys: ["G", "I"], label: "Inbox" },
      { keys: ["G", "S"], label: "Sources" },
      { keys: ["G", ","], label: "Settings" },
      { keys: [MOD, "B"], label: "Show or hide the sidebar" },
      { keys: ["?"], label: "This list" },
    ],
  },
];

const Keys = ({ shortcut }: { shortcut: Shortcut }) => {
  const modKey = useModKey();
  return (
    <KbdGroup>
      {shortcut.keys.map((key, index) => (
        <span key={key} className="inline-flex items-center gap-1">
          {index > 0 && shortcut.joiner ? (
            <span className="text-muted-foreground">{shortcut.joiner}</span>
          ) : null}
          <Kbd>{key === MOD ? modKey : key}</Kbd>
        </span>
      ))}
    </KbdGroup>
  );
};

export const ShortcutsDialog = () => {
  const [open, setOpen] = useState(false);
  useTrackModal(open);
  const modalOpen = useModalOpen();
  useHotkey("?", () => setOpen(true), { enabled: !modalOpen });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <SidebarMenuButton variant="muted" onClick={() => setOpen(true)}>
        <KeyboardIcon aria-hidden />
        <span className="flex-1">Shortcuts</span>
        <Kbd>?</Kbd>
      </SidebarMenuButton>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            Single keys pause while you type in a field.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          {GROUPS.map((group) => (
            <section key={group.title} className="flex flex-col gap-1.5">
              <h3 className="text-muted-foreground text-xs">{group.title}</h3>
              <dl className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1.5 text-sm">
                {group.shortcuts.map((shortcut) => (
                  <div key={shortcut.keys.join("")} className="contents">
                    <dt>{shortcut.label}</dt>
                    <dd className="justify-self-end">
                      <Keys shortcut={shortcut} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
