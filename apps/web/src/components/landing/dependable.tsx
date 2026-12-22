import { FunkyHeadline } from "@/components/brand/funky-headline";

// Each promise is a rule of docs/contract.md or a behaviour of apps/desktop.
const PROMISES = [
  {
    icon: "kit",
    title: "Easy to read, easy to answer",
    body: "From charts and tables to one-click buttons, bots get a ready-made kit to ask clearly.",
  },
  {
    icon: "what-you-read",
    title: "You answer what you read",
    body: "If a question changes while you read it, you see the new version before anything is sent.",
  },
  {
    icon: "ask-twice",
    title: "Always up to date",
    body: "When a bot asks again, the same question updates in place.",
  },
  {
    icon: "way-back",
    title: "Answers find their way back",
    body: "If a bot can’t be reached, Re:bots keeps trying for about three days.",
  },
  {
    icon: "tidy",
    title: "Your inbox tidies itself",
    body: "When a question no longer matters, the bot takes it back.",
  },
  {
    icon: "menu-bar",
    title: "It lives in your menu bar or tray",
    body: "See how many questions are waiting, and get notified when a new one lands.",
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
