import { usePathname, useRouter } from "expo-router";
import { useEffect, useEffectEvent, useRef } from "react";

import { selectItem, useSelectedItem } from "./selected";

/** Keeps the open ask open when the window loses its second pane: it becomes a page over the list. */
export const useFold = (isWide: boolean) => {
  const router = useRouter();
  const pathname = usePathname();
  const selectedId = useSelectedItem();
  const wasWide = useRef(isWide);

  const fold = useEffectEvent(() => {
    if (selectedId && pathname === "/") {
      router.push({ pathname: "/item/[id]", params: { id: selectedId } });
    }
    selectItem(undefined);
  });

  useEffect(() => {
    if (wasWide.current && !isWide) {
      fold();
    }
    wasWide.current = isWide;
  }, [isWide]);
};
