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
import {
  IconKeyboard,
  IconPlug,
  IconPlus,
  IconSettings,
} from "@tabler/icons-react";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { createDialogStore } from "@/lib/dialog-store";
import { useModalOpen, useTrackModal } from "@/lib/modal-open";
import { useTRPC } from "@/utils/trpc";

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
      description="Search the views, the sources and the pages."
    >
      <Command>
        <CommandInput placeholder="Go to a view, a source or a page…" />
        <CommandList>
          <CommandEmpty>Nothing by that name.</CommandEmpty>
          <CommandGroup heading="Views">
            {VIEWS.map(({ view, label, icon: Icon }) => (
              <CommandItem
                key={view}
                label={label}
                onSelect={choose(() =>
                  navigate({ to: "/inbox", search: { view } })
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
            <CommandGroup heading="Sources">
              {sources.data.map((source) => (
                <CommandItem
                  key={source.id}
                  label={source.name}
                  onSelect={choose(() =>
                    navigate({
                      to: "/inbox",
                      search: { view: "needs", source: source.id },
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
                <IconPlug />
              </NavIcon>
              Manage sources
            </CommandItem>
            <CommandItem label="Connect a bot" onSelect={choose(openConnect)}>
              <NavIcon>
                <IconPlus />
              </NavIcon>
              Connect a bot
            </CommandItem>
            <CommandItem
              label="Settings"
              onSelect={choose(() => navigate({ to: "/settings" }))}
            >
              <NavIcon>
                <IconSettings />
              </NavIcon>
              Settings
            </CommandItem>
            <CommandItem
              label="Keyboard shortcuts"
              onSelect={choose(openShortcuts)}
            >
              <NavIcon>
                <IconKeyboard />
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
