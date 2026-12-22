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
    <h2
      id="app-title"
      className="font-heading mb-4 text-xl/tight font-semibold tracking-tight"
    >
      Go on, answer them.
    </h2>
    <InboxPreview emptyAction={<PrimaryAction size="xl" />} now={now} />
    <div className="mt-8">
      <AgentMarquee />
    </div>
  </section>
);
