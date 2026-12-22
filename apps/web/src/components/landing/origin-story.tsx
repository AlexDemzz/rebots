import { FunkyHeadline } from "@/components/brand/funky-headline";

import { TornAsks } from "./torn-asks";

export const OriginStory = () => (
  <section
    aria-labelledby="story-title"
    className="grid items-center gap-x-12 gap-y-6 pt-(--section-space) md:grid-cols-2"
  >
    <div className="@container flex flex-col gap-6">
      <FunkyHeadline
        id="story-title"
        className="text-8xl"
        lines={[
          { text: "Three", scale: 1.5 },
          "questions in.",
          { text: "Two answers out.", scale: 0.62 },
        ]}
      />
      <p className="max-w-[48ch] text-lg/relaxed">
        Re:bots exists because of one lost answer. A bot put three questions in
        a single chat message. Two got a reply, and the third scrolled away. So
        here every ask is its own item, and it stays in front of you until it is
        answered, expired, withdrawn or resolved.
      </p>
    </div>
    <TornAsks />
  </section>
);
