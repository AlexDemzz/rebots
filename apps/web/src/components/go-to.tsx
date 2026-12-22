import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@rebots/ui/components/command";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  KeyboardIcon,
  LayersIcon,
  PlugIcon,
  PlusIcon,
  SettingsIcon,
} from "lucide-react";

import { createDialogStore } from "@/lib/dialog-store";
import { useModalOpen, useTrackModal } from "@/lib/modal-open";
import { useTRPC } from "@/utils/trpc";

import { useInboxPlace } from "./inbox/use-inbox-place";
import { VIEWS } from "./inbox/views";
import { NavIcon } from "./nav-icon";
import { openShortcuts } from "./shortcuts-dialog";
import { openConnect } from "./sources/connect-dialog";
import { SourceTile } from "./sources/source-tile";

const { setOpen, useOpen } = createDialogStore();

export const openGoTo = () => setOpen(true);

/** Every place in the app, one search away. */
export const GoTo = () => {
  const open = useOpen();
  useTrackModal(open);
  const modalOpen = useModalOpen();
  useHotkey("Mod+K", () => setOpen(!open), { enabled: open || !modalOpen });

  const trpc = useTRPC();
  const navigate = useNavigate();
  const current = useInboxPlace();
  const sources = useQuery(trpc.sources.list.queryOptions());

  const choose = (go: () => unknown) => () => {
    setOpen(false);
    go();
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Go to"
      description="Search the views, the inboxes and the pages."
    >
      <Command>
        <CommandInput placeholder="Go to an inbox, a view or a page…" />
        <CommandList>
          <CommandEmpty>Nothing by that name.</CommandEmpty>
          <CommandGroup heading="Views">
            {VIEWS.map(({ view, label, icon: Icon }) => (
              <CommandItem
                key={view}
                label={label}
                onSelect={choose(() =>
                  navigate({
                    to: "/inbox",
                    search: { view, source: current.source },
                  })
                )}
              >
                <NavIcon>
                  <Icon />
                </NavIcon>
                {label}
              </CommandItem>
            ))}
          </CommandGroup>
          {sources.data?.length ? (
            <CommandGroup heading="Inboxes">
              <CommandItem
                label="All inboxes"
                onSelect={choose(() =>
                  navigate({ to: "/inbox", search: { view: current.view } })
                )}
              >
                <NavIcon>
                  <LayersIcon />
                </NavIcon>
                All inboxes
              </CommandItem>
              {sources.data.map((source) => (
                <CommandItem
                  key={source.id}
                  label={source.name}
                  onSelect={choose(() =>
                    navigate({
                      to: "/inbox",
                      search: { view: current.view, source: source.id },
                    })
                  )}
                >
                  <SourceTile source={source} size="xs" />
                  {source.name}
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
          <CommandGroup heading="Pages">
            <CommandItem
              label="Manage sources"
              onSelect={choose(() => navigate({ to: "/sources" }))}
            >
              <NavIcon>
                <PlugIcon />
              </NavIcon>
              Manage sources
            </CommandItem>
            <CommandItem
              label="Connect a platform"
              onSelect={choose(() => openConnect())}
            >
              <NavIcon>
                <PlusIcon />
              </NavIcon>
              Connect a platform
            </CommandItem>
            <CommandItem
              label="Settings"
              onSelect={choose(() => navigate({ to: "/settings" }))}
            >
              <NavIcon>
                <SettingsIcon />
              </NavIcon>
              Settings
            </CommandItem>
            <CommandItem
              label="Keyboard shortcuts"
              onSelect={choose(openShortcuts)}
            >
              <NavIcon>
                <KeyboardIcon />
              </NavIcon>
              Keyboard shortcuts
              <CommandShortcut>?</CommandShortcut>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
};
