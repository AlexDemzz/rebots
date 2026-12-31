import { openLabel } from "@rebots/client/format";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useLinkPress } from "@/lib/use-link-press";

/** The page the bot gave with its item, by the name of its site. */
export const ItemLink = ({ url }: { url: string }) => {
  const label = openLabel(url);
  return (
    <Button
      {...useLinkPress(url)}
      variant="secondary"
      className="my-1 max-w-full self-start"
      // Without it, a screen reader also reads the name of the icon.
      accessibilityLabel={label}
    >
      <Button.Label numberOfLines={1}>{label}</Button.Label>
      <Icon name="open" size={15} color="muted" />
    </Button>
  );
};
