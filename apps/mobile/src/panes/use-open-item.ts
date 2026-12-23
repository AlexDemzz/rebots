import { useRouter } from "expo-router";

import { selectItem } from "./selected";
import { usePanes } from "./use-panes";

/** Opens an ask where this window shows it: beside the list, or as a page. */
export const useOpenItem = () => {
  const router = useRouter();
  const { isWide } = usePanes();
  return (id: string) => {
    if (isWide) {
      selectItem(id);
      router.navigate("/");
    } else {
      router.push({ pathname: "/item/[id]", params: { id } });
    }
  };
};
