import { FunkyHeadline } from "@/components/brand/funky-headline";

// Each promise is a rule of docs/contract.md or a behaviour of apps/desktop.
const PROMISES = [
  {
    icon: "one-ask",
    title: "One ask per item",
    body: "A title with two question marks, or a body that lists several questions, is refused. The bot is told to file one item per question.",
  },
  {
    icon: "ask-twice",
    title: "Ask twice, get one item",
    body: "Every ask carries a stable key. Filing it again updates the same item, and if you already answered, the bot gets your answer back.",
  },
  {
    icon: "deadline",
    title: "Deadlines that close themselves",
    body: "An ask can carry a deadline and a default action. If you are away, the default applies and the bot knows it was not you. With no default, it expires and the bot is told.",
  },
  {
    icon: "way-back",
    title: "Answers find their way back",
    body: "Each answer is posted to the source’s webhook, with the auth you picked for it: a signature, a bearer token or a secret URL. A failed delivery is retried for about three days. Agents without a webhook pick answers up with list_answers.",
  },
  {
    icon: "no-adapter",
    title: "No adapter per platform",
    body: "MCP in, webhook out. A platform is a source you name when its agents first connect, so the next one needs no new code.",
  },
  {
    icon: "menu-bar",
    title: "It lives in your menu bar or tray",
    body: "The desktop app, on macOS, Windows and Linux, shows how many asks are waiting, notifies you when a new one lands while you are elsewhere, and comes forward with ⌘⇧O or Ctrl+Shift+O.",
  },
] as const;

export const Dependable = () => (
  <section
    id="contract"
    aria-labelledby="contract-title"
    className="py-(--section-space)"
  >
    <div className="@container">
      <FunkyHeadline
        id="contract-title"
        className="text-8xl"
        lines={[{ text: "Answered.", scale: 1.7 }, "Not ghosted."]}
      />
    </div>
    <ul className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-x-10 gap-y-8">
      {PROMISES.map((promise) => (
        <li key={promise.title} className="flex flex-col gap-2">
          {/* Each icon is cropped to its ink: the box lines them up on their foot and
              left edge, tall ones at its height, wide ones at its width. */}
          <img
            src={`/illustrations/icon-${promise.icon}.webp`}
            alt=""
            width={96}
            height={64}
            loading="lazy"
            decoding="async"
            className="h-16 w-24 object-contain object-left-bottom"
          />
          <h3 className="font-heading text-xl/tight font-semibold tracking-tight">
            {promise.title}
          </h3>
          <p className="text-base/relaxed">{promise.body}</p>
        </li>
      ))}
    </ul>
  </section>
);
