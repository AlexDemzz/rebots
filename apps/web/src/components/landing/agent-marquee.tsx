import type { SourceLogo } from "@rebots/db/inbox-types";
import { Button } from "@rebots/ui/components/button";
import { PauseIcon, PlayIcon } from "lucide-react";
import { useId, useState } from "react";

import { PLATFORMS } from "@/components/brand/platforms";

// The box sizes even out how big the marks look: wide or thin ones get more room.
const MARK_SIZE: Record<SourceLogo, string> = {
  grok: "h-5.5 w-6",
  claude: "size-6",
  muse: "h-5 w-7.5",
  openai: "size-5.5",
  orca: "h-5.5 w-9",
  mausbot: "size-5",
  openclaw: "h-5.5 w-6",
  "hermes-agent": "h-4 w-9.5",
  hark: "h-5 w-5.5",
  poke: "h-6 w-5",
  openbot: "size-5",
};

const AgentList = (props: { labelledBy?: string; hidden?: boolean }) => (
  <ul
    aria-labelledby={props.labelledBy}
    aria-hidden={props.hidden || undefined}
    className="agent-marquee-track"
  >
    {PLATFORMS.map((agent) => (
      <li
        key={agent.id}
        className="font-heading flex shrink-0 items-center gap-2 text-lg/none font-medium whitespace-nowrap"
      >
        <span
          aria-hidden
          className={`${MARK_SIZE[agent.id]} ${agent.mask} shrink-0 bg-current mask-contain mask-center mask-no-repeat`}
        />
        {agent.name}
      </li>
    ))}
  </ul>
);

/** The agents Re:bots plugs into, scrolling past. Hovering the logos or the button stops them. */
export const AgentMarquee = () => {
  const labelId = useId();
  const [paused, setPaused] = useState(false);

  return (
    <div className="agent-marquee" data-paused={paused || undefined}>
      <div className="mb-3 flex items-center justify-between gap-4">
        <p id={labelId} className="text-muted-foreground text-sm">
          Plugs into any agent that speaks MCP
        </p>
        <Button
          variant="brand-outline"
          size="icon"
          aria-pressed={paused}
          aria-label="Pause the logos"
          onClick={() => setPaused(!paused)}
          className="relative after:absolute after:-inset-1.5 motion-reduce:hidden"
        >
          {paused ? (
            <PlayIcon aria-hidden className="size-3.5 fill-current" />
          ) : (
            <PauseIcon aria-hidden className="size-3.5 fill-current" />
          )}
        </Button>
      </div>
      <div className="agent-marquee-viewport">
        <AgentList labelledBy={labelId} />
        <AgentList hidden />
      </div>
    </div>
  );
};
