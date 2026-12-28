import { HELP_PATH, INSTANT_ANSWERS_ID } from "@rebots/api/inbox/agent-rules";
import { TOOLS } from "@rebots/api/inbox/tools";
import { INSTANT_ANSWERS_MESSAGE } from "@rebots/client/install";
import { createFileRoute, Link } from "@tanstack/react-router";

import { CopyLine } from "@/components/landing/copy-line";
import { LegalList, LegalSection } from "@/components/landing/legal-page";
import { ProsePage } from "@/components/landing/prose-page";
import { marketingHead } from "@/lib/marketing-head";
import { repoStarsQuery } from "@/lib/repo-stars-query";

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
    does: "gives the bot the steps to get your answers at once, by webhook. It changes nothing.",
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
          Your answers can reach your bot the moment you give them. Send it this
          message:
        </p>
        <CopyLine
          kind="message"
          value={INSTANT_ANSWERS_MESSAGE}
          copyLabel="Copy the message"
        />
        <p>
          It creates the routine, then tells you which URL and key to paste in
          Re:bots. If it can&apos;t start a routine by webhook, nothing changes:
          it still picks your answers up by itself.
        </p>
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
