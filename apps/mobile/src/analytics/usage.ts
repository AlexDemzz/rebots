import { isAllowed } from "./consent";
import type { Details, Events } from "./events";
import { send } from "./posthog";

export type AnswerMethod = Details<"answer_sent">["method"];

export const count = <Name extends keyof Events>(
  name: Name,
  details: Details<Name>
) => {
  // What happens before a yes is not kept for later.
  if (isAllowed("usage")) {
    void send(name, details);
  }
};
