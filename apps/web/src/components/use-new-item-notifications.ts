import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { useTRPC } from "@/utils/trpc";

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
    if (!needs.data) {
      return;
    }
    const ids = new Set(needs.data.map((item) => item.id));
    const previous = known.current;
    known.current = ids;
    if (
      !previous ||
      !("Notification" in window) ||
      Notification.permission !== "granted"
    ) {
      return;
    }
    if (document.visibilityState === "visible" && document.hasFocus()) {
      return;
    }
    for (const item of needs.data
      .filter((entry) => !previous.has(entry.id))
      .slice(0, 3)) {
      const notification = new Notification(item.title, {
        body: `${item.bot} · ${item.sourceName}`,
        tag: item.id,
      });
      notification.addEventListener("click", () => {
        window.focus();
        navigate({ to: "/inbox", search: { view: "needs", item: item.id } });
      });
    }
  }, [needs.data, navigate]);
};
