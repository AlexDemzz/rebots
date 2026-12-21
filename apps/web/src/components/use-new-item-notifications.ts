import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { getDesktopBridge } from "@/lib/desktop";
import { useTRPC } from "@/utils/trpc";

const sender = (item: { bot: string; sourceName: string }) =>
  `${item.bot} · ${item.sourceName}`;

const openItem = (navigate: ReturnType<typeof useNavigate>, itemId: string) =>
  navigate({ to: "/inbox", search: { view: "needs", item: itemId } });

export const useNewItemNotifications = () => {
  const trpc = useTRPC();
  const navigate = useNavigate();
  const known = useRef<Set<string> | null>(null);
  const needs = useQuery({
    ...trpc.inbox.list.queryOptions({ view: "needs" }),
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
    if (!needs.data) {
      return;
    }
    const ids = new Set(needs.data.map((item) => item.id));
    const previous = known.current;
    known.current = ids;
    if (!previous) {
      return;
    }
    if (document.visibilityState === "visible" && document.hasFocus()) {
      return;
    }
    const arrived = needs.data
      .filter((entry) => !previous.has(entry.id))
      .slice(0, 3);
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

    if (!("Notification" in window) || Notification.permission !== "granted") {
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
  }, [needs.data, navigate]);
};
