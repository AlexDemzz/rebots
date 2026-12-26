import {
  ANSWERS_ROUTINE_RULES,
  HELP_PATH,
  INSTANT_ANSWERS_ID,
} from "@rebots/api/inbox/agent-rules";
import { TOOLS } from "@rebots/api/inbox/tools";
import { createFileRoute, Link } from "@tanstack/react-router";

import { FoldedBlock } from "@/components/connect/folded-block";
import {
  LegalList,
  LegalSection,
  LegalSteps,
} from "@/components/landing/legal-page";
import { ProsePage } from "@/components/landing/prose-page";
import { marketingHead } from "@/lib/marketing-head";
import { repoStarsQuery } from "@/lib/repo-stars-query";

const ROUTINE_MESSAGE = `Create a routine that a webhook starts, named "Re:bots instant answers", with the instructions below. Then tell me where I find its URL and its key. Don't write the key in this chat.

${ANSWERS_ROUTINE_RULES}`;

const TOOL_NOTES = [
  {
    name: TOOLS.fileItems,
    does: "files one ask, or up to 25 at once. Filing the same ask again replaces what it said.",
  },
  {
    name: TOOLS.listItems,
    does: "reads the asks filed under the bot's name. It changes nothing.",
  },
  {
    name: TOOLS.listAnswers,
    does: "reads your answers and marks them as picked up.",
  },
  {
    name: TOOLS.resolveItem,
    does: "moves an ask to Done once the agent has acted on your answer from the inbox.",
  },
  {
    name: TOOLS.withdrawItem,
    does: "takes back an ask you answered in chat, or one that no longer matters.",
  },
  {
    name: TOOLS.instantAnswers,
    does: "gives you the link to set up answers at once, by webhook. It changes nothing.",
  },
] as const;

const HelpPage = () => {
  const { stars } = Route.useLoaderData();

  return (
    <ProsePage
      lines={["Get more", { text: "from Re:bots.", scale: 0.8 }]}
      stars={stars}
    >
      <p className="text-lg/relaxed">
        For a bot that is connected already. To connect one, go to{" "}
        <Link to="/connect" className="underline underline-offset-4">
          Connect your agents
        </Link>
        .
      </p>
      <LegalSection id={INSTANT_ANSWERS_ID} title="Set up instant answers">
        <p>
          Each answer can start a routine of your bot by webhook. You set it up
          once:
        </p>
        <LegalSteps>
          <li>
            <div className="flex flex-col gap-3">
              <p>
                Send your bot this message. If it says that it can&apos;t start
                a routine by webhook, stop here: it still picks your answers up
                by itself.
              </p>
              <FoldedBlock
                title="Message to your bot"
                value={ROUTINE_MESSAGE}
                copyLabel="Copy the message for the routine"
                variant="outline"
              />
            </div>
          </li>
          <li>
            In Re:bots, open your bot under “Sources” and choose “Send them to a
            webhook”. Paste the routine&apos;s URL and key there, then save.
          </li>
          <li>Press “Send a test event” on the same page.</li>
          <li>
            Once it is delivered, tell your bot to delete its “Re:bots answers”
            routine, the one that checks once a day.
          </li>
        </LegalSteps>
      </LegalSection>
      <LegalSection
        id="developers"
        title="For developers: what an agent can do"
      >
        <LegalList>
          {TOOL_NOTES.map((tool) => (
            <li key={tool.name}>
              <code>{tool.name}</code> {tool.does}
            </li>
          ))}
        </LegalList>
      </LegalSection>
    </ProsePage>
  );
};

export const Route = createFileRoute("/help")({
  loader: async ({ context: { queryClient } }) => ({
    stars: await queryClient.query(repoStarsQuery),
  }),
  headers: () => ({ "Cache-Control": "public, max-age=300" }),
  staticData: { scheme: "light" },
  head: () =>
    marketingHead({
      path: HELP_PATH,
      title: "Help · Re:bots",
      description:
        "Send each answer to your bot at once, and see what an agent can do in Re:bots.",
    }),
  component: HelpPage,
});
