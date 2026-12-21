import type {
  StatTone,
  StatsBlock as StatsBlockData,
} from "@openloops/db/inbox-types";
import { cn } from "@openloops/ui/lib/utils";

const NOTE_TONE: Record<StatTone, string> = {
  good: "text-success",
  bad: "text-destructive",
  neutral: "text-muted-foreground",
};

export const StatsBlock = ({ block }: { block: StatsBlockData }) => (
  <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2">
    {block.items.map((stat) => (
      <div
        key={stat.label}
        className="ring-foreground/10 flex flex-col gap-0.5 rounded-2xl px-3 py-2.5 ring-1"
      >
        <dt className="text-muted-foreground text-xs">{stat.label}</dt>
        <dd className="text-base font-semibold tabular-nums">{stat.value}</dd>
        {stat.note ? (
          <dd className={cn("text-xs", NOTE_TONE[stat.tone ?? "neutral"])}>
            {stat.note}
          </dd>
        ) : null}
      </div>
    ))}
  </dl>
);
