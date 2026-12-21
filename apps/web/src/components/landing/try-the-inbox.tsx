import { AgentMarquee } from "./agent-marquee";
import { PrimaryAction } from "./get-started-actions";
import { InboxPreview } from "./preview/inbox-preview";

export const TryTheInbox = ({
  now,
}: {
  /** When the page was asked for. */
  now: number;
}) => (
  <section id="app" aria-labelledby="app-title" className="scroll-mt-4 pt-6">
    <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
      <h2
        id="app-title"
        className="font-heading text-xl/tight font-semibold tracking-tight"
      >
        Go on, answer them.
      </h2>
      <p className="text-muted-foreground text-sm">
        This is the inbox, running on sample asks.
      </p>
    </div>
    <InboxPreview emptyAction={<PrimaryAction size="compact" />} now={now} />
    <div className="mt-8">
      <AgentMarquee />
    </div>
  </section>
);
