import { FunkyHeadline } from "@/components/brand/funky-headline";

import { ForgottenAsks } from "./forgotten-asks";

export const Overload = () => (
  <section
    aria-labelledby="overload-title"
    className="grid items-center gap-x-12 gap-y-6 pt-(--section-space) md:grid-cols-2"
  >
    <div className="@container flex flex-col gap-6">
      <FunkyHeadline
        id="overload-title"
        className="text-8xl"
        lines={[
          "You answer",
          { text: "a few.", scale: 1.5 },
          "You forget",
          { text: "the rest.", scale: 1.5 },
        ]}
      />
      <p className="max-w-[48ch] text-lg/relaxed">
        In a chat, every new question pushes the last one up, until you lose
        sight of it. In Re:bots, each one stays in front of you until it is
        settled.
      </p>
    </div>
    <ForgottenAsks />
  </section>
);
