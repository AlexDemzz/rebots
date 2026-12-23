import { focusManager, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { usePathname, useRouter } from "expo-router";
import { useEffect, useEffectEvent } from "react";

import { noteNotificationTap } from "@/analytics/openings";
import { hasLeaving } from "@/inbox/leaving";
import { goToPlace } from "@/inbox/place";
import { useTRPC } from "@/lib/trpc";
import { getSelected } from "@/panes/selected";
import { useOpenItem } from "@/panes/use-open-item";

import { createChannel } from "./access";
import { registerDevice } from "./device";
import { itemIdOf, keyOf } from "./payload";

let shownPath = "";
let openedKey: string | undefined;

const isOnScreen = (itemId: string | undefined) =>
  itemId !== undefined &&
  (shownPath === `/item/${itemId}` ||
    (shownPath === "/" && getSelected() === itemId));

Notifications.setNotificationHandler({
  handleNotification: (notification) => {
    const isNews = !isOnScreen(itemIdOf(notification));
    return Promise.resolve({
      shouldShowBanner: isNews,
      shouldShowList: isNews,
      shouldPlaySound: isNews,
      // The app keeps the badge itself while it runs.
      shouldSetBadge: false,
    });
  },
});

const useRegistration = () => {
  useEffect(() => {
    const start = async () => {
      await createChannel();
      await registerDevice();
    };
    // Nothing on the first screen waits for it.
    const idle = requestIdleCallback(
      () => {
        start();
      },
      { timeout: 3000 }
    );
    const stopFocus = focusManager.subscribe((isFocused) => {
      if (isFocused) {
        registerDevice();
      }
    });
    const tokens = Notifications.addPushTokenListener(() => {
      registerDevice();
    });
    return () => {
      cancelIdleCallback(idle);
      stopFocus();
      tokens.remove();
    };
  }, []);
};

const useBadge = () => {
  const trpc = useTRPC();
  const { data: needs } = useQuery(
    trpc.inbox.counts.queryOptions(undefined, {
      select: (counts) => counts.needs,
    })
  );
  useEffect(() => {
    if (needs === undefined) {
      return;
    }
    const show = () => {
      Notifications.setBadgeCountAsync(needs);
    };
    show();
    // A push that came while the app was away has set its own count.
    return focusManager.subscribe(show);
  }, [needs]);
};

const useIncoming = () => {
  const trpc = useTRPC();
  const router = useRouter();
  const openItem = useOpenItem();
  const queryClient = useQueryClient();

  const refresh = () => {
    // A list fetched now would still hold an item whose own answer is on its way.
    if (hasLeaving()) {
      return;
    }
    queryClient.invalidateQueries({ queryKey: trpc.inbox.pathKey() });
    queryClient.invalidateQueries({ queryKey: trpc.sources.list.queryKey() });
  };

  const onArrival = useEffectEvent(refresh);

  const onTap = useEffectEvent(
    ({ notification }: Notifications.NotificationResponse) => {
      const key = keyOf(notification);
      // At a cold start the same tap can come twice: as the last one, and as an event.
      if (key === openedKey) {
        return;
      }
      openedKey = key;
      noteNotificationTap();
      Notifications.clearLastNotificationResponse();

      const itemId = itemIdOf(notification);
      refresh();
      if (isOnScreen(itemId)) {
        return;
      }
      goToPlace({ view: "needs", sourceId: undefined });
      router.dismissTo("/");
      if (itemId) {
        openItem(itemId);
      }
    }
  );

  useEffect(() => {
    const arrivals = Notifications.addNotificationReceivedListener(() =>
      onArrival()
    );
    const taps = Notifications.addNotificationResponseReceivedListener(
      (response) => onTap(response)
    );
    const launch = Notifications.getLastNotificationResponse();
    if (launch) {
      onTap(launch);
    }
    return () => {
      arrivals.remove();
      taps.remove();
    };
  }, []);
};

/** Everything a signed-in app does with pushes. Draws nothing, so what it follows never renders a screen. */
export const PushBridge = () => {
  const pathname = usePathname();
  useEffect(() => {
    shownPath = pathname;
  }, [pathname]);
  useRegistration();
  useBadge();
  useIncoming();
  return null;
};
