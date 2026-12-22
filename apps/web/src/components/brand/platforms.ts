import { SOURCE_LOGOS } from "@rebots/db/inbox-types";
import type { SourceLogo } from "@rebots/db/inbox-types";

interface Platform {
  name: string;
  /** The logo as a mask, so it takes the current text color and the file's own never show. */
  mask: string;
  /** For a logo that is itself a filled square: only the figure on it, to draw across a whole tile. */
  figure?: string;
}

/** The personal agents people are talking about, OpenBot last. Each mark is the project's own, cropped to its drawing. */
const CATALOG: Record<SourceLogo, Platform> = {
  // https://grok.com/product/bot (x.ai/bot). Mark: svgl.app's Grok.
  grok: { name: "Grok Bot", mask: "mask-[url(/logos/grok.svg)]" },
  // https://claude.com/resources/articles/claude-duet. Mark: svgl.app's Claude.
  claude: { name: "Claude Duet", mask: "mask-[url(/logos/claude.svg)]" },
  // https://muse.ai. Mark: muse.ai/images/landing/brand/muse-logo.svg.
  muse: { name: "Muse", mask: "mask-[url(/logos/muse.svg)]" },
  // https://chatgpt.com/dots. Mark: svgl.app's OpenAI.
  openai: { name: "Dots", mask: "mask-[url(/logos/openai.svg)]" },
  // https://orca.dev (Orca Bots, github.com/stablyai/orca). Mark: orca.dev/logo.svg.
  orca: { name: "Orca Bots", mask: "mask-[url(/logos/orca.svg)]" },
  // https://mausbot.com. Mark: mausbot.com/icon.svg, the face cut out of its tile.
  mausbot: {
    name: "MausBot",
    mask: "mask-[url(/logos/mausbot.svg)]",
    figure: "mask-[url(/logos/mausbot-figure.svg)]",
  },
  // https://openclaw.ai. Mark: openclaw.ai/favicon.svg, the eyes cut out.
  openclaw: { name: "OpenClaw", mask: "mask-[url(/logos/openclaw.svg)]" },
  // https://hermesagent.com (Nous Research). Mark: the wing it shows for Hermes Agent, retraced
  // from its bitmap trace into smooth curves (50 KB down to 3 KB).
  "hermes-agent": {
    name: "Hermes Agent",
    mask: "mask-[url(/logos/hermes-agent.svg)]",
  },
  // https://hark.com. Mark: the logo in hark.com's header.
  hark: { name: "Hark", mask: "mask-[url(/logos/hark.svg)]" },
  // https://poke.com. Mark: the logo in poke.com's header.
  poke: { name: "Poke", mask: "mask-[url(/logos/poke.svg)]" },
  // https://openbot.run. Mark: the logo in openbot.run's header, the eyes cut out.
  openbot: {
    name: "OpenBot",
    mask: "mask-[url(/logos/openbot.svg)]",
    figure: "mask-[url(/logos/openbot-figure.svg)]",
  },
};

export const PLATFORMS = SOURCE_LOGOS.map((id) => ({ id, ...CATALOG[id] }));
