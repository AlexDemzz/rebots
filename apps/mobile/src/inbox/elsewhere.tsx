import { holds } from "@rebots/client/views";
import { useQuery } from "@tanstack/react-query";

import { Group, GroupRow } from "@/components/ui/group";
import { useTRPC } from "@/lib/trpc";

import { goToPlace } from "./place";
import { VIEWS } from "./views";

/** What an empty inbox still has in its other views. The menu holds them too, behind an icon that doesn't say so. */
export const Elsewhere = ({ isTinted }: { isTinted?: boolean }) => {
  const trpc = useTRPC();
  const { data: counts } = useQuery(trpc.inbox.counts.queryOptions());
  const others = VIEWS.flatMap(({ view, label }) => {
    const value = view === "needs" ? undefined : holds(counts, view);
    return value ? [{ view, label, value }] : [];
  });
  if (others.length === 0) {
    return null;
  }
  return (
    <Group isTinted={isTinted}>
      {others.map(({ view, label, value }) => (
        <GroupRow
          key={view}
          title={label}
          value={value}
          accessory="chevron"
          onPress={() => goToPlace({ view, sourceId: undefined })}
        />
      ))}
    </Group>
  );
};
