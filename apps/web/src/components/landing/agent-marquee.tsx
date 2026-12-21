import { PauseIcon, PlayIcon } from "lucide-react";
import { useId, useState } from "react";

// The personal agents people are talking about, OpenBot last. Each mark is the project's
// own, cropped to its drawing and painted in ink through a mask, so the files' colours never
// show. The box sizes even out how big the marks look: wide or thin ones get more room.
const AGENTS = [
  // https://grok.com/product/bot (x.ai/bot). Mark: svgl.app's Grok.
  { name: "Grok Bot", mark: "h-5.5 w-6 mask-[url(/logos/grok.svg)]" },
  // https://claude.com/resources/articles/claude-duet. Mark: svgl.app's Claude.
  { name: "Claude Duet", mark: "size-6 mask-[url(/logos/claude.svg)]" },
  // https://muse.ai. Mark: muse.ai/images/landing/brand/muse-logo.svg.
  { name: "Muse", mark: "h-5 w-7.5 mask-[url(/logos/muse.svg)]" },
  // https://chatgpt.com/dots. Mark: svgl.app's OpenAI.
  { name: "Dots", mark: "size-5.5 mask-[url(/logos/openai.svg)]" },
  // https://orca.dev (Orca Bots, github.com/stablyai/orca). Mark: orca.dev/logo.svg.
  { name: "Orca Bots", mark: "h-5.5 w-9 mask-[url(/logos/orca.svg)]" },
  // https://mausbot.com. Mark: mausbot.com/icon.svg, the face cut out of its tile.
  { name: "MausBot", mark: "size-5 mask-[url(/logos/mausbot.svg)]" },
  // https://openclaw.ai. Mark: openclaw.ai/favicon.svg, the eyes cut out.
  { name: "OpenClaw", mark: "h-5.5 w-6 mask-[url(/logos/openclaw.svg)]" },
  // https://hermesagent.com (Nous Research). Mark: the wing it shows for Hermes Agent, retraced
  // from its bitmap trace into smooth curves (50 KB down to 3 KB).
  {
    name: "Hermes Agent",
    mark: "h-4 w-9.5 mask-[url(/logos/hermes-agent.svg)]",
  },
  // https://hark.com. Mark: the logo in hark.com's header.
  { name: "Hark", mark: "h-5 w-5.5 mask-[url(/logos/hark.svg)]" },
  // https://poke.com. Mark: the logo in poke.com's header.
  { name: "Poke", mark: "h-6 w-5 mask-[url(/logos/poke.svg)]" },
  // https://openbot.run. Mark: the logo in openbot.run's header, the eyes cut out.
  { name: "OpenBot", mark: "size-5 mask-[url(/logos/openbot.svg)]" },
] as const;

const AgentList = (props: { labelledBy?: string; hidden?: boolean }) => (
  <ul
    aria-labelledby={props.labelledBy}
    aria-hidden={props.hidden || undefined}
    className="agent-marquee-track"
  >
    {AGENTS.map((agent) => (
      <li
        key={agent.name}
        className="font-heading flex shrink-0 items-center gap-2 text-lg/none font-medium whitespace-nowrap"
      >
        <span
          aria-hidden
          className={`${agent.mark} shrink-0 bg-current mask-contain mask-center mask-no-repeat`}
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
        <button
          type="button"
          aria-pressed={paused}
          aria-label="Pause the logos"
          onClick={() => setPaused(!paused)}
          className="border-ink outline-ink fine-hover:bg-brand relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-2 outline-offset-4 after:absolute after:-inset-1.5 after:rounded-full focus-visible:outline-2 motion-reduce:hidden"
        >
          {paused ? (
            <PlayIcon aria-hidden className="size-3.5 fill-current" />
          ) : (
            <PauseIcon aria-hidden className="size-3.5 fill-current" />
          )}
        </button>
      </div>
      <div className="agent-marquee-viewport">
        <AgentList labelledBy={labelId} />
        <AgentList hidden />
      </div>
    </div>
  );
};
