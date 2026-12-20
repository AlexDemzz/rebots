import { CodeBlock } from "@/components/copy-button";
import { useOrigin } from "@/lib/use-origin";

import { answersRoutineRules, botRules, curlExample } from "./instructions";
import type { ReplyMode } from "./instructions";

export const TeachBots = ({
  replyMode,
  apiKey,
}: {
  replyMode: ReplyMode;
  apiKey?: string;
}) => {
  const origin = useOrigin();
  return (
    <div className="flex flex-col gap-5">
      <CodeBlock
        label="Rules for every bot"
        code={botRules({ apiBase: origin, replyMode })}
      />
      {replyMode === "webhook" ? (
        <CodeBlock
          label="Instructions for the answers routine"
          code={answersRoutineRules(origin)}
        />
      ) : null}
      <CodeBlock
        label="Try it from a terminal"
        code={curlExample(origin, apiKey)}
      />
    </div>
  );
};
