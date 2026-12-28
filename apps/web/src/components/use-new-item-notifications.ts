import { listInput } from "@rebots/client/paging";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { getDesktopBridge } from "@/lib/desktop";
import { useNotificationAccess } from "@/lib/use-notification-access";
import { useTRPC } from "@/utils/trpc";

const sender = (item: { bot: string; sourceName: string }) =>
  `${item.bot} · ${item.sourceName}`;

const openItem = (navigate: ReturnType<typeof useNavigate>, itemId: string) =>
  navigate({ to: "/inbox", search: { view: "needs", item: itemId } });

export const useNewItemNotifications = () => {
  const trpc = useTRPC();
  const navigate = useNavigate();
  const known = useRef<Set<string> | null>(null);
  const access = useNotificationAccess();
  const canNotify = access === "desktop-app" || access === "granted";
  const needs = useQuery({
    ...trpc.inbox.list.queryOptions(listInput({ view: "needs" })),
    enabled: canNotify,
    refetchInterval: 15_000,
    refetchIntervalInBackground: true,
  });

  useEffect(() => {
    const desktop = getDesktopBridge();
    if (!desktop) {
      return;
    }
    return desktop.onOpenItem((itemId) => {
      openItem(navigate, itemId);
    });
  }, [navigate]);

  useEffect(() => {
    if (!canNotify || !needs.data) {
      return;
    }
    // Updates wait to be read, and call nobody.
    const asks = needs.data.filter((item) => !item.series);
    const ids = new Set(asks.map((item) => item.id));
    const previous = known.current;
    known.current = ids;
    if (!previous) {
      return;
    }
    if (document.visibilityState === "visible" && document.hasFocus()) {
      return;
    }
    const arrived = asks.filter((entry) => !previous.has(entry.id)).slice(0, 3);
    if (arrived.length === 0) {
      return;
    }

    const desktop = getDesktopBridge();
    if (desktop) {
      for (const item of arrived) {
        desktop.notify({ id: item.id, title: item.title, body: sender(item) });
      }
      return;
    }

    for (const item of arrived) {
      const notification = new Notification(item.title, {
        body: sender(item),
        tag: item.id,
      });
      notification.addEventListener("click", () => {
        window.focus();
        openItem(navigate, item.id);
      });
    }
  }, [canNotify, needs.data, navigate]);
};
